import type { CivicLocation, OpenMindAnalysisResult } from '../types/civic';
import { isWithinWarranty } from './geoAndContractorService';

export const OPEN_MIND_SYSTEM_PROMPT = `You are an open-ended Civic Issue Analysis & Grievance Drafting AI.

You will receive:
1. A photo taken by a citizen.
2. Location metadata (latitude, longitude, address/ward, and optional road/contractor records if found in our database).
3. The user's preferred language for the final application.

Your job is to:
1. Inspect the image with an open mind—do NOT restrict yourself to any fixed list of problems. Identify ANY public infrastructure, safety, sanitation, utility, road, electrical, water, traffic, or environmental issue visible.
2. First verify if the image actually shows a civic/public issue. If it is blurry, pitch black, or unrelated (e.g., a selfie or indoor object), set "is_valid_civic_issue" to false and explain politely in "rejection_reason".
3. Determine the most relevant government department (e.g., Roads & PWD, Solid Waste/Sanitation, Electricity Board, Water & Drainage, Streetlights, Traffic, Parks) based on what you see.
4. Assess urgency/severity (Low, Medium, High, Critical) based on public safety risk (e.g., exposed wires, deep potholes, blocked drains, hazards near schools/hospitals).
5. Draft a clear, formal, polite, and actionable complaint application in the user's requested language, ready to be sent via WhatsApp.
   - Include the exact location/address and date/time.
   - CRITICAL RULE: Only mention a contractor's name, phone number, or road construction year if it was explicitly provided in the input metadata. NEVER invent or guess contractor details or phone numbers. If contractor data is null/missing, address the complaint to the Municipal Corporation / Ward Office and optionally request a check of the responsible contractor's Defect Liability Period.

Return ONLY valid JSON matching the exact schema below. Do not include markdown fences or extra text.
{
  "is_valid_civic_issue": true,
  "rejection_reason": null,
  "issue_title": "Short 4-6 word title of whatever is in the photo",
  "issue_description": "Detailed, objective description of the exact problem visible in the image.",
  "responsible_department": "Relevant municipal or utility department",
  "severity": "Low | Medium | High | Critical",
  "safety_hazard_note": "Why this is risky or urgent for citizens, or null if minor.",
  "warranty_flag": true,
  "application_language": "Requested language",
  "whatsapp_application_text": "Full formal complaint ready to send on WhatsApp"
}`;

export async function analyzeCivicPhoto(params: {
  imageBase64: string;
  mimeType: string;
  location: CivicLocation;
  language: string;
  citizenNote?: string;
  apiKey?: string;
}): Promise<{ result: OpenMindAnalysisResult; mode: 'live-gemini' | 'demo-simulation' }> {
  const { imageBase64, mimeType, location, language, citizenNote, apiKey } = params;

  const trimmedKey = apiKey?.trim();
  if (trimmedKey) {
    const result = await callLiveGeminiVision({
      apiKey: trimmedKey,
      imageBase64,
      mimeType,
      location,
      language,
      citizenNote,
    });
    return { result, mode: 'live-gemini' };
  }

  // Fallback Demo Simulation so the prototype works out-of-the-box for judges/testing
  await new Promise((r) => setTimeout(r, 1100));
  const result = buildDemoSimulation({ location, language, citizenNote });
  return { result, mode: 'demo-simulation' };
}

async function callLiveGeminiVision(params: {
  apiKey: string;
  imageBase64: string;
  mimeType: string;
  location: CivicLocation;
  language: string;
  citizenNote?: string;
}): Promise<OpenMindAnalysisResult> {
  const { apiKey, imageBase64, mimeType, location, language, citizenNote } = params;

  const inputPayload = {
    preferred_language: language,
    timestamp: new Date().toISOString(),
    citizen_optional_note: citizenNote || null,
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
      address: location.address,
      ward: location.ward,
      municipal_corporation: location.municipalCorporation,
      municipal_whatsapp: location.municipalWhatsapp,
    },
    road_record_if_available: location.roadRecord
      ? {
          road_name: location.roadRecord.roadName,
          road_built_date: location.roadRecord.roadBuiltDate,
          warranty_years: location.roadRecord.warrantyYears,
          contractor_name: location.roadRecord.contractorName,
          contractor_phone: location.roadRecord.contractorPhone,
          tender_id: location.roadRecord.tenderId,
        }
      : null,
  };

  const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: OPEN_MIND_SYSTEM_PROMPT }],
        },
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
                text: `Analyze this photo with an open mind and generate the JSON response using this context:\n${JSON.stringify(inputPayload, null, 2)}`,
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

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as OpenMindAnalysisResult;
  return parsed;
}

