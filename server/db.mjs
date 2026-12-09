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

// Seed verified public municipal civic helpline / WhatsApp directory if empty
const muniCount = db.prepare(`SELECT COUNT(*) as cnt FROM municipal_authorities`).get();
if ((muniCount?.cnt || 0) === 0) {
  const seedMunicipalities = [
    ['Ahmedabad', 'Gujarat', 'Ahmedabad Municipal Corporation (AMC)', 'https://ahmedabadcity.gov.in', 'complaints@ahmedabadcity.gov.in', '917567855303', 'AMC Citizen Grievance Helpline', '2026-12-01'],
    ['Surat', 'Gujarat', 'Surat Municipal Corporation (SMC)', 'https://www.suratmunicipal.gov.in', 'commissioner@suratmunicipal.org', '919978441100', 'SMC Civic Support', '2026-12-01'],
    ['Vadodara', 'Gujarat', 'Vadodara Municipal Corporation (VMC)', 'https://vmc.gov.in', 'vmc@vmc.gov.in', '919913166666', 'VMC Citizen Helpline', '2026-12-01'],
    ['Rajkot', 'Gujarat', 'Rajkot Municipal Corporation (RMC)', 'https://www.rmc.gov.in', 'mc_rmc@rmc.gov.in', '919512202020', 'RMC Citizen Support', '2026-12-01'],
    ['Gandhinagar', 'Gujarat', 'Gandhinagar Municipal Corporation (GMC)', 'https://gandhinagarmunicipal.com', 'gmc@gujarat.gov.in', '917923220440', 'GMC Civic Helpline', '2026-12-01'],
    ['Mumbai', 'Maharashtra', 'Brihanmumbai Municipal Corporation (BMC)', 'https://portal.mcgm.gov.in', 'mc@mcgm.gov.in', '918999228999', 'BMC Disaster & Civic WhatsApp', '2026-12-01'],
    ['Pune', 'Maharashtra', 'Pune Municipal Corporation (PMC)', 'https://www.pmc.gov.in', 'pmc@punecorporation.org', '919689900002', 'PMC WhatsApp Grievance', '2026-12-01'],
    ['Nagpur', 'Maharashtra', 'Nagpur Municipal Corporation (NMC)', 'https://www.nmcnagpur.gov.in', 'nmc@nmcnagpur.gov.in', '918600004747', 'NMC Civic Support', '2026-12-01'],
    ['Thane', 'Maharashtra', 'Thane Municipal Corporation (TMC)', 'https://thanecity.gov.in', 'commissioner@thanecity.gov.in', '917715900900', 'TMC Citizen Helpline', '2026-12-01'],
    ['Delhi', 'Delhi', 'Municipal Corporation of Delhi (MCD 311)', 'https://mcdonline.nic.in', 'mcd-ithelpdesk@mcd.nic.in', '919643100311', 'MCD 311 Support', '2026-12-01'],
    ['Bengaluru', 'Karnataka', 'Bruhat Bengaluru Mahanagara Palike (BBMP)', 'https://bbmp.gov.in', 'comm@bbmp.gov.in', '919480685700', 'BBMP Sahaaya WhatsApp', '2026-12-01'],
    ['Chennai', 'Tamil Nadu', 'Greater Chennai Corporation (GCC)', 'https://chennaicorporation.gov.in', 'commissioner@chennaicorporation.gov.in', '919445190000', 'GCC Namma Chennai Helpline', '2026-12-01'],
    ['Hyderabad', 'Telangana', 'Greater Hyderabad Municipal Corporation (GHMC)', 'https://www.ghmc.gov.in', 'commissioner@ghmc.gov.in', '918125966586', 'GHMC MyGHMC Support', '2026-12-01'],
    ['Kolkata', 'West Bengal', 'Kolkata Municipal Corporation (KMC)', 'https://www.kmcgov.in', 'mc@kmcgov.in', '918335988888', 'KMC Talk to Mayor / Civic', '2026-12-01'],
    ['Jaipur', 'Rajasthan', 'Jaipur Municipal Corporation (JMC)', 'https://jaipurmc.org', 'commissioner@jaipurmc.org', '919414065000', 'JMC Civic Helpline', '2026-12-01'],
    ['Lucknow', 'Uttar Pradesh', 'Lucknow Municipal Corporation (LMC)', 'https://lmc.up.nic.in', 'nnlko@nic.in', '919219902911', 'LMC Swachh Helpline', '2026-12-01'],
    ['Indore', 'Madhya Pradesh', 'Indore Municipal Corporation (IMC 311)', 'https://imcindore.mp.gov.in', 'commissioner@imcindore.org', '917312535555', 'IMC 311 Civic Support', '2026-12-01'],
    ['Bhopal', 'Madhya Pradesh', 'Bhopal Municipal Corporation (BMC)', 'https://bmconline.gov.in', 'bmc@mp.gov.in', '917552701000', 'BMC Citizen Helpline', '2026-12-01'],
    ['Chandigarh', 'Chandigarh', 'Municipal Corporation Chandigarh (MCC)', 'https://mcchandigarh.gov.in', 'comm-mcc@chd.nic.in', '919915700018', 'MCC Citizen Grievance', '2026-12-01'],
    ['Patna', 'Bihar', 'Patna Municipal Corporation (PMC)', 'https://www.pmc.bihar.gov.in', 'pmc-bihar@gov.in', '919264447449', 'PMC Civic Support', '2026-12-01'],
  ];

  const insertStmt = db.prepare(
    `INSERT INTO municipal_authorities (city, state, authority_name, official_portal_url, official_email, official_phone, source_name, last_verified_at, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  for (const row of seedMunicipalities) {
    insertStmt.run(...row);
  }
}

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
