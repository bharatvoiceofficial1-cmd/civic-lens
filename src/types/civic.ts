export type ComplaintStatus =
  | 'Draft'
  | 'Ready to Share'
  | 'Opened in WhatsApp'
  | 'Submitted (Verified)'
  | 'Acknowledged'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type AnalysisSourceType = 'ai-generated' | 'manual';

export interface CivicLocation {
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  city: string;
  state: string;
  municipalAuthority: string;
  authorityVerified: boolean;
  officialPhone: string | null;
  officialEmail: string | null;
  officialPortalUrl: string | null;
  authoritySource: string | null;
  authorityLastVerifiedAt: string | null;
  authorityNotice: string | null;
}

export interface CivicAnalysisResult {
  is_valid_civic_issue: boolean;
  rejection_reason: string | null;
  issue_category: string;
  issue_title: string;
  issue_description: string;
  category_reasoning: string;
  severity: SeverityLevel;
  confidence_score: number;
  responsible_department: string;
  suggested_solution: string;
  estimated_urgency: string;
  application_language: string;
  whatsapp_application_text: string;
  source_type: AnalysisSourceType;
}

export interface StatusHistoryItem {
  status: ComplaintStatus;
  note: string | null;
  changed_at: string;
}

export interface CivicReport {
  id: string;
  created_at: string;
  updated_at: string;
  image_url: string;
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  city: string;
  municipal_authority: string;
  authority_verified: boolean;
  issue_category: string;
  issue_title: string;
  issue_description: string;
  category_reasoning: string;
  severity: SeverityLevel;
  confidence_score: number;
  responsible_department: string;
  suggested_solution: string;
  estimated_urgency: string;
  source_type: AnalysisSourceType;
  application_language: string;
  whatsapp_application_text: string;
  status: ComplaintStatus;
  history: StatusHistoryItem[];
  isOfflineDraft?: boolean;
}

export interface MedicineAnalysisResult {
  is_valid_medicine: boolean;
  rejection_reason: string | null;
  medicine_name: string;
  generic_composition: string;
  category: string;
  what_it_is_used_for: string;
  how_to_use: string;
  best_time_to_take: string;
  key_warnings: string;
  generic_alternative: string;
  disclaimer: string;
}

export interface NearbyPharmacy {
  id: string;
  name: string;
  phone: string | null;
  address: string;
  opening_hours: string | null;
  latitude: number;
  longitude: number;
  distance_km: number;
  google_maps_url: string;
}

export interface MissingChildAlertResult {
  is_valid_photo: boolean;
  rejection_reason: string | null;
  observed_appearance: string;
  approximate_age_range: string;
  gathered_information_summary: string;
  urgency_level: string;
  recommended_helplines: string[];
  police_application_letter: string;
  whatsapp_alert_text: string;
}

export interface ProductScanResult {
  is_valid_product: boolean;
  rejection_reason: string | null;
  barcode_number: string | null;
  product_name: string;
  brand: string;
  category: string;
  price_info: string;
  product_brief: string;
  precautions_and_warnings: string;
  amazon_search_query: string;
  amazon_url: string;
  flipkart_url: string;
}

export interface PublicMapIssue {
  id: string;
  latitude: number;
  longitude: number;
  issue_category: string;
  issue_title: string;
  severity: SeverityLevel;
  status: ComplaintStatus;
  ward: string;
  city: string;
  created_at: string;
}

export interface FoodFssaiAnalysisResult {
  is_valid_food: boolean;
  rejection_reason: string | null;
  product_name: string;
  brand: string;
  fssai_license_number: string | null;
  fssai_status: 'Verified Format (14-digit)' | 'Not Visible on Label';
  mfg_or_expiry_found: string;
  is_still_usable: boolean;
  usability_verdict: string;
  overall_safety: 'Safe' | 'Caution' | 'Avoid';
  ingredients_summary: string;
  sugar_sodium_alert: string;
  allergen_warnings: string;
  child_safety_note: string;
}

export interface EmergencyResponder {
  responder_owner_id: string;
  responder_name: string;
  action: 'interested' | 'denied';
  latitude: number | null;
  longitude: number | null;
  updated_at: string;
}

export interface EmergencyAlertItem {
  id: string;
  title: string;
  category: string;
  severity: SeverityLevel;
  city: string;
  state: string;
  ward: string;
  created_at: string;
  status: 'active' | 'resolved';
  is_mine: boolean;
  my_action: 'interested' | 'denied' | null;
  interested_count: number;
  // Detailed fields only returned when is_mine === true or my_action === 'interested'
  reporter_name?: string;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  image_url?: string;
  responders?: EmergencyResponder[];
}

export type ClimateAlertLevel =
  | 'normal'
  | 'caution'
  | 'severe_heat'
  | 'severe_cold'
  | 'severe_aqi';

export interface ClimateHourlyPoint {
  time: string;
  temp_c: number;
  apparent_c: number;
  weather_label: string;
  precip_prob: number;
  wind_kmh: number;
}

export interface ClimateLiveSnapshot {
  city: string;
  latitude: number;
  longitude: number;
  fetched_at: string;
  temperature_c: number;
  apparent_temp_c: number;
  humidity: number;
  wind_speed_kmh: number;
  wind_gusts_kmh: number;
  precipitation_mm: number;
  weather_code: number;
  weather_label: string;
  is_day: boolean;
  aqi: number;
  aqi_category: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  ozone: number | null;
  uv_index_max: number | null;
  today_max_c: number | null;
  today_min_c: number | null;
  tomorrow_max_c: number | null;
  tomorrow_min_c: number | null;
  tomorrow_label: string;
  alert_level: ClimateAlertLevel;
  should_vibrate: boolean;
  alert_title: string;
  alert_reason: string;
  ground_advisory: string;
  hourly_forecast: ClimateHourlyPoint[];
  logged: boolean;
}

export interface ClimateLogEntry {
  id: number;
  city: string;
  temperature_c: number;
  apparent_temp_c: number;
  humidity: number;
  wind_speed_kmh: number;
  weather_label: string;
  aqi: number;
  aqi_category: string;
  alert_level: ClimateAlertLevel;
  alert_reason: string | null;
  logged_at: string;
}