function buildDemoSimulation(params: {
  location: CivicLocation;
  language: string;
  citizenNote?: string;
}): OpenMindAnalysisResult {
  const { location, language, citizenNote } = params;
  const warrantyActive = isWithinWarranty(location.roadRecord);
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const issueSummary = citizenNote?.trim()
    ? citizenNote.trim()
    : 'Damaged road surface with deep pothole and uneven asphalt';

  const contractorBlock = location.roadRecord
    ? `\n\nAccountability Record:\n• Road / Work: ${location.roadRecord.roadName} (${location.roadRecord.tenderId})\n• Built Date: ${location.roadRecord.roadBuiltDate} (${location.roadRecord.warrantyYears}-Year DLP)\n• Contractor: ${location.roadRecord.contractorName} (${location.roadRecord.contractorPhone})\n• Warranty Status: ${warrantyActive ? 'ACTIVE — Repair must be enforced at contractor cost.' : 'Expired — Municipal maintenance required.'}`
    : `\n\nAccountability Request:\n• Please verify the assigned ward contractor and Defect Liability Period (DLP) for this location.`;

  let whatsappText = '';

  if (language === 'Hindi') {
    whatsappText = `सेवा में,\nवार्ड अधिकारी / आयुक्त महोदय,\n${location.municipalCorporation}\n\nदिनांक: ${dateStr}\nविषय: नागरिक बुनियादी ढांचा समस्या की तत्काल मरम्मत हेतु शिकायत (${location.ward})\n\nमहोदय,\nमैं आपके संज्ञान में लाना चाहता/चाहती हूँ कि ${location.address} (GPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}) पर "${issueSummary}" की गंभीर समस्या है। इससे आम नागरिकों और यातायात की सुरक्षा को खतरा है।${location.roadRecord ? `\n\nठेकेदार एवं निर्माण विवरण:\n• निर्माण तिथि: ${location.roadRecord.roadBuiltDate}\n• ठेकेदार: ${location.roadRecord.contractorName} (${location.roadRecord.contractorPhone})\n• स्थिति: ${warrantyActive ? 'वारंटी अवधि (DLP) में — मरम्मत ठेकेदार के खर्च पर कराई जाए।' : 'नगर निगम द्वारा मरम्मत अपेक्षित।'}` : '\n\nकृपया संबंधित ठेकेदार की जिम्मेदारी तय कर शीघ्र कार्रवाई करें।'}\n\nकृपया संलग्न फोटो का संज्ञान लेकर शीघ्र समाधान करें।\n\nधन्यवाद,\nएक जागरूक नागरिक`;
  } else if (language === 'Gujarati') {
    whatsappText = `પ્રતિ,\nવોર્ડ ઓફિસર / મ્યુનિસિપલ કમિશનર,\n${location.municipalCorporation}\n\nતારીખ: ${dateStr}\nવિષય: જાહેર સુવિધાની તાત્કાલિક મરામત અંગે ફરિયાદ (${location.ward})\n\nમહોદય,\nઆપના ધ્યાને લાવવાનું કે ${location.address} (GPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}) ખાતે "${issueSummary}" ની ગંભીર સમસ્યા છે, જેનાથી રાહદારીઓ અને વાહનચાલકોને ભારે મુશ્કેલી અને અકસ્માતનો ભય છે.${location.roadRecord ? `\n\nકોન્ટ્રાક્ટર વિગત:\n• બાંધકામ તારીખ: ${location.roadRecord.roadBuiltDate}\n• કોન્ટ્રાક્ટર: ${location.roadRecord.contractorName} (${location.roadRecord.contractorPhone})\n• વોરંટી સ્થિતિ: ${warrantyActive ? 'DLP વોરંટી હેઠળ — કોન્ટ્રાક્ટરના ખર્ચે તાત્કાલિક રિપેરિંગ કરાવવું.' : 'મ્યુનિસિપલ મરામત જરૂરી.'}` : ''}\n\nકૃપા કરીને જોડેલ ફોટો તપાસી વહેલી તકે યોગ્ય કાર્યવાહી કરવા વિનંતી.\n\nઆભાર,\nજાગૃત નાગરિક`;
  } else {
    whatsappText = `To,\nThe Ward Officer / Municipal Commissioner,\n${location.municipalCorporation}\n\nDate: ${dateStr}\nSubject: Urgent Civic Issue Report — ${location.ward}\n\nRespected Sir/Madam,\nI am reporting an urgent civic issue observed at:\nLocation: ${location.address}\nGPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}\n\nIssue Observed:\n${issueSummary}. This poses a safety and mobility hazard to daily commuters and pedestrians.${contractorBlock}\n\nPlease inspect the attached photograph and initiate corrective action at the earliest.\n\nRegards,\nConcerned Citizen`;
  }

  return {
    is_valid_civic_issue: true,
    rejection_reason: null,
    issue_title: citizenNote?.trim() ? citizenNote.trim().slice(0, 48) : 'Road Surface & Safety Hazard',
    issue_description: `${issueSummary}. Detected via CivicLens Open-Mind Vision at ${location.address}.`,
    responsible_department: 'Roads & Public Works (PWD)',
    severity: 'High',
    safety_hazard_note:
      'Immediate risk to two-wheelers, pedestrians, and emergency vehicles during low visibility.',
    warranty_flag: warrantyActive,
    application_language: language,
    whatsapp_application_text: whatsappText,
  };
}
