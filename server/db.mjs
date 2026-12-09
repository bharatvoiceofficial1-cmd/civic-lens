import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const UPLOADS_DIR = path.resolve(process.cwd(), 'server', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'civiclens.db'));

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS complaints (
    id TEXT PRIMARY KEY,
    client_request_id TEXT UNIQUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    image_filename TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    address TEXT NOT NULL,
    ward TEXT NOT NULL,
    city TEXT NOT NULL,
    municipal_authority TEXT NOT NULL,
    authority_verified INTEGER NOT NULL DEFAULT 0,
    issue_category TEXT NOT NULL,
    issue_title TEXT NOT NULL,
    issue_description TEXT NOT NULL,
    category_reasoning TEXT NOT NULL,
    severity TEXT NOT NULL,
    confidence_score INTEGER NOT NULL,
    responsible_department TEXT NOT NULL,
    suggested_solution TEXT NOT NULL,
    estimated_urgency TEXT NOT NULL,
    source_type TEXT NOT NULL,
    application_language TEXT NOT NULL,
    whatsapp_application_text TEXT NOT NULL,
    status TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS complaint_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id TEXT NOT NULL,
    status TEXT NOT NULL,
    note TEXT,
    changed_at TEXT NOT NULL,
    FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS municipal_authorities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    authority_name TEXT NOT NULL,
    official_portal_url TEXT,
    official_email TEXT,
    official_phone TEXT,
    source_name TEXT NOT NULL,
    last_verified_at TEXT NOT NULL,
    is_verified INTEGER NOT NULL DEFAULT 1
  );
`);

export function saveBase64Image(base64DataUrl, complaintId) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(base64DataUrl);
  if (!match) {
    throw new Error('Invalid image format. Expected a base64 image data URL.');
  }
  const mime = match[1];
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error('Image exceeds 8 MB maximum size.');
  }
  const filename = `${complaintId}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return filename;
}

export function getUploadsDir() {
  return UPLOADS_DIR;
}
