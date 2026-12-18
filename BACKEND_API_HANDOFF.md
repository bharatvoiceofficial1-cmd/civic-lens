# CivicLens Backend & Repository Handoff (Android + Desktop Web App)

Share this file with the agent building the **Desktop Web App** so it connects directly to the exact same live Cloudflare backend and database used by the Android APK.

---

## 1. Repositories & Live Infrastructure

- **GitHub Repository:** `https://github.com/bharatvoiceofficial1-cmd/civic-lens.git` (branch: `main`)
- **Live Backend API Base URL:** `https://civiclens-api.civiclens-bharatvoice.workers.dev`
- **Cloudflare Worker Script Name:** `civiclens-api` (`worker/src/index.ts`, config in `worker/wrangler.jsonc`)
- **Cloudflare D1 Database:** `civiclens-db` (binding: `DB`, ID: `b79a9bf5-8fe2-4851-ab45-62dfb018f589`, schema: `worker/schema.sql`)
- **Cloudflare Account ID:** `5a04a7090358fbff52b530aa2a550969`
- **Direct Auto-Updating Android APK URL:** `https://civiclens-api.civiclens-bharatvoice.workers.dev/download/apk`

> **CORS:** Configured on `civiclens-api` with `Access-Control-Allow-Origin: *`, methods `GET, POST, PATCH, DELETE, OPTIONS`, and headers `Content-Type, Authorization, X-CivicLens-Device-Id, X-CivicLens-Client`. Browser web apps can call all endpoints directly.

---

## 2. Authentication & Cross-Device Identity (Web + Android Sync)

To keep each user's complaint history and ledger private while syncing across **both** their Android phone and Desktop Web App:

1. **Always send `X-CivicLens-Device-Id`** on `/api/complaints` requests (e.g. a persistent UUID stored in `localStorage`).
2. **Optionally send `X-CivicLens-Client: web`** (or `android`).
3. **When the user signs in** (`/api/auth/login`, `/api/auth/register`, or `/api/auth/google`), send `Authorization: Bearer <token>`.
   - Signed-in users (`user:<sub>`) see all their account's complaints across both **Android** and **Desktop Web**.
   - Signed-out users (`device:<deviceId>`) only see complaints created on that specific browser/device.

---

## 3. Complete API Endpoints

### Health & Distribution
- `GET /api/health`
  - Returns `{ ok, service: "civiclens-api", clients: ["android", "web"], aiConfigured, timestamp }`
- `GET /download/apk`
  - Streams the latest `CivicLens-AI-debug.apk` from `main` with `application/vnd.android.package-archive`.

### Authentication
- `POST /api/auth/register`
  - Body: `{ name, email, password }` (password min 6 chars)
  - Returns `201`: `{ token, user: { id, email, name, picture } }`
- `POST /api/auth/login`
  - Body: `{ email, password }`
  - Returns `200`: `{ token, user: { id, email, name, picture } }`
- `POST /api/auth/google`
  - Body: `{ idToken }` or `{ accessToken }`
  - Returns `200`: `{ token, user: { id, email, name, picture } }`
- `GET /api/auth/me`
  - Header: `Authorization: Bearer <token>`
  - Returns `200`: `{ user }`

### Civic Issue, Medicine, Barcode & 112 AI Analysis
- `POST /api/analyze`
  - Body: `{ imageBase64, mimeType?, language?, citizenNote?, location }`
  - Returns structured civic issue assessment (`is_valid_civic_issue`, `issue_category`, `issue_title`, `issue_description`, `severity`, `confidence_score`, `responsible_department`, `suggested_solution`, `estimated_urgency`, `whatsapp_application_text`, `source_type`).
- `POST /api/analyze-medicine`
  - Body: `{ imageBase64, mimeType?, language? }`
  - Returns `medicine_name`, `generic_composition`, `what_it_is_used_for`, `how_to_use`, `best_time_to_take`, `key_warnings`, `generic_alternative`, `disclaimer`.
- `POST /api/analyze-product`
  - Body: `{ barcode?, imageBase64?, mimeType?, language? }`
  - Queries OpenLibrary (`978`/`979` ISBNs) / Open Food Facts + Gemini; returns `product_name`, `brand`, `category`, `price_info`, `product_brief`, `precautions_and_warnings`, `amazon_url`, `flipkart_url`.
- `POST /api/analyze-missing-child`
  - Body: `{ imageBase64, mimeType?, language?, childDetails?, location? }`
  - Returns `observed_appearance`, `approximate_age_range`, `police_application_letter`, `whatsapp_alert_text`, `recommended_helplines`.

### Location & Municipal Data
- `GET /api/pharmacies/nearby?lat=<lat>&lng=<lng>`
  - Queries OpenStreetMap Overpass for nearby pharmacies within 4 km.
- `GET /api/municipalities/lookup?city=<city>&district=<district>&state=<state>`
  - Looks up verified municipal authority records in D1 (`municipal_authorities`).

### Complaints & Ledger (Owner-Scoped)
Headers: `X-CivicLens-Device-Id: <uuid>` and/or `Authorization: Bearer <token>`
- `GET /api/complaints?page=1&limit=20&q=<search>&status=<status>`
  - Returns `{ page, limit, total, items }` scoped strictly to the caller's user/device.
- `POST /api/complaints`
  - Body: `{ clientRequestId?, imageBase64, location, analysis, applicationLanguage?, whatsappApplicationText?, status? }`
  - Returns `201`: `{ id, created_at, updated_at, image_url, status, history }`
- `PATCH /api/complaints/:id/status`
  - Body: `{ status, note? }` (valid statuses: `Draft`, `Ready to Share`, `Opened in WhatsApp`, `Submitted (Verified)`, `Acknowledged`, `In Progress`, `Resolved`, `Rejected`)
  - Returns `200`: `{ id, status, updated_at, history }`
- `DELETE /api/complaints/:id`
  - Deletes a complaint owned by the caller. Returns `200`: `{ deleted: true, id }`.
