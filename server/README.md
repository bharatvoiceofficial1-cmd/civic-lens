# CivicLens AI Backend API

Secure Express + SQLite backend for CivicLens AI (`com.civiclens.ai`).

## Environment Variables (`server/.env`)
- `GEMINI_API_KEY`: Server-side Gemini API key. Never exposed to frontend JS or the Android APK.
- `PORT`: API port (default `4000`).

## Endpoints
- `GET /api/health` — Returns backend health and whether `GEMINI_API_KEY` is configured.
- `POST /api/analyze` — Validates base64 image & location, calls Gemini `gemini-2.5-flash` server-side, returns structured issue category, description, reasoning, severity, confidence score, department, solution, urgency, and complaint text.
- `GET /api/municipalities/lookup?city=&state=` — Returns verified municipal authority details from SQLite, or `{ verified: false }` when unavailable.
- `GET /api/complaints?page=1&limit=20&q=&status=` — Paginated complaints with status history.
- `POST /api/complaints` — Saves image to `server/uploads/`, assigns unique tracking ID (`CIV-YYYYMMDD-XXXXXX`), deduplicates via `clientRequestId`.
- `PATCH /api/complaints/:id/status` — Updates complaint status (`Draft`, `Ready to Share`, `Opened in WhatsApp`, `Submitted (Verified)`, `Acknowledged`, `In Progress`, `Resolved`, `Rejected`) and appends to `complaint_status_history`.
