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

export async function analyzeCivicImageServer({
  apiKey,
  imageBase64,
  mimeType,
  location,
  language,
  citizenNote,
}) {
  if (!apiKey) {
    const err = new Error(
      'Server GEMINI_API_KEY is not configured. Configure server/.env or use Manual Entry.'
    );
    err.statusCode = 503;
    throw err;
  }

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  if (!cleanBase64 || cleanBase64.length < 100) {
    const err = new Error('Uploaded image is empty or invalid.');
    err.statusCode = 400;
    throw err;
  }

  const inputContext = {
    preferred_language: language || 'English',
    timestamp: new Date().toISOString(),
    citizen_note: citizenNote || null,
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
      address: location.address,
      ward: location.ward,
      city: location.city,
      municipal_authority: location.municipalAuthority,
      authority_verified: location.authorityVerified,
    },
  };

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const generationConfig = {
    responseMimeType: 'application/json',
    temperature: 0.15,
    maxOutputTokens: 1200,
    ...(model.startsWith('gemini-2.5-') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                inline_data: {
                  mime_type: mimeType || 'image/jpeg',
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
        generationConfig,
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    const err = new Error(`Gemini API failed (${response.status}): ${detail.slice(0, 200)}`);
    err.statusCode = 502;
    throw err;
  }

  const payload = await response.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    const err = new Error('AI returned an empty response.');
    err.statusCode = 502;
    throw err;
  }

  const parsed = JSON.parse(rawText);
  return {
    ...parsed,
    source_type: 'ai-generated',
  };
}
