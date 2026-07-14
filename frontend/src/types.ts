export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface SSLAnalysis {
  is_https: boolean;
  issuer: string | null;
  expiration_date: string | null;
  cipher_suite: string | null;
  is_valid: boolean;
}

export interface DomainIntelligence {
  registrar: string | null;
  domain_age_days: number | null;
  expiration_date: string | null;
  country: string | null;
  raw_whois: Record<string, any> | null;
}

export interface Prediction {
  classification: 'LEGITIMATE' | 'SUSPICIOUS' | 'PHISHING';
  confidence: number;
  features: Record<string, any>;
  feature_importances: Record<string, number>;
  explanation: string;
}

export interface Scan {
  id: string;
  url: string;
  screenshot_url: string | null;
  risk_score: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  is_favorite: boolean;
  created_at: string;
}

export interface ScanDetail extends Scan {
  prediction: Prediction | null;
  domain_intelligence: DomainIntelligence | null;
  ssl_analysis: SSLAnalysis | null;
}

export interface TrendPoint {
  date: string;
  legitimate: number;
  suspicious: number;
  phishing: number;
}

export interface AnalyticsSummary {
  total_scans: number;
  phishing_count: number;
  suspicious_count: number;
  legitimate_count: number;
  false_positives: number;
  accuracy_rate: number;
  trends: TrendPoint[];
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  ip_address: string | null;
  details: string | null;
  created_at: string;
}

export interface SystemHealth {
  status: 'HEALTHY' | 'DEGRADED';
  db_connected: boolean;
  redis_connected: boolean;
  celery_active: boolean;
  cpu_percent: number;
  memory_percent: number;
}
