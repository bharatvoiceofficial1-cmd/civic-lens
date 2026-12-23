interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  AUTH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
}

const DEFAULT_GOOGLE_CLIENT_ID =
  '1052422014230-8m1n4qgfgmte4j70fl976n7lvd4kh7qp.apps.googleusercontent.com';

const PRIMARY_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODEL = 'gemini-3.1-flash-lite';
const MAX_IMAGE_BASE64_LENGTH = 6 * 1024 * 1024; // ~4.5 MB decoded
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERATIONS = 100_000;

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

// ============================================================================
// Prompts
// ============================================================================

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

const FOOD_FSSAI_SYSTEM_PROMPT = `You are a Packaged Food & FSSAI Label Inspector inside CivicLens.

You will receive:
1. A photograph of a packaged food/snack/beverage label (front, nutrition, ingredients, FSSAI, or Mfg/Expiry date).
2. Optional barcode/metadata and today's current date (YYYY-MM-DD).
3. The user's preferred language.

Rules:
1. If the image is clearly NOT a food/beverage package or completely unreadable, set "is_valid_food" to false and explain politely in "rejection_reason".
2. Look carefully for:
   - Any 14-digit FSSAI license number (e.g., "10012011000123"). If visible, extract the 14 digits; otherwise set null and "fssai_status": "Not Visible on Label".
   - Any Manufacturing Date, Expiry Date, Use-By, or Best Before text. Compare it honestly against today's date provided in the prompt:
     - If clearly expired before today's date -> "is_still_usable": false, "overall_safety": "Avoid", explain clearly in "usability_verdict".
     - If within shelf-life / not expired -> "is_still_usable": true, explain in "usability_verdict".
     - If date is not visible in the photo -> "is_still_usable": true (with clear note to verify the stamped Best-Before/Expiry date on the pack before consuming).
3. Summarize key ingredients, added sugar/sodium/trans-fat alerts, common allergens (milk, nuts, soy, wheat/gluten, etc.), and child-safety notes in the requested language.

Return ONLY valid JSON matching this exact schema:
{
  "is_valid_food": true,
  "rejection_reason": null,
  "product_name": "Product name",
  "brand": "Brand name",
  "fssai_license_number": "14-digit number or null",
  "fssai_status": "Verified Format (14-digit) | Not Visible on Label",
  "mfg_or_expiry_found": "Extracted date text or Not visible in photo",
  "is_still_usable": true,
  "usability_verdict": "Clear statement on whether the package is still usable or expired",
  "overall_safety": "Safe | Caution | Avoid",
  "ingredients_summary": "Key ingredients and nutrition highlights",
  "sugar_sodium_alert": "Assessment of added sugar, sodium, palm oil, or additives",
  "allergen_warnings": "Visible or likely allergens",
  "child_safety_note": "Practical note for children/families"
}`;

// ============================================================================
// Isolate-level caches & lightweight rate limiter
// ============================================================================

let emergencyTablesReady: Promise<void> | null = null;
let climateTableReady: Promise<void> | null = null;
let municipalitiesCache: { rows: Array<Record<string, unknown>>; expiresAt: number } | null = null;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

function getClientIp(request: Request): string {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
}

// ============================================================================
// Response & security helpers
// ============================================================================

function securityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-CivicLens-Device-Id, X-CivicLens-Client',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(),
      ...securityHeaders(),
      ...(extraHeaders || {}),
    },
  });
}

function logEvent(level: 'info' | 'warn' | 'error', event: string, meta?: Record<string, unknown>) {
  const payload = JSON.stringify({
    level,
    event,
    ts: new Date().toISOString(),
    ...(meta || {}),
  });
  if (level === 'error') console.error(payload);
  else if (level === 'warn') console.warn(payload);
  else console.log(payload);
}

function getAuthSecret(env: Env): string | null {
  const secret = env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  return null;
}

function getAllowedGoogleClientIds(env: Env): string[] {
  const raw = (env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim();
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function sanitizeImageBase64(raw: string | undefined): { data: string } | { error: string } {
  if (!raw || typeof raw !== 'string') {
    return { error: 'imageBase64 is required.' };
  }
  if (raw.length > MAX_IMAGE_BASE64_LENGTH) {
    return { error: 'Image is too large. Please upload a smaller photo (under 4 MB).' };
  }
  const clean = raw.includes(',') ? raw.split(',')[1] : raw;
  if (!clean || clean.length < 32) {
    return { error: 'Uploaded image is empty or invalid.' };
  }
  return { data: clean };
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function base64UrlEncode(input: string | Uint8Array): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeId(prefix: string, randLen = 6): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomHex(randLen).slice(0, randLen).toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

// ============================================================================
// Auth: JWT & Password Hashing (PBKDF2 with legacy SHA-256 upgrade)
// ============================================================================

async function signSessionToken(payload: Record<string, unknown>, secret: string): Promise<string> {
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  return `${data}.${base64UrlEncode(sig)}`;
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
    const sigBytes = base64UrlDecode(sigB64);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
    if (!valid) return null;
    const payloadJson = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const parsed = JSON.parse(payloadJson) as Record<string, unknown>;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) return null;
    if (typeof parsed.sub !== 'string' || !parsed.sub.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function hashPassword(password: string, saltHex?: string): Promise<string> {
  const salt = saltHex || randomHex(16);
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  const hex = Array.from(new Uint8Array(derived))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hex}`;
}

async function verifyPassword(
  password: string,
  stored: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (stored.startsWith('pbkdf2$')) {
    const [, iterStr, salt, expectedHex] = stored.split('$');
    const iterations = Number(iterStr);
    if (!salt || !expectedHex || !Number.isFinite(iterations) || iterations < 10_000) {
      return { valid: false, needsUpgrade: false };
    }
    const baseKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: new TextEncoder().encode(salt),
        iterations,
        hash: 'SHA-256',
      },
      baseKey,
      256
    );
    const actualHex = Array.from(new Uint8Array(derived))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return { valid: constantTimeEqual(actualHex, expectedHex), needsUpgrade: false };
  }

  // Legacy SHA-256 salt$hex format — verify and transparently upgrade to PBKDF2
  const [salt, expectedHex] = stored.split('$');
  if (!salt || !expectedHex) return { valid: false, needsUpgrade: false };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`));
  const actualHex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const valid = constantTimeEqual(actualHex, expectedHex);
  return { valid, needsUpgrade: valid };
}

async function resolveOwnerIdentifiers(
  request: Request,
  env: Env
): Promise<{ primaryOwnerId: string | null; userId: string | null; allowedOwnerIds: string[] }> {
  const allowedOwnerIds: string[] = [];
  let userId: string | null = null;
  let userOwnerId: string | null = null;
  let deviceOwnerId: string | null = null;

  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const secret = getAuthSecret(env);
  if (token && secret) {
    const payload = await verifySessionToken(token, secret);
    if (payload && typeof payload.sub === 'string' && payload.sub.trim()) {
      userId = payload.sub.trim();
      userOwnerId = `user:${userId}`;
      allowedOwnerIds.push(userOwnerId);
    }
  }

  const rawDeviceId = (request.headers.get('X-CivicLens-Device-Id') || '').trim();
  if (rawDeviceId && /^[a-zA-Z0-9._-]{8,128}$/.test(rawDeviceId)) {
    deviceOwnerId = `device:${rawDeviceId}`;
    allowedOwnerIds.push(deviceOwnerId);
  }

  return {
    primaryOwnerId: userOwnerId || deviceOwnerId,
    userId,
    allowedOwnerIds,
  };
}

// ============================================================================
// Gemini helper (fast, resilient, no duplicated boilerplate)
// ============================================================================

function parseModelJson<T = Record<string, unknown>>(rawText: string): T {
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1)) as T;
    }
    throw new Error('AI returned invalid structured JSON.');
  }
}

