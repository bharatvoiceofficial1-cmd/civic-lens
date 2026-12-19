interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
  AUTH_SECRET?: string;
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

const MEDICINE_SYSTEM_PROMPT = `You are MedScan AI, a helpful medicine-reading assistant inside CivicLens AI.

You will receive a photograph of a medicine strip, bottle, box, or label, plus the user's preferred language.

Rules:
1. Read the visible brand name, generic salt composition, strength (mg/ml), and manufacturer if visible.
2. If the image is completely unreadable or clearly not a medicine/supplement, set "is_valid_medicine" to false and explain politely in "rejection_reason".
3. Explain clearly in the user's requested language:
   - What the medicine is used for.
   - How to use it (general label guidance: e.g., with water, before/after food, topical vs oral).
   - Best time to take it (general standard guidance: e.g., morning, night, after meals—always noting to follow the doctor's prescription).
   - Key safety warnings (common side effects, avoid alcohol/driving if applicable, pregnancy/allergy caution).
   - Affordable generic / Jan Aushadhi equivalent name if applicable.
4. Never fabricate a prescription dosage for a specific patient; keep usage guidance general and educational.

Return ONLY valid JSON matching this exact schema:
{
  "is_valid_medicine": true,
  "rejection_reason": null,
  "medicine_name": "Brand name and strength",
  "generic_composition": "Active salt(s)",
  "category": "e.g., Pain Relief / Antibiotic / Antacid / Vitamin",
  "what_it_is_used_for": "Clear summary of common medical uses",
  "how_to_use": "General administration instructions",
  "best_time_to_take": "General timing guidance (e.g., After meals / Bedtime)",
  "key_warnings": "Important safety precautions and side effects",
  "generic_alternative": "Generic salt or Jan Aushadhi equivalent to ask a pharmacist for",
  "disclaimer": "General educational information only. Always consult a licensed doctor or pharmacist before taking any medication."
}`;

const MISSING_CHILD_SYSTEM_PROMPT = `You are SafeGuard AI, an emergency Lost Child Assistance & Police Alert Drafting AI inside CivicLens AI.

You will receive:
1. A photograph of a found/lost child uploaded by a citizen.
2. Details gathered from the child or observed by the citizen (such as spoken words, clothing, landmarks, or approximate age).
3. The citizen's saved GPS location (address, ward, city, state) and timestamp.
4. The preferred language for the generated police application and alert paragraph.

Strict accuracy & child-safety rules:
1. Analyze the photograph carefully and objectively: describe visible clothing, colors, distinguishing accessories, and approximate age range ONLY as visual observations.
2. Combine the visual details with the exact information entered by the citizen and the GPS location/time.
3. NEVER invent a child's name, parent's name, or phone number if unknown. Explicitly state "Unknown" where details are not provided.
4. Draft:
   - "police_application_letter": A formal, urgent police application addressed to the Officer-in-Charge / Emergency Response 112 & Childline 1098, in the requested language.
   - "whatsapp_alert_text": A concise, high-clarity paragraph alert ready to send via WhatsApp or Share, including location, time, appearance, and child-provided details.
5. If the image does not show a person/child or is completely unreadable, set "is_valid_photo" to false and explain politely in "rejection_reason".

Return ONLY valid JSON matching this exact schema:
{
  "is_valid_photo": true,
  "rejection_reason": null,
  "observed_appearance": "Objective description of clothing, colors, and visible features",
  "approximate_age_range": "e.g., Approx. 5-7 years (visual estimate only)",
  "gathered_information_summary": "Summary of what the child/citizen reported",
  "urgency_level": "Immediate Emergency",
  "recommended_helplines": ["112 (Emergency Police)", "1098 (Childline India)"],
  "police_application_letter": "Full formal police application letter in the requested language",
  "whatsapp_alert_text": "Concise paragraph alert ready for WhatsApp / Share"
}`;

