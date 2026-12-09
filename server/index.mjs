import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { db, getUploadsDir, saveBase64Image } from './db.mjs';
import { analyzeCivicImageServer } from './gemini.mjs';

const app = express();
const PORT = Number(process.env.PORT || 4000);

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

app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use('/api/uploads', express.static(getUploadsDir()));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { imageBase64, mimeType, location, language, citizenNote } = req.body || {};
    if (!imageBase64 || !location) {
      return res.status(400).json({ error: 'imageBase64 and location are required.' });
    }

    const result = await analyzeCivicImageServer({
      apiKey: process.env.GEMINI_API_KEY?.trim() || '',
      imageBase64,
      mimeType,
      location,
      language,
      citizenNote,
    });

    return res.json(result);
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({
      error: err instanceof Error ? err.message : 'AI analysis failed.',
    });
  }
});

app.get('/api/municipalities/lookup', (req, res) => {
  const city = String(req.query.city || '').trim();
  const state = String(req.query.state || '').trim();

  if (city) {
    const row = db
      .prepare(
        `SELECT * FROM municipal_authorities WHERE lower(city) = lower(?) AND is_verified = 1 LIMIT 1`
      )
      .get(city);

    if (row) {
      return res.json({
        verified: true,
        authority_name: row.authority_name,
        official_portal_url: row.official_portal_url,
        official_email: row.official_email,
        official_phone: row.official_phone,
        source_name: row.source_name,
        last_verified_at: row.last_verified_at,
      });
    }
  }

  const label = city || state;
  return res.json({
    verified: false,
    authority_name: label ? `${label} Municipal Authority` : 'Local Municipal Authority',
    official_portal_url: null,
    official_email: null,
    official_phone: null,
    source_name: null,
    last_verified_at: null,
    message:
      'Verified official municipal contact details are unavailable in the registry for this location.',
  });
});

app.get('/api/complaints', (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
  const offset = (page - 1) * limit;
  const q = String(req.query.q || '').trim().toLowerCase();
  const statusFilter = String(req.query.status || '').trim();

  const whereClauses = [];
  const params = [];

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
  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM complaints ${whereSql}`)
    .get(...params);

  const rows = db
    .prepare(
      `SELECT * FROM complaints ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const historyStmt = db.prepare(
    `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
  );

  const items = rows.map((row) => ({
    ...row,
    authority_verified: Boolean(row.authority_verified),
    image_url: `/api/uploads/${row.image_filename}`,
    history: historyStmt.all(row.id),
  }));

  res.json({
    page,
    limit,
    total: totalRow?.total || 0,
    items,
  });
});

app.post('/api/complaints', (req, res) => {
  try {
    const body = req.body || {};
    const {
      clientRequestId,
      imageBase64,
      location,
      analysis,
      applicationLanguage,
      whatsappApplicationText,
      status,
    } = body;

    if (!imageBase64 || !location || !analysis) {
      return res.status(400).json({ error: 'imageBase64, location, and analysis are required.' });
    }

    if (clientRequestId) {
      const existing = db
        .prepare(`SELECT * FROM complaints WHERE client_request_id = ?`)
        .get(String(clientRequestId));
      if (existing) {
        return res.status(200).json({
          ...existing,
          authority_verified: Boolean(existing.authority_verified),
          image_url: `/api/uploads/${existing.image_filename}`,
          deduplicated: true,
        });
      }
    }

    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randPart = Math.random().toString(36).slice(2, 8).toUpperCase();
    const id = `CIV-${datePart}-${randPart}`;
    const nowIso = now.toISOString();

    const imageFilename = saveBase64Image(imageBase64, id);
    const initialStatus = VALID_STATUSES.has(status) ? status : 'Ready to Share';

    db.prepare(
      `INSERT INTO complaints (
        id, client_request_id, created_at, updated_at, image_filename,
        latitude, longitude, address, ward, city, municipal_authority, authority_verified,
        issue_category, issue_title, issue_description, category_reasoning,
        severity, confidence_score, responsible_department, suggested_solution,
        estimated_urgency, source_type, application_language, whatsapp_application_text, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      clientRequestId ? String(clientRequestId) : null,
      nowIso,
      nowIso,
      imageFilename,
      Number(location.latitude),
      Number(location.longitude),
      String(location.address),
      String(location.ward),
      String(location.city),
      String(location.municipalAuthority),
      location.authorityVerified ? 1 : 0,
      String(analysis.issue_category || 'Other civic problems'),
      String(analysis.issue_title),
      String(analysis.issue_description),
      String(analysis.category_reasoning || 'User-provided classification'),
      String(analysis.severity || 'Medium'),
      Number(analysis.confidence_score ?? 0),
      String(analysis.responsible_department || 'Municipal Ward Office'),
      String(analysis.suggested_solution || 'Inspection and repair requested'),
      String(analysis.estimated_urgency || 'Within 7 Days'),
      String(analysis.source_type || 'manual'),
      String(applicationLanguage || 'English'),
      String(whatsappApplicationText || ''),
      initialStatus
    );

    db.prepare(
      `INSERT INTO complaint_status_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)`
    ).run(id, initialStatus, 'Complaint created and saved to backend database.', nowIso);

    const history = db
      .prepare(
        `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
      )
      .all(id);

    return res.status(201).json({
      id,
      created_at: nowIso,
      updated_at: nowIso,
      image_url: `/api/uploads/${imageFilename}`,
      status: initialStatus,
      history,
    });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to save complaint.',
    });
  }
});

app.patch('/api/complaints/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body || {};

  if (!VALID_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Invalid complaint status.' });
  }

  const existing = db.prepare(`SELECT id FROM complaints WHERE id = ?`).get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Complaint not found.' });
  }

  const nowIso = new Date().toISOString();
  db.prepare(`UPDATE complaints SET status = ?, updated_at = ? WHERE id = ?`).run(
    status,
    nowIso,
    id
  );
  db.prepare(
    `INSERT INTO complaint_status_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)`
  ).run(id, status, note ? String(note) : null, nowIso);

  const history = db
    .prepare(
      `SELECT status, note, changed_at FROM complaint_status_history WHERE complaint_id = ? ORDER BY id ASC`
    )
    .all(id);

  return res.json({ id, status, updated_at: nowIso, history });
});

app.listen(PORT, () => {
  console.log(`CivicLens AI backend listening on http://localhost:${PORT}`);
});