async function callGeminiJson<T = Record<string, unknown>>(params: {
  env: Env;
  systemPrompt: string;
  parts: Array<Record<string, unknown>>;
  maxOutputTokens?: number;
}): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const apiKey = params.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'AI analysis service is not configured on the server yet.',
    };
  }

  const preferred = params.env.GEMINI_MODEL?.trim() || PRIMARY_GEMINI_MODEL;
  const models = preferred === FALLBACK_GEMINI_MODEL ? [preferred] : [preferred, FALLBACK_GEMINI_MODEL];

  let lastStatus = 502;
  let lastError = 'AI service is temporarily unavailable. Please try again shortly.';

  for (const model of models) {
    const generationConfig: Record<string, unknown> = {
      responseMimeType: 'application/json',
      temperature: 0.15,
      maxOutputTokens: params.maxOutputTokens ?? 1024,
    };
    if (model.startsWith('gemini-2.5-')) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(25_000),
          body: JSON.stringify({
            system_instruction: { parts: [{ text: params.systemPrompt }] },
            contents: [{ role: 'user', parts: params.parts }],
            generationConfig,
          }),
        }
      );

      if (geminiRes.ok) {
        const payload = (await geminiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          lastStatus = 502;
          lastError = 'AI returned an empty response. Please try again with a clearer photo.';
          continue;
        }
        return { ok: true, data: parseModelJson<T>(rawText) };
      }

      const detail = (await geminiRes.text()).slice(0, 400);
      logEvent('error', 'gemini_upstream_error', { model, status: geminiRes.status, detail });

      if (geminiRes.status === 404 && model !== models[models.length - 1]) {
        continue;
      }

      if (geminiRes.status === 401 || geminiRes.status === 403) {
        return {
          ok: false,
          status: 503,
          error: 'AI API key is currently inactive or suspended. Please update GEMINI_API_KEY on the backend.',
        };
      }
      if (geminiRes.status === 429) {
        return {
          ok: false,
          status: 429,
          error: 'AI service is busy right now (rate limit). Please retry in a few seconds.',
        };
      }
      lastStatus = 502;
      lastError = 'AI analysis failed temporarily. Please retry or use Manual Entry.';
    } catch (err) {
      logEvent('error', 'gemini_fetch_exception', {
        model,
        message: err instanceof Error ? err.message : String(err),
      });
      lastStatus = 504;
      lastError = 'AI analysis timed out. Please retry with a smaller or clearer image.';
    }
  }

  return { ok: false, status: lastStatus, error: lastError };
}

// ============================================================================
// Database initialization (cached once per Worker isolate)
// ============================================================================