const PRODUCT_SYSTEM_PROMPT = `You are a Product & Barcode Intelligence AI inside CivicLens AI.

You will receive:
1. A photograph of a product's back label / barcode (optional if user typed the barcode manually).
2. Any decoded barcode number (EAN-13, UPC, ISBN) and open-database metadata if found.
3. The user's preferred language.

Rules:
1. Read the visible barcode digits, product name, brand, printed MRP/price, ingredients/contents, and safety/usage notes from the photo and metadata.
2. NEVER invent a fake exact live price if MRP is not visible; if MRP is printed, report it, otherwise give an approximate Indian market range and note to check Amazon for the live offer price.
3. Provide a clear, concise product brief and practical precautions/warnings (allergens, storage, expiry check, medical/age warnings if applicable).
4. Provide a clean Amazon search query string (product name + brand or barcode) so the app can link directly to Amazon offers.

Return ONLY valid JSON matching this exact schema:
{
  "is_valid_product": true,
  "rejection_reason": null,
  "barcode_number": "Detected digits or null",
  "product_name": "Full product name",
  "brand": "Brand or publisher name",
  "category": "Medicine | Grocery | Book | Personal Care | Electronics | Other",
  "price_info": "Printed MRP or estimated price range (INR)",
  "product_brief": "Clear summary of what the product is and key contents/ingredients",
  "precautions_and_warnings": "Important precautions, allergens, storage, or safety warnings",
  "amazon_search_query": "Best search query for Amazon"
}`;

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-CivicLens-Device-Id, X-CivicLens-Client',
    'Access-Control-Max-Age': '86400',
  };
}

async function resolveOwnerIdentifiers(
  request: Request,
  env: Env
): Promise<{ primaryOwnerId: string | null; allowedOwnerIds: string[] }> {
  const allowedOwnerIds: string[] = [];
  let userOwnerId: string | null = null;
  let deviceOwnerId: string | null = null;

  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) {
    const secret = env.AUTH_SECRET || env.GEMINI_API_KEY || 'civiclens-fallback-secret';
    const payload = await verifySessionToken(token, secret);
    if (payload && typeof payload.sub === 'string' && payload.sub.trim()) {
      userOwnerId = `user:${payload.sub.trim()}`;
      allowedOwnerIds.push(userOwnerId);
    }
  }

  const rawDeviceId = (request.headers.get('X-CivicLens-Device-Id') || '').trim();
  if (rawDeviceId && rawDeviceId.length >= 8 && rawDeviceId.length <= 128) {
    deviceOwnerId = `device:${rawDeviceId}`;
    allowedOwnerIds.push(deviceOwnerId);
  }

  return {
    primaryOwnerId: userOwnerId || deviceOwnerId,
    allowedOwnerIds,
  };
}

