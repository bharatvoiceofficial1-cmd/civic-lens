interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
}

const VALID_STATUSES = new Set([
  'Draft',
  'Ready to Share',
  'Opened in WhatsApp',
  'Submitted (Verified)',
  'Acknowledged',
  'In Progress',
  'Resolved',
  'Rejected',
]);

const SYSTEM_PROMPT = `You are an open-ended Civic Issue Analysis & Grievance Drafting AI for CivicLens AI.

You will receive:
1. A photograph submitted by a citizen.
2. Verified location metadata (latitude, longitude, address, ward, city, and municipal authority status).
3. The user's preferred language for the generated complaint.

Strict truthfulness and accuracy rules:
1. Analyze the ACTUAL uploaded photograph. Look carefully for any civic, road, pavement, garbage, drainage, water, sanitation, public toilet, streetlight, electrical, traffic, or public infrastructure problem.
2. Be generous and practical when recognizing civic issues: if the photo shows a road, street, alley, drain, pile of waste, public toilet, utility pole, or outdoor public area—even if slightly angled, low-light, or partially blurry—set "is_valid_civic_issue" to true and describe what is visible, adjusting "confidence_score" (e.g., 55-95) accordingly. ONLY set "is_valid_civic_issue" to false if the image is completely pitch black, corrupted, or clearly unrelated (such as a close-up human selfie, a meme, or a text screenshot).
3. Classify into the best fitting category from:
   "Road damage", "Potholes", "Garbage accumulation", "Overflowing dustbins", "Water leakage", "Drainage problems", "Sewage overflow", "Broken streetlights", "Damaged public infrastructure", "Illegal dumping", "Waterlogging", "Damaged public roads", "Public sanitation issues", "Other civic problems".
4. Explain WHY you selected that category in "category_reasoning" based on visual evidence in the photo.
5. Never claim that you have verified a real-world issue beyond what is visible in the photograph.
6. NEVER invent contractor names, contractor phone numbers, tender IDs, or road construction dates. Only use location/authority metadata explicitly provided.
7. Draft a clear, formal, polite complaint application in the requested language without mixing languages unexpectedly.

Return ONLY valid JSON matching this exact schema:
{
  "is_valid_civic_issue": true,
  "rejection_reason": null,
  "issue_category": "One of the supported categories",
  "issue_title": "Concise 4-7 word title",
  "issue_description": "Objective description of what is visible in the image",
  "category_reasoning": "Why this category was selected based on visual evidence",
  "severity": "Low | Medium | High | Critical",
  "confidence_score": 85,
  "responsible_department": "Most relevant municipal department",
  "suggested_solution": "Practical remediation step for the authority",
  "estimated_urgency": "Immediate | Within 48 Hours | Within 7 Days | Routine",
  "application_language": "Requested language",
  "whatsapp_application_text": "Formal complaint ready to review and share"
}`;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (request.method === 'GET' && path === '/api/health') {
        return json({
          ok: true,
          aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
          timestamp: new Date().toISOString(),
        });
      }

      if (request.method === 'POST' && path === '/api/analyze') {
        const apiKey = env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          return json(
            { error: 'AI service key is not configured on the server yet.' },
            503
          );
        }

        const body = (await request.json()) as {
          imageBase64?: string;
          mimeType?: string;
          location?: Record<string, unknown>;
          language?: string;
          citizenNote?: string;
        };

        if (!body.imageBase64 || !body.location) {
          return json({ error: 'imageBase64 and location are required.' }, 400);
        }

        const cleanBase64 = body.imageBase64.includes(',')
          ? body.imageBase64.split(',')[1]
          : body.imageBase64;

        const inputContext = {
          preferred_language: body.language || 'English',
          timestamp: new Date().toISOString(),
          citizen_note: body.citizenNote || null,
          location: body.location,
        };

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      inline_data: {
                        mime_type: body.mimeType || 'image/jpeg',
                        data: cleanBase64,
                      },
                    },
                    {
                      text: `Analyze this photograph and return the structured JSON response:\n${JSON.stringify(
                        inputContext,
                        null,
                        2
                      )}`,
                    },
                  ],
                },
              ],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2,
              },
            }),
          }
        );

        if (!geminiRes.ok) {
          const detail = await geminiRes.text();
          return json(
            { error: `AI upstream error (${geminiRes.status}): ${detail.slice(0, 180)}` },
            502
          );
        }

        const payload = (await geminiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          return json({ error: 'AI returned an empty response.' }, 502);
        }

        const parsed = JSON.parse(rawText);
        return json({ ...parsed, source_type: 'ai-generated' });
      }

      if (request.method === 'GET' && path === '/api/municipalities/lookup') {
        const city = (url.searchParams.get('city') || '').trim();
        const district = (url.searchParams.get('district') || '').trim();
        const state = (url.searchParams.get('state') || '').trim();
        const haystack = `${city} ${district} ${state}`.toLowerCase();

        const allRows = await env.DB.prepare(
          `SELECT * FROM municipal_authorities WHERE is_verified = 1`
        ).all();

        const matched = (allRows.results || []).find((r: Record<string, unknown>) => {
          const dbCity = String(r.city || '').toLowerCase();
          return dbCity && haystack.includes(dbCity);
        });

        if (matched) {
          return json({
            verified: true,
            authority_name: matched.authority_name,
            official_portal_url: matched.official_portal_url,
            official_email: matched.official_email,
            official_phone: matched.official_phone,
            source_name: matched.source_name,
            last_verified_at: matched.last_verified_at,
          });
        }

        const label = city || district || state;
        return json({
          verified: false,
          authority_name: label ? `${label} Municipal Authority` : 'Local Municipal Authority',
          official_portal_url: 'https://pgportal.gov.in',
          official_email: null,
          official_phone: null,
          source_name: null,
          last_verified_at: null,
          message:
            'No pre-saved local municipal WhatsApp number for this town. You can still send via WhatsApp (pick contact), Email, or the National CPGRAMS Portal.',
        });
      }

      if (request.method === 'GET' && path === '/api/complaints') {
        const page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 20)));
        const offset = (page - 1) * limit;
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const statusFilter = (url.searchParams.get('status') || '').trim();

        const whereClauses: string[] = [];
        const params: unknown[] = [];

        if (q) {
          whereClauses.push(
            `(lower(issue_title) LIKE ? OR lower(issue_category) LIKE ? OR lower(address) LIKE ? OR lower(ward) LIKE ? OR lower(id) LIKE ?)`
          );
          const like = `%${q}%`;
          params.push(like, like, like, like, like);
        }
        if (statusFilter && VALID_STATUSES.has(statusFilter)) {
          whereClauses.push(`status = ?`);
          params.push(statusFilter);
        }

        const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';
        const countRes = await env.DB.prepare(
          `SELECT COUNT(*) as total FROM complaints ${whereSql}`
        )
          .bind(...params)
          .first<{ total: number }>();

        const rowsRes = await env.DB.prepare(
          `SELECT * FROM complaints ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`
        )
          .bind(...params, limit, offset)
          .all();

        const items = [];
        for (const row of rowsRes.results || []) {
          const hist = await env.DB.prepare(
            `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
          )
            .bind(row.id)
            .all();
          items.push({
            ...row,
            authority_verified: Boolean(row.authority_verified),
            image_url: row.image_data,
            history: hist.results || [],
          });
        }

        return json({
          page,
          limit,
          total: countRes?.total || 0,
          items,
        });
      }

      if (request.method === 'POST' && path === '/api/complaints') {
        const body = (await request.json()) as {
          clientRequestId?: string;
          imageBase64?: string;
          location?: Record<string, unknown>;
          analysis?: Record<string, unknown>;
          applicationLanguage?: string;
          whatsappApplicationText?: string;
          status?: string;
        };

        if (!body.imageBase64 || !body.location || !body.analysis) {
          return json({ error: 'imageBase64, location, and analysis are required.' }, 400);
        }

        if (body.clientRequestId) {
          const existing = await env.DB.prepare(
            `SELECT * FROM complaints WHERE client_request_id = ?`
          )
            .bind(String(body.clientRequestId))
            .first();
          if (existing) {
            return json({
              ...existing,
              authority_verified: Boolean(existing.authority_verified),
              image_url: existing.image_data,
              deduplicated: true,
            });
          }
        }

        const now = new Date();
        const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
        const randPart = Math.random().toString(36).slice(2, 8).toUpperCase();
        const id = `CIV-${datePart}-${randPart}`;
        const nowIso = now.toISOString();
        const initialStatus =
          body.status && VALID_STATUSES.has(body.status) ? body.status : 'Ready to Share';

        await env.DB.prepare(
          `INSERT INTO complaints (
            id, client_request_id, created_at, updated_at, image_data,
            latitude, longitude, address, ward, city, municipal_authority, authority_verified,
            issue_category, issue_title, issue_description, category_reasoning,
            severity, confidence_score, responsible_department, suggested_solution,
            estimated_urgency, source_type, application_language, whatsapp_application_text, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            id,
            body.clientRequestId ? String(body.clientRequestId) : null,
            nowIso,
            nowIso,
            body.imageBase64,
            Number(body.location.latitude || 0),
            Number(body.location.longitude || 0),
            String(body.location.address || ''),
            String(body.location.ward || ''),
            String(body.location.city || ''),
            String(body.location.municipalAuthority || ''),
            body.location.authorityVerified ? 1 : 0,
            String(body.analysis.issue_category || 'Other civic problems'),
            String(body.analysis.issue_title || 'Civic Issue'),
            String(body.analysis.issue_description || ''),
            String(body.analysis.category_reasoning || 'User-provided classification'),
            String(body.analysis.severity || 'Medium'),
            Number(body.analysis.confidence_score ?? 0),
            String(body.analysis.responsible_department || 'Municipal Ward Office'),
            String(body.analysis.suggested_solution || 'Inspection requested'),
            String(body.analysis.estimated_urgency || 'Within 7 Days'),
            String(body.analysis.source_type || 'manual'),
            String(body.applicationLanguage || 'English'),
            String(body.whatsappApplicationText || ''),
            initialStatus
          )
          .run();

        await env.DB.prepare(
          `INSERT INTO complaint_status_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)`
        )
          .bind(id, initialStatus, 'Complaint created and saved to cloud database.', nowIso)
          .run();

        const hist = await env.DB.prepare(
          `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
        )
          .bind(id)
          .all();

        return json(
          {
            id,
            created_at: nowIso,
            updated_at: nowIso,
            image_url: body.imageBase64,
            status: initialStatus,
            history: hist.results || [],
          },
          201
        );
      }

      if (request.method === 'PATCH' && path.startsWith('/api/complaints/') && path.endsWith('/status')) {
        const id = decodeURIComponent(path.slice('/api/complaints/'.length, -'/status'.length));
        const body = (await request.json()) as { status?: string; note?: string };

        if (!body.status || !VALID_STATUSES.has(body.status)) {
          return json({ error: 'Invalid complaint status.' }, 400);
        }

        const existing = await env.DB.prepare(`SELECT id FROM complaints WHERE id = ?`)
          .bind(id)
          .first();
        if (!existing) {
          return json({ error: 'Complaint not found.' }, 404);
        }

        const nowIso = new Date().toISOString();
        await env.DB.prepare(`UPDATE complaints SET status = ?, updated_at = ? WHERE id = ?`)
          .bind(body.status, nowIso, id)
          .run();
        await env.DB.prepare(
          `INSERT INTO complaint_status_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)`
        )
          .bind(id, body.status, body.note ? String(body.note) : null, nowIso)
          .run();

        const hist = await env.DB.prepare(
          `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
        )
          .bind(id)
          .all();

        return json({ id, status: body.status, updated_at: nowIso, history: hist.results || [] });
      }

      return json({ error: 'Not found' }, 404);
    } catch (err) {
      console.error('Worker error:', err);
      return json(
        { error: err instanceof Error ? err.message : 'Internal server error' },
        500
      );
    }
  },
};