function ensureEmergencyTables(db: D1Database): Promise<void> {
  if (!emergencyTablesReady) {
    emergencyTablesReady = (async () => {
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS emergency_alerts (
            id TEXT PRIMARY KEY,
            reporter_owner_id TEXT NOT NULL,
            reporter_name TEXT NOT NULL,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            severity TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            address TEXT NOT NULL,
            ward TEXT NOT NULL,
            city TEXT NOT NULL,
            state TEXT NOT NULL,
            image_data TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'active',
            created_at TEXT NOT NULL
          )`
        )
        .run();
      await db
        .prepare(
          `CREATE TABLE IF NOT EXISTS emergency_responses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alert_id TEXT NOT NULL,
            responder_owner_id TEXT NOT NULL,
            responder_name TEXT NOT NULL,
            action TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            updated_at TEXT NOT NULL,
            UNIQUE(alert_id, responder_owner_id)
          )`
        )
        .run();
    })().catch((err) => {
      emergencyTablesReady = null;
      throw err;
    });
  }
  return emergencyTablesReady;
}

function ensureClimateTable(db: D1Database): Promise<void> {
  if (!climateTableReady) {
    climateTableReady = db
      .prepare(
        `CREATE TABLE IF NOT EXISTS climate_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          owner_id TEXT NOT NULL,
          city TEXT NOT NULL,
          latitude REAL NOT NULL,
          longitude REAL NOT NULL,
          temperature_c REAL NOT NULL,
          apparent_temp_c REAL NOT NULL,
          humidity INTEGER NOT NULL,
          wind_speed_kmh REAL NOT NULL,
          weather_label TEXT NOT NULL,
          aqi INTEGER NOT NULL,
          aqi_category TEXT NOT NULL,
          alert_level TEXT NOT NULL,
          alert_reason TEXT,
          logged_at TEXT NOT NULL
        )`
      )
      .run()
      .then(() => undefined)
      .catch((err) => {
        climateTableReady = null;
        throw err;
      });
  }
  return climateTableReady;
}

async function getMunicipalAuthorities(db: D1Database): Promise<Array<Record<string, unknown>>> {
  const now = Date.now();
  if (municipalitiesCache && now < municipalitiesCache.expiresAt) {
    return municipalitiesCache.rows;
  }
  const allRows = await db
    .prepare(`SELECT * FROM municipal_authorities WHERE is_verified = 1`)
    .all<Record<string, unknown>>();
  const rows = allRows.results || [];
  municipalitiesCache = { rows, expiresAt: now + 1000 * 60 * 15 };
  return rows;
}

function wmoLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog / Haze';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow / Frost';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Variable';
}

// ============================================================================
// Worker entrypoint
// ============================================================================

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...corsHeaders(), ...securityHeaders() } });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const ip = getClientIp(request);

    try {
      // Root & health
      if (request.method === 'GET' && path === '/') {
        return json({
          service: 'civiclens-api',
          status: 'online',
          version: '2.0.0',
          endpoints: ['/api/health', '/api/auth/config', '/api/municipalities/lookup', '/api/map/issues'],
        });
      }

      if (request.method === 'GET' && path === '/api/health') {
        return json({
          ok: true,
          service: 'civiclens-api',
          version: '2.0.0',
          clients: ['android', 'web'],
          aiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
          authConfigured: Boolean(getAuthSecret(env)),
          googleAuthConfigured: getAllowedGoogleClientIds(env).length > 0,
          model: env.GEMINI_MODEL?.trim() || PRIMARY_GEMINI_MODEL,
          timestamp: new Date().toISOString(),
        });
      }

      if (request.method === 'GET' && path === '/api/auth/config') {
        const ids = getAllowedGoogleClientIds(env);
        return json(
          { googleClientId: ids[0] || DEFAULT_GOOGLE_CLIENT_ID },
          200,
          { 'Cache-Control': 'public, max-age=300' }
        );
      }

      if (request.method === 'GET' && path === '/download/apk') {
        const releaseUrl =
          'https://github.com/bharatvoiceofficial1-cmd/civic-lens/releases/download/latest-apk/CivicLens-AI-debug.apk';
        const apkRes = await fetch(releaseUrl, {
          redirect: 'follow',
          headers: { 'User-Agent': 'CivicLens-API/2.0' },
          cf: { cacheTtl: 300, cacheEverything: true },
        });
        if (!apkRes.ok || !apkRes.body) {
          return json({ error: 'Latest APK is temporarily unavailable.' }, 502);
        }
        const headers = new Headers({ ...corsHeaders(), ...securityHeaders() });
        headers.set('Content-Type', 'application/vnd.android.package-archive');
        headers.set('Content-Disposition', 'attachment; filename="CivicLens-debug.apk"');
        headers.set('Cache-Control', 'public, max-age=300');
        const len = apkRes.headers.get('Content-Length');
        if (len) headers.set('Content-Length', len);
        return new Response(apkRes.body, { status: 200, headers });
      }

      // ======================================================================
      // Auth routes
      // ======================================================================

      if (request.method === 'POST' && path === '/api/auth/register') {
        if (!checkRateLimit(`auth:reg:${ip}`, 12, 60_000)) {
          return json({ error: 'Too many sign-up attempts. Please wait a minute.' }, 429);
        }
        const secret = getAuthSecret(env);
        if (!secret) {
          logEvent('error', 'missing_auth_secret');
          return json({ error: 'Authentication service is temporarily unavailable.' }, 503);
        }

        const body = (await request.json().catch(() => ({}))) as {
          name?: string;
          email?: string;
          password?: string;
        };
        const name = (body.name || '').trim().slice(0, 80);
        const email = (body.email || '').trim().toLowerCase();
        const password = typeof body.password === 'string' ? body.password : '';

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: 'Please enter a valid name and email address.' }, 400);
        }
        if (password.length < 6 || password.length > 128) {
          return json({ error: 'Password must be between 6 and 128 characters.' }, 400);
        }

        const existing = await env.DB.prepare(`SELECT id FROM users WHERE lower(email) = ?`)
          .bind(email)
          .first();
        if (existing) {
          return json({ error: 'An account with this email already exists. Please log in.' }, 409);
        }

        const userId = `USR-${randomHex(6).toUpperCase()}`;
        const passwordHash = await hashPassword(password);
        const nowIso = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO users (id, google_sub, email, name, picture, password_hash, created_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(userId, `email:${email}`, email, name, null, passwordHash, nowIso, nowIso)
          .run();

        const token = await signSessionToken(
          { sub: userId, email, name, exp: Date.now() + SESSION_TTL_MS },
          secret
        );

        return json({ token, user: { id: userId, email, name, picture: null } }, 201);
      }

      if (request.method === 'POST' && path === '/api/auth/login') {
        if (!checkRateLimit(`auth:login:${ip}`, 20, 60_000)) {
          return json({ error: 'Too many login attempts. Please wait a minute.' }, 429);
        }
        const secret = getAuthSecret(env);
        if (!secret) {
          logEvent('error', 'missing_auth_secret');
          return json({ error: 'Authentication service is temporarily unavailable.' }, 503);
        }

        const body = (await request.json().catch(() => ({}))) as {
          email?: string;
          password?: string;
        };
        const email = (body.email || '').trim().toLowerCase();
        const password = typeof body.password === 'string' ? body.password : '';

        if (!email || !password) {
          return json({ error: 'Email and password are required.' }, 400);
        }

        const row = await env.DB.prepare(
          `SELECT id, email, name, picture, password_hash FROM users WHERE lower(email) = ? LIMIT 1`
        )
          .bind(email)
          .first<{
            id: string;
            email: string;
            name: string;
            picture: string | null;
            password_hash: string | null;
          }>();

        if (!row) {
          return json({ error: 'Invalid email or password.' }, 401);
        }
        if (!row.password_hash) {
          return json(
            { error: 'This account uses Google Sign-In. Please click "Continue with Google".' },
            401
          );
        }

        const check = await verifyPassword(password, row.password_hash);
        if (!check.valid) {
          return json({ error: 'Invalid email or password.' }, 401);
        }

        const nowIso = new Date().toISOString();
        if (check.needsUpgrade) {
          const upgradedHash = await hashPassword(password);
          await env.DB.prepare(`UPDATE users SET password_hash = ?, last_login_at = ? WHERE id = ?`)
            .bind(upgradedHash, nowIso, row.id)
            .run();
        } else {
          await env.DB.prepare(`UPDATE users SET last_login_at = ? WHERE id = ?`)
            .bind(nowIso, row.id)
            .run();
        }

        const token = await signSessionToken(
          { sub: row.id, email: row.email, name: row.name, exp: Date.now() + SESSION_TTL_MS },
          secret
        );

        return json({
          token,
          user: { id: row.id, email: row.email, name: row.name, picture: row.picture },
        });
      }

      if (request.method === 'POST' && path === '/api/auth/google') {
        if (!checkRateLimit(`auth:google:${ip}`, 20, 60_000)) {
          return json({ error: 'Too many sign-in attempts. Please wait a minute.' }, 429);
        }
        const secret = getAuthSecret(env);
        if (!secret) {
          logEvent('error', 'missing_auth_secret');
          return json({ error: 'Authentication service is temporarily unavailable.' }, 503);
        }

        const body = (await request.json().catch(() => ({}))) as {
          idToken?: string;
          accessToken?: string;
        };
        if (!body.idToken && !body.accessToken) {
          return json({ error: 'Google token is required.' }, 400);
        }

        const allowedClientIds = getAllowedGoogleClientIds(env);
        let googleUser: {
          sub?: string;
          email?: string;
          email_verified?: boolean | string;
          aud?: string;
          azp?: string;
          exp?: string | number;
          name?: string;
          picture?: string;
        } = {};

        if (body.idToken) {
          const verifyRes = await fetch(
            `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.idToken)}`,
            { signal: AbortSignal.timeout(10_000) }
          );
          if (!verifyRes.ok) {
            return json({ error: 'Invalid or expired Google ID token.' }, 401);
          }
          googleUser = (await verifyRes.json()) as typeof googleUser;

          const expSec = Number(googleUser.exp);
          if (Number.isFinite(expSec) && Date.now() > expSec * 1000) {
            return json({ error: 'Google sign-in token has expired. Please try again.' }, 401);
          }

          const tokenAud = (googleUser.aud || '').trim();
          if (allowedClientIds.length > 0 && !allowedClientIds.includes(tokenAud)) {
            logEvent('warn', 'google_aud_mismatch', { received: tokenAud });
            return json({ error: 'Google sign-in client ID mismatch. Please refresh the app.' }, 401);
          }
          if (googleUser.email_verified !== true && googleUser.email_verified !== 'true') {
            return json({ error: 'Google account email is not verified.' }, 401);
          }
        } else if (body.accessToken) {
          const [tokenInfoRes, infoRes] = await Promise.all([
            fetch(
              `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(body.accessToken)}`,
              { signal: AbortSignal.timeout(10_000) }
            ),
            fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${body.accessToken}` },
              signal: AbortSignal.timeout(10_000),
            }),
          ]);
          if (!tokenInfoRes.ok || !infoRes.ok) {
            return json({ error: 'Invalid or expired Google access token.' }, 401);
          }
          const tokenMeta = (await tokenInfoRes.json()) as { aud?: string; azp?: string; email_verified?: boolean | string };
          const tokenAud = (tokenMeta.aud || tokenMeta.azp || '').trim();
          if (allowedClientIds.length > 0 && tokenAud && !allowedClientIds.includes(tokenAud)) {
            return json({ error: 'Google access token audience mismatch.' }, 401);
          }
          googleUser = (await infoRes.json()) as typeof googleUser;
          if (googleUser.email_verified !== true && googleUser.email_verified !== 'true') {
            return json({ error: 'Google account email is not verified.' }, 401);
          }
        }

        const email = (googleUser.email || '').trim().toLowerCase();
        if (!googleUser.sub || !email) {
          return json({ error: 'Google account did not return a verified email.' }, 401);
        }

        const nowIso = new Date().toISOString();
        const displayName = (googleUser.name || email.split('@')[0]).trim().slice(0, 80);
        const existing = await env.DB.prepare(
          `SELECT id, google_sub, email, name, picture FROM users WHERE google_sub = ? OR lower(email) = ? LIMIT 1`
        )
          .bind(googleUser.sub, email)
          .first<{ id: string; google_sub?: string | null; email: string; name: string; picture: string | null }>();

        let userId = existing?.id;
        if (!userId) {
          userId = `USR-${randomHex(6).toUpperCase()}`;
          await env.DB.prepare(
            `INSERT INTO users (id, google_sub, email, name, picture, created_at, last_login_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(userId, googleUser.sub, email, displayName, googleUser.picture || null, nowIso, nowIso)
            .run();
        } else {
          const nextGoogleSub =
            !existing?.google_sub || existing.google_sub.startsWith('email:')
              ? googleUser.sub
              : existing.google_sub;
          await env.DB.prepare(
            `UPDATE users SET google_sub = ?, name = ?, picture = ?, last_login_at = ? WHERE id = ?`
          )
            .bind(
              nextGoogleSub,
              displayName || existing?.name || 'Civic User',
              googleUser.picture || existing?.picture || null,
              nowIso,
              userId
            )
            .run();
        }

        const token = await signSessionToken(
          { sub: userId, email, name: displayName, exp: Date.now() + SESSION_TTL_MS },
          secret
        );

        return json({
          token,
          user: {
            id: userId,
            email,
            name: displayName,
            picture: googleUser.picture || existing?.picture || null,
          },
        });
      }

      if (request.method === 'GET' && path === '/api/auth/me') {
        const authHeader = request.headers.get('Authorization') || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        const secret = getAuthSecret(env);
        if (!token || !secret) return json({ error: 'Unauthorized' }, 401);
        const payload = await verifySessionToken(token, secret);
        if (!payload || typeof payload.sub !== 'string') {
          return json({ error: 'Invalid or expired session token.' }, 401);
        }
        const row = await env.DB.prepare(
          `SELECT id, email, name, picture FROM users WHERE id = ? LIMIT 1`
        )
          .bind(payload.sub)
          .first<{ id: string; email: string; name: string; picture: string | null }>();
        if (!row) {
          return json({ error: 'Account no longer exists.' }, 401);
        }
        return json({ user: row });
      }

      if (request.method === 'DELETE' && path === '/api/auth/account') {
        const { userId } = await resolveOwnerIdentifiers(request, env);
        if (!userId) {
          return json({ error: 'Please sign in to delete your account.' }, 401);
        }
        const ownerId = `user:${userId}`;
        await env.DB.prepare(
          `DELETE FROM complaint_status_history WHERE complaint_id IN (SELECT id FROM complaints WHERE owner_id = ?)`
        )
          .bind(ownerId)
          .run();
        await env.DB.prepare(`DELETE FROM complaints WHERE owner_id = ?`).bind(ownerId).run();
        await ensureClimateTable(env.DB);
        await env.DB.prepare(`DELETE FROM climate_logs WHERE owner_id = ?`).bind(ownerId).run();
        await env.DB.prepare(`DELETE FROM users WHERE id = ?`).bind(userId).run();
        return json({ deleted: true });
      }

      // ======================================================================
      // AI Analysis endpoints (shared fast Gemini helper)
      // ======================================================================

      if (request.method === 'POST' && path === '/api/analyze') {
        if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
          return json({ error: 'Too many requests. Please wait a moment and retry.' }, 429);
        }
        const body = (await request.json().catch(() => ({}))) as {
          imageBase64?: string;
          mimeType?: string;
          location?: Record<string, unknown>;
          language?: string;
          citizenNote?: string;
        };
        if (!body.location) {
          return json({ error: 'location is required.' }, 400);
        }
        const img = sanitizeImageBase64(body.imageBase64);
        if ('error' in img) return json({ error: img.error }, 400);

        const inputContext = {
          preferred_language: body.language || 'English',
          timestamp: new Date().toISOString(),
          citizen_note: body.citizenNote ? String(body.citizenNote).slice(0, 500) : null,
          location: body.location,
        };

        const ai = await callGeminiJson<Record<string, unknown>>({
          env,
          systemPrompt: SYSTEM_PROMPT,
          maxOutputTokens: 1200,
          parts: [
            { inline_data: { mime_type: body.mimeType || 'image/jpeg', data: img.data } },
            { text: `Analyze this photograph and return structured JSON:\n${JSON.stringify(inputContext)}` },
          ],
        });
        if (!ai.ok) return json({ error: ai.error }, ai.status);
        return json({ ...ai.data, source_type: 'ai-generated' });
      }

      if (request.method === 'POST' && path === '/api/analyze-medicine') {
        if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
          return json({ error: 'Too many requests. Please wait a moment and retry.' }, 429);
        }
        const body = (await request.json().catch(() => ({}))) as {
          imageBase64?: string;
          mimeType?: string;
          language?: string;
        };
        const img = sanitizeImageBase64(body.imageBase64);
        if ('error' in img) return json({ error: img.error }, 400);

        const ai = await callGeminiJson({
          env,
          systemPrompt: MEDICINE_SYSTEM_PROMPT,
          maxOutputTokens: 1024,
          parts: [
            { inline_data: { mime_type: body.mimeType || 'image/jpeg', data: img.data } },
            { text: `Identify this medicine and respond in ${body.language || 'English'} using the required JSON schema.` },
          ],
        });
        if (!ai.ok) return json({ error: ai.error }, ai.status);
        return json(ai.data);
      }

      if (request.method === 'POST' && path === '/api/analyze-product') {
        if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
          return json({ error: 'Too many requests. Please wait a moment and retry.' }, 429);
        }
        const body = (await request.json().catch(() => ({}))) as {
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
                `https://openlibrary.org/api/books?bibkeys=ISBN:${barcode}&format=json&jscmd=data`,
                { signal: AbortSignal.timeout(6000) }
              );
              if (bookRes.ok) {
                const bookJson = (await bookRes.json()) as Record<string, unknown>;
                if (bookJson[`ISBN:${barcode}`]) {
                  openCatalogInfo = { source: 'OpenLibrary', data: bookJson[`ISBN:${barcode}`] };
                }
              }
            } else {
              const offRes = await fetch(
                `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
                { signal: AbortSignal.timeout(6000) }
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
            // Optional lookup
          }
        }

        const parts: Array<Record<string, unknown>> = [];
        if (body.imageBase64) {
          const img = sanitizeImageBase64(body.imageBase64);
          if ('error' in img) return json({ error: img.error }, 400);
          parts.push({ inline_data: { mime_type: body.mimeType || 'image/jpeg', data: img.data } });
        }
        parts.push({
          text: `Respond in ${body.language || 'English'}. Barcode: ${
            barcode || 'Not provided (read from image if visible)'
          }. Open catalog lookup: ${JSON.stringify(openCatalogInfo)}`,
        });

        const ai = await callGeminiJson<{
          amazon_search_query?: string;
          product_name?: string;
          barcode_number?: string;
        }>({
          env,
          systemPrompt: PRODUCT_SYSTEM_PROMPT,
          maxOutputTokens: 900,
          parts,
        });
        if (!ai.ok) return json({ error: ai.error }, ai.status);

        const query = encodeURIComponent(
          ai.data.amazon_search_query || ai.data.product_name || barcode || ''
        );
        return json({
          ...ai.data,
          amazon_url: `https://www.amazon.in/s?k=${query}`,
          flipkart_url: `https://www.flipkart.com/search?q=${query}`,
        });
      }

      if (request.method === 'POST' && path === '/api/analyze-missing-child') {
        if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
          return json({ error: 'Too many requests. Please wait a moment and retry.' }, 429);
        }
        const body = (await request.json().catch(() => ({}))) as {
          imageBase64?: string;
          mimeType?: string;
          childDetails?: string;
          location?: Record<string, unknown>;
          language?: string;
        };
        const img = sanitizeImageBase64(body.imageBase64);
        if ('error' in img) return json({ error: img.error }, 400);

        const contextPayload = {
          preferred_language: body.language || 'English',
          timestamp: new Date().toISOString(),
          citizen_gathered_details:
            (body.childDetails || '').slice(0, 1000) ||
            'Child could not provide name or parent phone number.',
          location: body.location || null,
        };

        const ai = await callGeminiJson({
          env,
          systemPrompt: MISSING_CHILD_SYSTEM_PROMPT,
          maxOutputTokens: 1200,
          parts: [
            { inline_data: { mime_type: body.mimeType || 'image/jpeg', data: img.data } },
            {
              text: `Analyze this lost/found child photograph and citizen notes, and return required JSON:\n${JSON.stringify(contextPayload)}`,
            },
          ],
        });
        if (!ai.ok) return json({ error: ai.error }, ai.status);
        return json(ai.data);
      }

      if (request.method === 'POST' && path === '/api/analyze-food') {
        if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
          return json({ error: 'Too many requests. Please wait a moment and retry.' }, 429);
        }
        const body = (await request.json().catch(() => ({}))) as {
          imageBase64?: string;
          mimeType?: string;
          barcode?: string;
          language?: string;
        };
        const barcode = (body.barcode || '').replace(/\D/g, '').trim();
        if (!body.imageBase64 && !barcode) {
          return json({ error: 'Please upload a packaged food photo or enter its barcode.' }, 400);
        }

        let catalogInfo: Record<string, unknown> | null = null;
        if (barcode) {
          try {
            const offRes = await fetch(
              `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
              { signal: AbortSignal.timeout(6000) }
            );
            if (offRes.ok) {
              const offJson = (await offRes.json()) as {
                status?: number;
                product?: Record<string, unknown>;
              };
              if (offJson.status === 1 && offJson.product) {
                catalogInfo = {
                  product_name: offJson.product.product_name,
                  brands: offJson.product.brands,
                  ingredients_text: offJson.product.ingredients_text,
                  allergens: offJson.product.allergens,
                  nutriscore_grade: offJson.product.nutriscore_grade,
                };
              }
            }
          } catch {
            // Optional lookup
          }
        }

        const parts: Array<Record<string, unknown>> = [];
        if (body.imageBase64) {
          const img = sanitizeImageBase64(body.imageBase64);
          if ('error' in img) return json({ error: img.error }, 400);
          parts.push({ inline_data: { mime_type: body.mimeType || 'image/jpeg', data: img.data } });
        }
        const today = new Date().toISOString().slice(0, 10);
        parts.push({
          text: `Respond in ${body.language || 'English'}. Today's date is ${today}. Barcode: ${
            barcode || 'Not provided'
          }. OpenFoodFacts lookup: ${JSON.stringify(catalogInfo)}`,
        });

        const ai = await callGeminiJson({
          env,
          systemPrompt: FOOD_FSSAI_SYSTEM_PROMPT,
          maxOutputTokens: 1024,
          parts,
        });
        if (!ai.ok) return json({ error: ai.error }, ai.status);
        return json(ai.data);
      }

      // ======================================================================
      // Location & municipal endpoints
      // ======================================================================

      if (request.method === 'GET' && path === '/api/pharmacies/nearby') {
        const lat = Number(url.searchParams.get('lat'));
        const lng = Number(url.searchParams.get('lng'));
        if (!isValidLatLng(lat, lng)) {
          return json({ error: 'Valid lat and lng query parameters are required.' }, 400);
        }

        const overpassQuery = `[out:json][timeout:10];(node["amenity"="pharmacy"](around:4000,${lat},${lng});way["amenity"="pharmacy"](around:4000,${lat},${lng}););out center 15;`;

        try {
          const osmRes = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `data=${encodeURIComponent(overpassQuery)}`,
            signal: AbortSignal.timeout(10_000),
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

          return json(
            { pharmacies, source: 'OpenStreetMap (Live)' },
            200,
            { 'Cache-Control': 'public, max-age=300' }
          );
        } catch {
          return json({ pharmacies: [], source: 'OpenStreetMap', notice: 'Could not reach OpenStreetMap right now.' });
        }
      }

      if (request.method === 'GET' && path === '/api/municipalities/lookup') {
        const city = (url.searchParams.get('city') || '').trim();
        const district = (url.searchParams.get('district') || '').trim();
        const state = (url.searchParams.get('state') || '').trim();
        const haystack = `${city} ${district} ${state}`.toLowerCase();

        const rows = await getMunicipalAuthorities(env.DB);
        const matched = rows.find((r) => {
          const dbCity = String(r.city || '').toLowerCase();
          return dbCity && haystack.includes(dbCity);
        });

        if (matched) {
          return json(
            {
              verified: true,
              authority_name: matched.authority_name,
              official_portal_url: matched.official_portal_url,
              official_email: matched.official_email,
              official_phone: matched.official_phone,
              source_name: matched.source_name,
              last_verified_at: matched.last_verified_at,
            },
            200,
            { 'Cache-Control': 'public, max-age=3600' }
          );
        }

        const label = city || district || state;
        return json(
          {
            verified: false,
            authority_name: label ? `${label} Municipal Authority` : 'Local Municipal Authority',
            official_portal_url: 'https://pgportal.gov.in',
            official_email: null,
            official_phone: null,
            source_name: null,
            last_verified_at: null,
            message:
              'No pre-saved local municipal WhatsApp number for this town. You can still send via WhatsApp (pick contact), Email, or the National CPGRAMS Portal.',
          },
          200,
          { 'Cache-Control': 'public, max-age=3600' }
        );
      }

      // ======================================================================
      // Complaints (owner-scoped, batched history lookup — zero N+1!)
      // ======================================================================

      if (request.method === 'GET' && path === '/api/complaints') {
        const page = Math.max(1, Math.floor(Number(url.searchParams.get('page') || 1)));
        const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('limit') || 20))));
        const offset = (page - 1) * limit;
        const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 120);
        const statusFilter = (url.searchParams.get('status') || '').trim();

        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        if (allowedOwnerIds.length === 0) {
          return json({ page, limit, total: 0, items: [] });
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

        const whereSql = `WHERE ${whereClauses.join(' AND ')}`;
        const [countRes, rowsRes] = await Promise.all([
          env.DB.prepare(`SELECT COUNT(*) as total FROM complaints ${whereSql}`)
            .bind(...params)
            .first<{ total: number }>(),
          env.DB.prepare(`SELECT * FROM complaints ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
            .bind(...params, limit, offset)
            .all<Record<string, unknown>>(),
        ]);

        const rows = rowsRes.results || [];
        const historyMap = new Map<string, Array<Record<string, unknown>>>();

        if (rows.length > 0) {
          const ids = rows.map((r) => String(r.id));
          const idPlaceholders = ids.map(() => '?').join(', ');
          const histRes = await env.DB.prepare(
            `SELECT complaint_id, status, note, changed_at
             FROM complaint_status_history
             WHERE complaint_id IN (${idPlaceholders})
             ORDER BY id ASC`
          )
            .bind(...ids)
            .all<Record<string, unknown>>();

          for (const h of histRes.results || []) {
            const cid = String(h.complaint_id);
            const list = historyMap.get(cid) || [];
            list.push({ status: h.status, note: h.note, changed_at: h.changed_at });
            historyMap.set(cid, list);
          }
        }

        const items = rows.map((row) => ({
          id: row.id,
          client_request_id: row.client_request_id,
          created_at: row.created_at,
          updated_at: row.updated_at,
          latitude: row.latitude,
          longitude: row.longitude,
          address: row.address,
          ward: row.ward,
          city: row.city,
          municipal_authority: row.municipal_authority,
          authority_verified: Boolean(row.authority_verified),
          issue_category: row.issue_category,
          issue_title: row.issue_title,
          issue_description: row.issue_description,
          category_reasoning: row.category_reasoning,
          severity: row.severity,
          confidence_score: row.confidence_score,
          responsible_department: row.responsible_department,
          suggested_solution: row.suggested_solution,
          estimated_urgency: row.estimated_urgency,
          source_type: row.source_type,
          application_language: row.application_language,
          whatsapp_application_text: row.whatsapp_application_text,
          status: row.status,
          image_url: row.image_data,
          history: historyMap.get(String(row.id)) || [],
        }));

        return json({ page, limit, total: countRes?.total || 0, items });
      }

      if (request.method === 'POST' && path === '/api/complaints') {
        const body = (await request.json().catch(() => ({}))) as {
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
        if (body.imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
          return json({ error: 'Image is too large. Please upload a smaller photo.' }, 400);
        }

        const { primaryOwnerId } = await resolveOwnerIdentifiers(request, env);
        if (!primaryOwnerId) {
          return json({ error: 'Device or account session identifier is required.' }, 400);
        }

        if (body.clientRequestId) {
          const existing = await env.DB.prepare(
            `SELECT * FROM complaints WHERE client_request_id = ? AND owner_id = ?`
          )
            .bind(String(body.clientRequestId), primaryOwnerId)
            .first<Record<string, unknown>>();
          if (existing) {
            return json({
              id: existing.id,
              created_at: existing.created_at,
              updated_at: existing.updated_at,
              status: existing.status,
              authority_verified: Boolean(existing.authority_verified),
              image_url: existing.image_data,
              deduplicated: true,
            });
          }
        }

        const id = makeId('CIV', 6);
        const nowIso = new Date().toISOString();
        const initialStatus =
          body.status && VALID_STATUSES.has(body.status) ? body.status : 'Ready to Share';

        const lat = Number(body.location.latitude || 0);
        const lng = Number(body.location.longitude || 0);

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
            body.clientRequestId ? String(body.clientRequestId).slice(0, 128) : null,
            primaryOwnerId,
            nowIso,
            nowIso,
            body.imageBase64,
            Number.isFinite(lat) ? lat : 0,
            Number.isFinite(lng) ? lng : 0,
            String(body.location.address || '').slice(0, 500),
            String(body.location.ward || '').slice(0, 120),
            String(body.location.city || '').slice(0, 120),
            String(body.location.municipalAuthority || '').slice(0, 200),
            body.location.authorityVerified ? 1 : 0,
            String(body.analysis.issue_category || 'Other civic problems').slice(0, 120),
            String(body.analysis.issue_title || 'Civic Issue').slice(0, 200),
            String(body.analysis.issue_description || '').slice(0, 2000),
            String(body.analysis.category_reasoning || 'User-provided classification').slice(0, 1000),
            String(body.analysis.severity || 'Medium').slice(0, 40),
            Number.isFinite(Number(body.analysis.confidence_score)) ? Number(body.analysis.confidence_score) : 0,
            String(body.analysis.responsible_department || 'Municipal Ward Office').slice(0, 160),
            String(body.analysis.suggested_solution || 'Inspection requested').slice(0, 1000),
            String(body.analysis.estimated_urgency || 'Within 7 Days').slice(0, 60),
            String(body.analysis.source_type || 'manual').slice(0, 40),
            String(body.applicationLanguage || 'English').slice(0, 40),
            String(body.whatsappApplicationText || '').slice(0, 4000),
            initialStatus
          )
          .run();

        await env.DB.prepare(
          `INSERT INTO complaint_status_history (complaint_id, status, note, changed_at) VALUES (?, ?, ?, ?)`
        )
          .bind(id, initialStatus, 'Complaint created and saved to cloud database.', nowIso)
          .run();

        return json(
          {
            id,
            created_at: nowIso,
            updated_at: nowIso,
            image_url: body.imageBase64,
            status: initialStatus,
            history: [
              {
                status: initialStatus,
                note: 'Complaint created and saved to cloud database.',
                changed_at: nowIso,
              },
            ],
          },
          201
        );
      }

      if (request.method === 'PATCH' && path.startsWith('/api/complaints/') && path.endsWith('/status')) {
        const id = decodeURIComponent(path.slice('/api/complaints/'.length, -'/status'.length));
        const body = (await request.json().catch(() => ({}))) as { status?: string; note?: string };

        if (!body.status || !VALID_STATUSES.has(body.status)) {
          return json({ error: 'Invalid complaint status.' }, 400);
        }

        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const existing = await env.DB.prepare(`SELECT id, owner_id FROM complaints WHERE id = ?`)
          .bind(id)
          .first<{ id: string; owner_id: string | null }>();
        if (!existing) return json({ error: 'Complaint not found.' }, 404);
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
          .bind(id, body.status, body.note ? String(body.note).slice(0, 500) : null, nowIso)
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
        if (!id || id.includes('/')) return json({ error: 'Invalid complaint ID.' }, 400);
        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const existing = await env.DB.prepare(`SELECT id, owner_id FROM complaints WHERE id = ?`)
          .bind(id)
          .first<{ id: string; owner_id: string | null }>();
        if (!existing) return json({ error: 'Complaint not found.' }, 404);
        if (!existing.owner_id || !allowedOwnerIds.includes(String(existing.owner_id))) {
          return json({ error: 'Not authorized to delete this complaint.' }, 403);
        }
        await env.DB.prepare(`DELETE FROM complaint_status_history WHERE complaint_id = ?`)
          .bind(id)
          .run();
        await env.DB.prepare(`DELETE FROM complaints WHERE id = ?`).bind(id).run();
        return json({ deleted: true, id });
      }

      // Public privacy-safe map
      if (request.method === 'GET' && path === '/api/map/issues') {
        const category = (url.searchParams.get('category') || '').trim();
        const severity = (url.searchParams.get('severity') || '').trim();
        const status = (url.searchParams.get('status') || '').trim();

        const clauses = ['latitude != 0', 'longitude != 0'];
        const bindings: unknown[] = [];
        if (category && category !== 'All') {
          clauses.push('issue_category = ?');
          bindings.push(category);
        }
        if (severity && severity !== 'All') {
          clauses.push('severity = ?');
          bindings.push(severity);
        }
        if (status && status !== 'All') {
          clauses.push('status = ?');
          bindings.push(status);
        }

        const rows = await env.DB.prepare(
          `SELECT id, latitude, longitude, issue_category, issue_title, severity, status, ward, city, created_at
           FROM complaints
           WHERE ${clauses.join(' AND ')}
           ORDER BY created_at DESC
           LIMIT 100`
        )
          .bind(...bindings)
          .all<{
            id: string;
            latitude: number;
            longitude: number;
            issue_category: string;
            issue_title: string;
            severity: string;
            status: string;
            ward: string;
            city: string;
            created_at: string;
          }>();

        // Round coordinates to ~110m precision to protect citizen privacy
        const items = (rows.results || []).map((r) => ({
          ...r,
          latitude: Math.round(Number(r.latitude) * 1000) / 1000,
          longitude: Math.round(Number(r.longitude) * 1000) / 1000,
        }));
        return json({ items }, 200, { 'Cache-Control': 'public, max-age=30' });
      }

      // ======================================================================
      // Emergency radar (batched responses + privacy fix: no owner_id leaks!)
      // ======================================================================

      if (request.method === 'POST' && path === '/api/emergencies') {
        await ensureEmergencyTables(env.DB);
        const { primaryOwnerId } = await resolveOwnerIdentifiers(request, env);
        if (!primaryOwnerId) {
          return json({ error: 'Device or account identity is required to broadcast.' }, 400);
        }
        const body = (await request.json().catch(() => ({}))) as {
          reporterName?: string;
          title?: string;
          category?: string;
          description?: string;
          severity?: string;
          latitude?: number;
          longitude?: number;
          address?: string;
          ward?: string;
          city?: string;
          state?: string;
          imageBase64?: string;
        };
        if (!body.title || !body.description) {
          return json({ error: 'Emergency title and description are required.' }, 400);
        }
        if (body.imageBase64 && body.imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
          return json({ error: 'Image is too large.' }, 400);
        }

        const id = makeId('EMG', 4);
        const createdAt = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO emergency_alerts (
            id, reporter_owner_id, reporter_name, title, category, description, severity,
            latitude, longitude, address, ward, city, state, image_data, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`
        )
          .bind(
            id,
            primaryOwnerId,
            (body.reporterName || 'CivicLens Citizen').trim().slice(0, 80),
            body.title.trim().slice(0, 160),
            (body.category || 'Emergency Civic Issue').trim().slice(0, 80),
            body.description.trim().slice(0, 1500),
            (body.severity || 'Critical').trim().slice(0, 40),
            Number.isFinite(Number(body.latitude)) ? Number(body.latitude) : 0,
            Number.isFinite(Number(body.longitude)) ? Number(body.longitude) : 0,
            (body.address || '').trim().slice(0, 400),
            (body.ward || '').trim().slice(0, 100),
            (body.city || '').trim().slice(0, 100),
            (body.state || '').trim().slice(0, 100),
            body.imageBase64 || '',
            createdAt
          )
          .run();

        return json({ id, status: 'active', created_at: createdAt }, 201);
      }

      if (request.method === 'GET' && path === '/api/emergencies/active') {
        await ensureEmergencyTables(env.DB);
        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();

        const alertsRes = await env.DB.prepare(
          `SELECT * FROM emergency_alerts WHERE status = 'active' AND created_at >= ? ORDER BY created_at DESC LIMIT 20`
        )
          .bind(cutoff)
          .all<{
            id: string;
            reporter_owner_id: string;
            reporter_name: string;
            title: string;
            category: string;
            description: string;
            severity: string;
            latitude: number;
            longitude: number;
            address: string;
            ward: string;
            city: string;
            state: string;
            image_data: string;
            status: string;
            created_at: string;
          }>();

        const alerts = alertsRes.results || [];
        const respByAlert = new Map<
          string,
          Array<{
            responder_owner_id: string;
            responder_name: string;
            action: 'interested' | 'denied';
            latitude: number | null;
            longitude: number | null;
            updated_at: string;
          }>
        >();

        if (alerts.length > 0) {
          const alertIds = alerts.map((a) => a.id);
          const placeholders = alertIds.map(() => '?').join(', ');
          const allRespRes = await env.DB.prepare(
            `SELECT alert_id, responder_owner_id, responder_name, action, latitude, longitude, updated_at
             FROM emergency_responses
             WHERE alert_id IN (${placeholders})
             ORDER BY updated_at DESC`
          )
            .bind(...alertIds)
            .all<{
              alert_id: string;
              responder_owner_id: string;
              responder_name: string;
              action: 'interested' | 'denied';
              latitude: number | null;
              longitude: number | null;
              updated_at: string;
            }>();

          for (const r of allRespRes.results || []) {
            const list = respByAlert.get(r.alert_id) || [];
            list.push(r);
            respByAlert.set(r.alert_id, list);
          }
        }

        const items = [];
        for (const a of alerts) {
          const isMine = allowedOwnerIds.includes(a.reporter_owner_id);
          const allResp = respByAlert.get(a.id) || [];
          const myResp = allResp.find((r) => allowedOwnerIds.includes(r.responder_owner_id));
          if (myResp?.action === 'denied') continue;

          const interestedResponders = allResp
            .filter((r) => r.action === 'interested')
            .map((r) => ({
              // Never expose responder_owner_id (contains user/device ID) to other clients
              responder_name: r.responder_name,
              action: r.action,
              latitude: r.latitude,
              longitude: r.longitude,
              updated_at: r.updated_at,
            }));

          const canViewDetails = isMine || myResp?.action === 'interested';
          items.push({
            id: a.id,
            title: a.title,
            category: a.category,
            severity: a.severity,
            city: a.city,
            state: a.state,
            ward: a.ward,
            created_at: a.created_at,
            status: a.status,
            is_mine: isMine,
            my_action: myResp?.action || null,
            interested_count: interestedResponders.length,
            ...(canViewDetails
              ? {
                  reporter_name: a.reporter_name,
                  description: a.description,
                  address: a.address,
                  latitude: a.latitude,
                  longitude: a.longitude,
                  image_url: a.image_data,
                  responders: interestedResponders,
                }
              : {}),
          });
        }

        return json({ items });
      }

      if (request.method === 'POST' && path.startsWith('/api/emergencies/') && path.endsWith('/respond')) {
        await ensureEmergencyTables(env.DB);
        const alertId = decodeURIComponent(path.slice('/api/emergencies/'.length, -'/respond'.length));
        const { primaryOwnerId } = await resolveOwnerIdentifiers(request, env);
        if (!primaryOwnerId) {
          return json({ error: 'Device or account identity is required.' }, 400);
        }
        const body = (await request.json().catch(() => ({}))) as {
          action?: 'interested' | 'denied';
          responderName?: string;
          latitude?: number | null;
          longitude?: number | null;
        };
        if (body.action !== 'interested' && body.action !== 'denied') {
          return json({ error: 'action must be interested or denied.' }, 400);
        }

        const alert = await env.DB.prepare(`SELECT * FROM emergency_alerts WHERE id = ?`)
          .bind(alertId)
          .first<Record<string, unknown>>();
        if (!alert) return json({ error: 'Emergency alert not found.' }, 404);

        const nowIso = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO emergency_responses (alert_id, responder_owner_id, responder_name, action, latitude, longitude, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(alert_id, responder_owner_id) DO UPDATE SET
             responder_name = excluded.responder_name,
             action = excluded.action,
             latitude = excluded.latitude,
             longitude = excluded.longitude,
             updated_at = excluded.updated_at`
        )
          .bind(
            alertId,
            primaryOwnerId,
            (body.responderName || 'CivicLens Responder').trim().slice(0, 80),
            body.action,
            typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : null,
            typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : null,
            nowIso
          )
          .run();

        if (body.action === 'denied') {
          return json({ id: alertId, action: 'denied' });
        }

        const respRows = await env.DB.prepare(
          `SELECT responder_name, action, latitude, longitude, updated_at
           FROM emergency_responses WHERE alert_id = ? AND action = 'interested' ORDER BY updated_at DESC`
        )
          .bind(alertId)
          .all();

        return json({
          id: alert.id,
          title: alert.title,
          category: alert.category,
          severity: alert.severity,
          city: alert.city,
          state: alert.state,
          ward: alert.ward,
          created_at: alert.created_at,
          status: alert.status,
          is_mine: false,
          my_action: 'interested',
          reporter_name: alert.reporter_name,
          description: alert.description,
          address: alert.address,
          latitude: alert.latitude,
          longitude: alert.longitude,
          image_url: alert.image_data,
          responders: respRows.results || [],
        });
      }

      if (request.method === 'PATCH' && path.startsWith('/api/emergencies/') && path.endsWith('/location')) {
        await ensureEmergencyTables(env.DB);
        const alertId = decodeURIComponent(path.slice('/api/emergencies/'.length, -'/location'.length));
        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        const body = (await request.json().catch(() => ({}))) as {
          latitude?: number;
          longitude?: number;
        };
        if (
          typeof body.latitude !== 'number' ||
          typeof body.longitude !== 'number' ||
          !isValidLatLng(body.latitude, body.longitude)
        ) {
          return json({ error: 'Valid latitude and longitude are required.' }, 400);
        }
        const alert = await env.DB.prepare(`SELECT reporter_owner_id FROM emergency_alerts WHERE id = ?`)
          .bind(alertId)
          .first<{ reporter_owner_id: string }>();
        if (!alert) return json({ error: 'Emergency alert not found.' }, 404);

        if (allowedOwnerIds.includes(alert.reporter_owner_id)) {
          await env.DB.prepare(`UPDATE emergency_alerts SET latitude = ?, longitude = ? WHERE id = ?`)
            .bind(body.latitude, body.longitude, alertId)
            .run();
        } else if (allowedOwnerIds.length > 0) {
          const placeholders = allowedOwnerIds.map(() => '?').join(', ');
          await env.DB.prepare(
            `UPDATE emergency_responses SET latitude = ?, longitude = ?, updated_at = ?
             WHERE alert_id = ? AND responder_owner_id IN (${placeholders})`
          )
            .bind(body.latitude, body.longitude, new Date().toISOString(), alertId, ...allowedOwnerIds)
            .run();
        }
        return json({ updated: true });
      }

      // ======================================================================
      // Live Climate & AQI monitor
      // ======================================================================

      if (request.method === 'GET' && path === '/api/climate/live') {
        const lat = Number(url.searchParams.get('lat'));
        const lng = Number(url.searchParams.get('lng'));
        if (!isValidLatLng(lat, lng)) {
          return json({ error: 'Valid lat and lng query parameters are required.' }, 400);
        }
        const city = (url.searchParams.get('city') || 'Local Area').trim().slice(0, 100);
        const heatLimit = Number(url.searchParams.get('heatLimit') || 40);
        const coldLimit = Number(url.searchParams.get('coldLimit') || 8);
        const shouldLog = url.searchParams.get('log') !== '0';

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max,weather_code&forecast_days=2&timezone=auto`;
        const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone&timezone=auto`;

        const [wRes, aRes] = await Promise.all([
          fetch(weatherUrl, { signal: AbortSignal.timeout(8000) }),
          fetch(aqiUrl, { signal: AbortSignal.timeout(8000) }),
        ]);
        if (!wRes.ok) {
          return json({ error: `Real-time weather service error (${wRes.status}).` }, 502);
        }

        const wData = (await wRes.json()) as {
          current?: Record<string, number>;
          hourly?: {
            time?: string[];
            temperature_2m?: number[];
            apparent_temperature?: number[];
            weather_code?: number[];
            precipitation_probability?: number[];
            wind_speed_10m?: number[];
          };
          daily?: {
            temperature_2m_max?: number[];
            temperature_2m_min?: number[];
            uv_index_max?: number[];
            weather_code?: number[];
          };
        };
        const aData = aRes.ok
          ? ((await aRes.json()) as { current?: Record<string, number> })
          : {};

        const cur = wData.current || {};
        const aqiCur = aData.current || {};
        const tempC = Number((cur.temperature_2m ?? 0).toFixed(1));
        const apparentC = Number((cur.apparent_temperature ?? tempC).toFixed(1));
        const humidity = Math.round(cur.relative_humidity_2m ?? 0);
        const windSpeed = Number((cur.wind_speed_10m ?? 0).toFixed(1));
        const windGusts = Number((cur.wind_gusts_10m ?? windSpeed).toFixed(1));
        const precip = Number((cur.precipitation ?? 0).toFixed(1));
        const wCode = Number(cur.weather_code ?? 0);
        const wLabel = wmoLabel(wCode);
        const aqi = Math.round(aqiCur.us_aqi ?? 0);
        const aqiCat =
          aqi <= 50
            ? 'Good'
            : aqi <= 100
              ? 'Moderate'
              : aqi <= 150
                ? 'Sensitive Groups'
                : aqi <= 200
                  ? 'Unhealthy'
                  : aqi <= 300
                    ? 'Very Unhealthy'
                    : 'Hazardous';

        const nowMs = Date.now();
        const hourlyTimes = wData.hourly?.time || [];
        const hourlyForecast = [];
        for (let i = 0; i < hourlyTimes.length && hourlyForecast.length < 12; i++) {
          const tMs = Date.parse(hourlyTimes[i]);
          if (!Number.isNaN(tMs) && tMs >= nowMs - 30 * 60 * 1000) {
            hourlyForecast.push({
              time: hourlyTimes[i],
              temp_c: Number((wData.hourly?.temperature_2m?.[i] ?? tempC).toFixed(1)),
              apparent_c: Number((wData.hourly?.apparent_temperature?.[i] ?? apparentC).toFixed(1)),
              weather_label: wmoLabel(Number(wData.hourly?.weather_code?.[i] ?? wCode)),
              precip_prob: Math.round(wData.hourly?.precipitation_probability?.[i] ?? 0),
              wind_kmh: Number((wData.hourly?.wind_speed_10m?.[i] ?? windSpeed).toFixed(1)),
            });
          }
        }

        const peakNextHoursHeat = hourlyForecast.reduce(
          (max, h) => Math.max(max, h.apparent_c, h.temp_c),
          Math.max(tempC, apparentC)
        );
        const minNextHoursCold = hourlyForecast.reduce(
          (min, h) => Math.min(min, h.apparent_c, h.temp_c),
          Math.min(tempC, apparentC)
        );

        let alertLevel: 'normal' | 'caution' | 'severe_heat' | 'severe_cold' | 'severe_aqi' = 'normal';
        let shouldVibrate = false;
        let alertTitle = 'Safe Outdoor & School Ground Conditions';
        let alertReason = 'Temperature, wind, and air quality are within normal outdoor limits.';
        let groundAdvisory =
          'Normal outdoor school assemblies, ground activities, and public commute can proceed.';

        if (tempC >= heatLimit || apparentC >= heatLimit + 2) {
          alertLevel = 'severe_heat';
          shouldVibrate = true;
          alertTitle = `SEVERE HEAT DANGER (${tempC}°C · Feels ${apparentC}°C)`;
          alertReason = `Current heat exceeds the ${heatLimit}°C danger limit (next-hours peak ${peakNextHoursHeat}°C).`;
          groundAdvisory =
            'Suspend open-ground school assemblies, sports, and midday outdoor labour. Move everyone to shade & hydrate immediately.';
        } else if (tempC <= coldLimit || apparentC <= coldLimit - 2) {
          alertLevel = 'severe_cold';
          shouldVibrate = true;
          alertTitle = `SEVERE COLD DANGER (${tempC}°C · Feels ${apparentC}°C)`;
          alertReason = `Current cold drops below the ${coldLimit}°C danger limit (next-hours low ${minNextHoursCold}°C).`;
          groundAdvisory =
            'Avoid prolonged open-ground exposure for children and elderly. Wear thermal layers and move school assemblies indoors.';
        } else if (aqi >= 200) {
          alertLevel = 'severe_aqi';
          shouldVibrate = true;
          alertTitle = `SEVERE AIR QUALITY ALERT (AQI ${aqi})`;
          alertReason = `Air quality is ${aqiCat} (PM2.5 ${aqiCur.pm2_5 ?? 'N/A'} µg/m³).`;
          groundAdvisory =
            'Cancel vigorous outdoor ground activities; wear N95 masks outdoors and keep classrooms ventilated safely.';
        } else if (peakNextHoursHeat >= heatLimit) {
          alertLevel = 'caution';
          alertTitle = `Upcoming Heat Advisory (Peak ${peakNextHoursHeat}°C expected)`;
          alertReason = `Heat is expected to cross ${heatLimit}°C in the coming hours.`;
          groundAdvisory =
            'Finish outdoor ground activities early and arrange drinking water & shaded rest areas.';
        } else if (minNextHoursCold <= coldLimit) {
          alertLevel = 'caution';
          alertTitle = `Upcoming Cold Advisory (Low ${minNextHoursCold}°C expected)`;
          alertReason = `Temperature is expected to drop below ${coldLimit}°C in the coming hours.`;
          groundAdvisory =
            'Keep warm clothing ready and limit early-morning or late-evening outdoor ground exposure.';
        } else if (aqi >= 101 || wCode >= 95) {
          alertLevel = 'caution';
          alertTitle = wCode >= 95 ? 'Thunderstorm Advisory' : `Moderate-Poor Air Quality (AQI ${aqi})`;
          alertReason = wCode >= 95 ? 'Thunderstorm conditions detected.' : `Air quality is ${aqiCat}.`;
          groundAdvisory = 'Monitor conditions before scheduling long outdoor school or public events.';
        }

        const fetchedAt = new Date().toISOString();
        let logged = false;
        const { primaryOwnerId } = await resolveOwnerIdentifiers(request, env);
        if (shouldLog && primaryOwnerId) {
          await ensureClimateTable(env.DB);
          await env.DB.prepare(
            `INSERT INTO climate_logs (
              owner_id, city, latitude, longitude, temperature_c, apparent_temp_c,
              humidity, wind_speed_kmh, weather_label, aqi, aqi_category,
              alert_level, alert_reason, logged_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              primaryOwnerId,
              city,
              lat,
              lng,
              tempC,
              apparentC,
              humidity,
              windSpeed,
              wLabel,
              aqi,
              aqiCat,
              alertLevel,
              alertReason,
              fetchedAt
            )
            .run();
          logged = true;
        }

        return json(
          {
            city,
            latitude: Math.round(lat * 1000) / 1000,
            longitude: Math.round(lng * 1000) / 1000,
            fetched_at: fetchedAt,
            temperature_c: tempC,
            apparent_temp_c: apparentC,
            humidity,
            wind_speed_kmh: windSpeed,
            wind_gusts_kmh: windGusts,
            precipitation_mm: precip,
            weather_code: wCode,
            weather_label: wLabel,
            is_day: Boolean(cur.is_day ?? 1),
            aqi,
            aqi_category: aqiCat,
            pm25: aqiCur.pm2_5 !== undefined ? Number(aqiCur.pm2_5.toFixed(1)) : null,
            pm10: aqiCur.pm10 !== undefined ? Number(aqiCur.pm10.toFixed(1)) : null,
            no2: aqiCur.nitrogen_dioxide !== undefined ? Number(aqiCur.nitrogen_dioxide.toFixed(1)) : null,
            ozone: aqiCur.ozone !== undefined ? Number(aqiCur.ozone.toFixed(1)) : null,
            uv_index_max:
              wData.daily?.uv_index_max?.[0] !== undefined
                ? Number(wData.daily.uv_index_max[0].toFixed(1))
                : null,
            today_max_c:
              wData.daily?.temperature_2m_max?.[0] !== undefined
                ? Number(wData.daily.temperature_2m_max[0].toFixed(1))
                : null,
            today_min_c:
              wData.daily?.temperature_2m_min?.[0] !== undefined
                ? Number(wData.daily.temperature_2m_min[0].toFixed(1))
                : null,
            tomorrow_max_c:
              wData.daily?.temperature_2m_max?.[1] !== undefined
                ? Number(wData.daily.temperature_2m_max[1].toFixed(1))
                : null,
            tomorrow_min_c:
              wData.daily?.temperature_2m_min?.[1] !== undefined
                ? Number(wData.daily.temperature_2m_min[1].toFixed(1))
                : null,
            tomorrow_label: wmoLabel(Number(wData.daily?.weather_code?.[1] ?? wCode)),
            alert_level: alertLevel,
            should_vibrate: shouldVibrate,
            alert_title: alertTitle,
            alert_reason: alertReason,
            ground_advisory: groundAdvisory,
            hourly_forecast: hourlyForecast,
            logged,
          },
          200,
          shouldLog ? undefined : { 'Cache-Control': 'public, max-age=120' }
        );
      }

      if (request.method === 'GET' && path === '/api/climate/logs') {
        await ensureClimateTable(env.DB);
        const { allowedOwnerIds } = await resolveOwnerIdentifiers(request, env);
        if (allowedOwnerIds.length === 0) return json({ items: [] });

        const placeholders = allowedOwnerIds.map(() => '?').join(', ');
        const rows = await env.DB.prepare(
          `SELECT id, city, temperature_c, apparent_temp_c, humidity, wind_speed_kmh,
                  weather_label, aqi, aqi_category, alert_level, alert_reason, logged_at
           FROM climate_logs
           WHERE owner_id IN (${placeholders})
           ORDER BY id DESC
           LIMIT 30`
        )
          .bind(...allowedOwnerIds)
          .all();
        return json({ items: rows.results || [] });
      }

      return json({ error: 'Not found' }, 404);
    } catch (err) {
      logEvent('error', 'unhandled_worker_error', {
        path,
        method: request.method,
        message: err instanceof Error ? err.message : String(err),
      });
      return json({ error: 'Internal server error. Please try again shortly.' }, 500);
    }
  },
};
