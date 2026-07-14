from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from uuid import UUID
from datetime import datetime

# --- Token & Authentication Schemas ---
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    user_id: Optional[UUID] = None

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None

class PasswordChangeRequest(BaseModel):
    old_password: str
    new_password: str

class ResetPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordSubmit(BaseModel):
    token: str
    new_password: str

class UserResponse(UserBase):
    id: UUID
    is_active: bool
    is_verified: bool
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- SSL & WHOIS Detailed Responses ---
class SSLAnalysisResponse(BaseModel):
    is_https: bool
    issuer: Optional[str] = None
    expiration_date: Optional[datetime] = None
    cipher_suite: Optional[str] = None
    is_valid: bool

    class Config:
        from_attributes = True

class DomainIntelligenceResponse(BaseModel):
    registrar: Optional[str] = None
    domain_age_days: Optional[int] = None
    expiration_date: Optional[datetime] = None
    country: Optional[str] = None
    raw_whois: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

# --- Prediction & Scan Schemas ---
class PredictionResponse(BaseModel):
    classification: str
    confidence: float
    features: Dict[str, Any]
    feature_importances: Dict[str, float]
    explanation: str

    class Config:
        from_attributes = True

class ScanCreate(BaseModel):
    url: str

class ScanResponse(BaseModel):
    id: UUID
    url: str
    screenshot_url: Optional[str] = None
    risk_score: float
    status: str
    is_favorite: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ScanDetailResponse(ScanResponse):
    prediction: Optional[PredictionResponse] = None
    domain_intelligence: Optional[DomainIntelligenceResponse] = None
    ssl_analysis: Optional[SSLAnalysisResponse] = None

    class Config:
        from_attributes = True

# --- Analytics Schemas ---
class TrendDataPoint(BaseModel):
    date: str
    legitimate: int
    suspicious: int
    phishing: int

class AnalyticsSummary(BaseModel):
    total_scans: int
    phishing_count: int
    suspicious_count: int
    legitimate_count: int
    false_positives: int
    accuracy_rate: float
    trends: List[TrendDataPoint]

# --- Admin & System Schemas ---
class AuditLogResponse(BaseModel):
    id: UUID
    user_id: Optional[UUID] = None
    action: str
    ip_address: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class SystemHealthResponse(BaseModel):
    status: str
    db_connected: bool
    redis_connected: bool
    celery_active: bool
    cpu_percent: float
    memory_percent: float

class TrainModelResponse(BaseModel):
    status: str
    accuracy: float
    features_used: List[str]

# --- Chatbot Schemas ---
class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