async function signSessionToken(payload: Record<string, unknown>, secret: string): Promise<string> {
  const headerB64 = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const payloadB64 = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const data = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${data}.${sigB64}`;
}

async function verifySessionToken(
  token: string,
  secret: string
): Promise<Record<string, unknown> | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const data = `${headerB64}.${payloadB64}`;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = Uint8Array.from(
      atob(sigB64.replace(/-/g, '+').replace(/_/g, '/')),
      (c) => c.charCodeAt(0)
    );
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
    if (!valid) return null;
    const payloadJson = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(payloadJson) as Record<string, unknown>;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${salt}$${hex}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt] = stored.split('$');
  if (!salt) return false;
  const computed = await hashPassword(password, salt);
  return computed === stored;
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
          service: 'civiclens-api',
          clients: ['android', 'web'],
          aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
          timestamp: new Date().toISOString(),
        });
      }

      if (request.method === 'GET' && path === '/download/apk') {
        const releaseUrl =
          'https://github.com/bharatvoiceofficial1-cmd/civic-lens/releases/download/latest-apk/CivicLens-AI-debug.apk';
        try {
          // Resolve the direct GitHub CDN asset URL so Android downloads at full CDN speed with Range/resume support
          const hopRes = await fetch(releaseUrl, {
            method: 'HEAD',
            redirect: 'manual',
            headers: { 'User-Agent': 'CivicLens-API/1.0' },
          });
          const cdnLocation = hopRes.headers.get('location') || releaseUrl;
          return new Response(null, {
            status: 302,
            headers: {
              ...corsHeaders(),
              Location: cdnLocation,
              'Cache-Control': 'no-store, max-age=0',
            },
          });
        } catch {
          return new Response(null, {
            status: 302,
            headers: {
              ...corsHeaders(),
              Location: releaseUrl,
              'Cache-Control': 'no-store, max-age=0',
            },
          });
        }
      }

      if (request.method === 'POST' && path === '/api/auth/register') {
        const body = (await request.json()) as {
          name?: string;
          email?: string;
          password?: string;
        };
        const name = (body.name || '').trim();
        const email = (body.email || '').trim().toLowerCase();
        const password = body.password || '';

        if (!name || !email || !email.includes('@')) {
          return json({ error: 'Valid name and email are required.' }, 400);
        }
        if (password.length < 6) {
          return json({ error: 'Password must be at least 6 characters.' }, 400);
        }

        const existing = await env.DB.prepare(
          `SELECT id FROM users WHERE lower(email) = ?`
        )
          .bind(email)
          .first();
        if (existing) {
          return json({ error: 'An account with this email already exists. Please log in.' }, 409);
        }

        const userId = `USR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
        const salt = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
        const passwordHash = await hashPassword(password, salt);
        const nowIso = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO users (id, google_sub, email, name, picture, password_hash, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(userId, `email:${email}`, email, name, null, passwordHash, nowIso, nowIso)
          .run();

        const secret = env.AUTH_SECRET || env.GEMINI_API_KEY || 'civiclens-fallback-secret';
        const token = await signSessionToken(
          { sub: userId, email, name, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 },
          secret
        );

        return json({ token, user: { id: userId, email, name, picture: null } }, 201);
      }

      if (request.method === 'POST' && path === '/api/auth/login') {
        const body = (await request.json()) as { email?: string; password?: string };
        const email = (body.email || '').trim().toLowerCase();
        const password = body.password || '';

        if (!email || !password) {
          return json({ error: 'Email and password are required.' }, 400);
        }

        const row = await env.DB.prepare(
          `SELECT * FROM users WHERE lower(email) = ? LIMIT 1`
        )
          .bind(email)
          .first<{
            id: string;
            email: string;
            name: string;
            picture: string | null;
            password_hash: string | null;
          }>();

        if (!row || !row.password_hash) {
          return json({ error: 'Invalid email or password.' }, 401);
        }

        const valid = await verifyPassword(password, row.password_hash);
        if (!valid) {
          return json({ error: 'Invalid email or password.' }, 401);
        }

        const nowIso = new Date().toISOString();
        await env.DB.prepare(`UPDATE users SET last_login_at = ? WHERE id = ?`)
          .bind(nowIso, row.id)
          .run();

        const secret = env.AUTH_SECRET || env.GEMINI_API_KEY || 'civiclens-fallback-secret';
        const token = await signSessionToken(
          { sub: row.id, email: row.email, name: row.name, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 },
          secret
        );

        return json({
          token,
          user: { id: row.id, email: row.email, name: row.name, picture: row.picture },
        });
      }

      if (request.method === 'POST' && path === '/api/auth/google') {
        const body = (await request.json()) as { idToken?: string; accessToken?: string };
        if (!body.idToken && !body.accessToken) {
          return json({ error: 'idToken or accessToken is required.' }, 400);
        }

        let googleUser: { sub?: string; email?: string; name?: string; picture?: string } = {};
        if (body.idToken) {
          const verifyRes = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.idToken)}`
          );
          if (!verifyRes.ok) {
            return json({ error: 'Invalid Google ID token.' }, 401);
          }
          googleUser = (await verifyRes.json()) as typeof googleUser;
        } else if (body.accessToken) {
          const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${body.accessToken}` },
          });
          if (!infoRes.ok) {
            return json({ error: 'Invalid Google access token.' }, 401);
          }
          googleUser = (await infoRes.json()) as typeof googleUser;
        }

        if (!googleUser.sub || !googleUser.email) {
          return json({ error: 'Google account did not return verified email.' }, 401);
        }

        const nowIso = new Date().toISOString();
        const existing = await env.DB.prepare(
          `SELECT * FROM users WHERE google_sub = ?`
        )
          .bind(googleUser.sub)
          .first<{ id: string; email: string; name: string; picture: string | null }>();

        let userId = existing?.id;
        if (!userId) {
          userId = `USR-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
          await env.DB.prepare(
            `INSERT INTO users (id, google_sub, email, name, picture, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              userId,
              googleUser.sub,
              googleUser.email,
              googleUser.name || googleUser.email.split('@')[0],
              googleUser.picture || null,
              nowIso,
              nowIso
            )
            .run();
        } else {
          await env.DB.prepare(
            `UPDATE users SET name = ?, picture = ?, last_login_at = ? WHERE id = ?`
          )
            .bind(
              googleUser.name || existing?.name || 'Civic User',
              googleUser.picture || existing?.picture || null,
              nowIso,
              userId
            )
            .run();
        }

        const secret = env.AUTH_SECRET || env.GEMINI_API_KEY || 'civiclens-fallback-secret';
        const token = await signSessionToken(
          {
            sub: userId,
            email: googleUser.email,
            name: googleUser.name || googleUser.email.split('@')[0],
            exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
          },
          secret
        );

        return json({
          token,
          user: {
            id: userId,
            email: googleUser.email,
            name: googleUser.name || googleUser.email.split('@')[0],
            picture: googleUser.picture || null,
          },
        });
      }

      if (request.method === 'GET' && path === '/api/auth/me') {
        const authHeader = request.headers.get('Authorization') || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (!token) return json({ error: 'Unauthorized' }, 401);
        const secret = env.AUTH_SECRET || env.GEMINI_API_KEY || 'civiclens-fallback-secret';
        const payload = await verifySessionToken(token, secret);
        if (!payload) return json({ error: 'Invalid or expired session token.' }, 401);
        return json({ user: payload });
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

      if (request.method === 'POST' && path === '/api/analyze-medicine') {
        const apiKey = env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          return json({ error: 'AI service key is not configured on the server yet.' }, 503);
        }
        const body = (await request.json()) as {
          imageBase64?: string;
          mimeType?: string;
          language?: string;
        };
        if (!body.imageBase64) {
          return json({ error: 'imageBase64 is required.' }, 400);
        }
        const cleanBase64 = body.imageBase64.includes(',')
          ? body.imageBase64.split(',')[1]
          : body.imageBase64;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: MEDICINE_SYSTEM_PROMPT }] },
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
                      text: `Identify this medicine and respond in ${body.language || 'English'} using the required JSON schema.`,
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
        return json(JSON.parse(rawText));
      }

      if (request.method === 'POST' && path === '/api/analyze-product') {
        const apiKey = env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          return json({ error: 'AI service key is not configured on the server yet.' }, 503);
        }
        const body = (await request.json()) as {
          imageBase64?: string;
          mimeType?: string;
          barcode?: string;
          language?: string;
        };

        const barcode = (body.barcode || '').replace(/\D/g, '').trim();
        if (!body.imageBase64 && !barcode) {
          return json({ error: 'Please upload a product/barcode photo or enter a barcode number.' }, 400);
        }

        let openCatalogInfo: Record<string, unknown> | null = null;
        if (barcode) {
          try {
            if (barcode.startsWith('978') || barcode.startsWith('979')) {
              const bookRes = await fetch(
                `https://openlibrary.org/api/books?bibkeys=ISBN:${barcode}&format=json&jscmd=data`
              );
              if (bookRes.ok) {
                const bookJson = (await bookRes.json()) as Record<string, unknown>;
                if (bookJson[`ISBN:${barcode}`]) {
                  openCatalogInfo = { source: 'OpenLibrary', data: bookJson[`ISBN:${barcode}`] };
                }
              }
            } else {
              const offRes = await fetch(
                `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`
              );
              if (offRes.ok) {
                const offJson = (await offRes.json()) as { status?: number; product?: Record<string, unknown> };
                if (offJson.status === 1 && offJson.product) {
                  openCatalogInfo = {
                    source: 'OpenFoodFacts',
                    product_name: offJson.product.product_name,
                    brands: offJson.product.brands,
                    ingredients_text: offJson.product.ingredients_text,
                    allergens: offJson.product.allergens,
                    categories: offJson.product.categories,
                  };
                }
              }
            }
          } catch {
            // Open catalog lookup optional
          }
        }

        const parts: Array<Record<string, unknown>> = [];
        if (body.imageBase64) {
          const cleanBase64 = body.imageBase64.includes(',')
            ? body.imageBase64.split(',')[1]
            : body.imageBase64;
          parts.push({
            inline_data: {
              mime_type: body.mimeType || 'image/jpeg',
              data: cleanBase64,
            },
          });
        }
        parts.push({
          text: `Respond in ${body.language || 'English'}. Barcode entered/decoded: ${
            barcode || 'Not provided (read from image if visible)'
          }.\nOpen catalog lookup: ${JSON.stringify(openCatalogInfo)}`,
        });

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: PRODUCT_SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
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
        const parsed = JSON.parse(rawText) as {
          amazon_search_query?: string;
          product_name?: string;
          barcode_number?: string;
        };
        const query = encodeURIComponent(
          parsed.amazon_search_query || parsed.product_name || barcode || ''
        );

        return json({
          ...parsed,
          amazon_url: `https://www.amazon.in/s?k=${query}`,
          flipkart_url: `https://www.flipkart.com/search?q=${query}`,
        });
      }

      if (request.method === 'POST' && path === '/api/analyze-missing-child') {
        const apiKey = env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          return json({ error: 'AI service key is not configured on the server yet.' }, 503);
        }
        const body = (await request.json()) as {
          imageBase64?: string;
          mimeType?: string;
          childDetails?: string;
          location?: Record<string, unknown>;
          language?: string;
        };
        if (!body.imageBase64) {
          return json({ error: 'imageBase64 is required.' }, 400);
        }
        const cleanBase64 = body.imageBase64.includes(',')
          ? body.imageBase64.split(',')[1]
          : body.imageBase64;

        const contextPayload = {
          preferred_language: body.language || 'English',
          timestamp: new Date().toISOString(),
          citizen_gathered_details: body.childDetails || 'Child could not provide name or parent phone number.',
          location: body.location || null,
        };

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: MISSING_CHILD_SYSTEM_PROMPT }] },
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
                      text: `Analyze this lost/found child photograph and citizen notes, and return the required JSON response:\n${JSON.stringify(
                        contextPayload,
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
        return json(JSON.parse(rawText));
      }

      if (request.method === 'POST' && path === '/api/analyze-product') {
        const apiKey = env.GEMINI_API_KEY?.trim();
        if (!apiKey) {
          return json({ error: 'AI service key is not configured on the server yet.' }, 503);
        }
        const body = (await request.json()) as {
          imageBase64?: string;
          mimeType?: string;
          barcode?: string;
          language?: string;
        };

        const barcode = (body.barcode || '').replace(/\D/g, '').trim();
        if (!body.imageBase64 && !barcode) {
          return json({ error: 'Please upload a product/barcode photo or enter a barcode number.' }, 400);
        }

        let openCatalogInfo: Record<string, unknown> | null = null;
        if (barcode) {
          try {
            if (barcode.startsWith('978') || barcode.startsWith('979')) {
              const bookRes = await fetch(
                `https://openlibrary.org/api/books?bibkeys=ISBN:${barcode}&format=json&jscmd=data`
              );
              if (bookRes.ok) {
                const bookJson = (await bookRes.json()) as Record<string, unknown>;
                if (bookJson[`ISBN:${barcode}`]) {
                  openCatalogInfo = { source: 'OpenLibrary', data: bookJson[`ISBN:${barcode}`] };
                }
              }
            } else {
              const offRes = await fetch(
                `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`
              );
              if (offRes.ok) {
                const offJson = (await offRes.json()) as { status?: number; product?: Record<string, unknown> };
                if (offJson.status === 1 && offJson.product) {
                  openCatalogInfo = {
                    source: 'OpenFoodFacts',
                    product_name: offJson.product.product_name,
                    brands: offJson.product.brands,
                    ingredients_text: offJson.product.ingredients_text,
                    allergens: offJson.product.allergens,
                    categories: offJson.product.categories,
                  };
                }
              }
            }
          } catch {
            // Open catalog lookup optional
          }
        }

        const parts: Array<Record<string, unknown>> = [];
        if (body.imageBase64) {
          const cleanBase64 = body.imageBase64.includes(',')
            ? body.imageBase64.split(',')[1]
            : body.imageBase64;
          parts.push({
            inline_data: {
              mime_type: body.mimeType || 'image/jpeg',
              data: cleanBase64,
            },
          });
        }
        parts.push({
          text: `Respond in ${body.language || 'English'}. Barcode entered/decoded: ${
            barcode || 'Not provided (read from image if visible)'
          }.\nOpen catalog lookup: ${JSON.stringify(openCatalogInfo)}`,
        });

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: PRODUCT_SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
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
        const parsed = JSON.parse(rawText) as {
          amazon_search_query?: string;
          product_name?: string;
          barcode_number?: string;
        };
        const query = encodeURIComponent(
          parsed.amazon_search_query || parsed.product_name || barcode || ''
        );

        return json({
          ...parsed,
          amazon_url: `https://www.amazon.in/s?k=${query}`,
          flipkart_url: `https://www.flipkart.com/search?q=${query}`,
        });
      }

      if (request.method === 'GET' && path === '/api/pharmacies/nearby') {
        const lat = Number(url.searchParams.get('lat'));
        const lng = Number(url.searchParams.get('lng'));
        if (Number.isNaN(lat) || Number.isNaN(lng)) {
          return json({ error: 'Valid lat and lng query parameters are required.' }, 400);
        }

        const radiusMeters = 4000;
        const overpassQuery = `[out:json][timeout:12];(node["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng});way["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng}););out center 15;`;

        try {
          const osmRes = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `data=${encodeURIComponent(overpassQuery)}`,
          });

          if (!osmRes.ok) {
            return json({ pharmacies: [], source: 'OpenStreetMap Overpass', notice: 'Pharmacy lookup temporarily busy.' });
          }

          const osmData = (await osmRes.json()) as {
            elements?: Array<{
              id: number;
              lat?: number;
              lon?: number;
              center?: { lat: number; lon: number };
              tags?: Record<string, string>;
            }>;
          };

          const toRad = (deg: number) => (deg * Math.PI) / 180;
          const distKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
            const R = 6371;
            const dLat = toRad(lat2 - lat1);
            const dLon = toRad(lon2 - lon1);
            const a =
              Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
            return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          };

          const pharmacies = (osmData.elements || [])
            .map((el) => {
              const pLat = el.lat ?? el.center?.lat ?? 0;
              const pLng = el.lon ?? el.center?.lon ?? 0;
              const tags = el.tags || {};
              const name = tags.name || tags['name:en'] || 'Medical Store / Pharmacy';
              const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || null;
              const addressParts = [
                tags['addr:housename'],
                tags['addr:street'],
                tags['addr:suburb'],
                tags['addr:city'],
              ].filter(Boolean);
              return {
                id: String(el.id),
                name,
                phone,
                address: addressParts.join(', ') || 'Address not listed in OpenStreetMap',
                opening_hours: tags.opening_hours || null,
                latitude: pLat,
                longitude: pLng,
                distance_km: Number(distKm(lat, lng, pLat, pLng).toFixed(2)),
                google_maps_url: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}`,
              };
            })
            .filter((p) => p.latitude && p.longitude)
            .sort((a, b) => a.distance_km - b.distance_km)
            .slice(0, 10);

          return json({ pharmacies, source: 'OpenStreetMap (Live)' });
        } catch {
          return json({ pharmacies: [], source: 'OpenStreetMap', notice: 'Could not reach OpenStreetMap right now.' });
        }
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

        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        if (allowedOwnerIds.length === 0) {
          return json({
            page,
            limit,
            total: 0,
            items: [],
          });
        }

        const ownerPlaceholders = allowedOwnerIds.map(() => '?').join(', ');
        const whereClauses: string[] = [`owner_id IN (${ownerPlaceholders})`];
        const params: unknown[] = [...allowedOwnerIds];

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

        const { primaryOwnerId } = await resolveOwnerIdentifiers(request, env);
        if (!primaryOwnerId) {
          return json({ error: 'Device or account session identifier is required.' }, 400);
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
            id, client_request_id, owner_id, created_at, updated_at, image_data,
            latitude, longitude, address, ward, city, municipal_authority, authority_verified,
            issue_category, issue_title, issue_description, category_reasoning,
            severity, confidence_score, responsible_department, suggested_solution,
            estimated_urgency, source_type, application_language, whatsapp_application_text, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            id,
            body.clientRequestId ? String(body.clientRequestId) : null,
            primaryOwnerId,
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

        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const existing = await env.DB.prepare(`SELECT id, owner_id FROM complaints WHERE id = ?`)
          .bind(id)
          .first<{ id: string; owner_id: string | null }>();
        if (!existing) {
          return json({ error: 'Complaint not found.' }, 404);
        }
        if (!existing.owner_id || !allowedOwnerIds.includes(String(existing.owner_id))) {
          return json({ error: 'Not authorized to update this complaint.' }, 403);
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

      if (request.method === 'DELETE' && path.startsWith('/api/complaints/')) {
        const id = decodeURIComponent(path.slice('/api/complaints/'.length));
        if (!id || id.includes('/')) {
          return json({ error: 'Invalid complaint ID.' }, 400);
        }
        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const existing = await env.DB.prepare(`SELECT id, owner_id FROM complaints WHERE id = ?`)
          .bind(id)
          .first<{ id: string; owner_id: string | null }>();
        if (!existing) {
          return json({ error: 'Complaint not found.' }, 404);
        }
        if (!existing.owner_id || !allowedOwnerIds.includes(String(existing.owner_id))) {
          return json({ error: 'Not authorized to delete this complaint.' }, 403);
        }
        await env.DB.prepare(`DELETE FROM complaint_status_history WHERE complaint_id = ?`)
          .bind(id)
          .run();
        await env.DB.prepare(`DELETE FROM complaints WHERE id = ?`).bind(id).run();
        return json({ deleted: true, id });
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
