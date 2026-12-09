export interface RoadContractorRecord {
  roadName: string;
  roadBuiltDate: string;
  warrantyYears: number;
  contractorName: string;
  contractorPhone: string;
  tenderId: string;
}

export interface CivicLocation {
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  city: string;
  municipalCorporation: string;
  municipalWhatsapp: string;
  roadRecord: RoadContractorRecord | null;
}

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface OpenMindAnalysisResult {
  is_valid_civic_issue: boolean;
  rejection_reason: string | null;
  issue_title: string;
  issue_description: string;
  responsible_department: string;
  severity: SeverityLevel;
  safety_hazard_note: string | null;
  warranty_flag: boolean;
  application_language: string;
  whatsapp_application_text: string;
}

export interface CivicReport {
  id: string;
  createdAt: string;
  imageUrl: string;
  location: CivicLocation;
  analysis: OpenMindAnalysisResult;
  status: 'Drafted' | 'Sent via WhatsApp' | 'Resolved';
  mode: 'live-gemini' | 'demo-simulation';
}
