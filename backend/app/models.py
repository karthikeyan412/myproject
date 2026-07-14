import uuid
from sqlalchemy import Column, String, Boolean, DateTime, Float, ForeignKey, JSON, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    scans = relationship("Scan", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")


class Scan(Base):
    __tablename__ = "scans"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    url = Column(String, nullable=False)
    screenshot_url = Column(String, nullable=True)
    risk_score = Column(Float, default=0.0)
    status = Column(String, default="PENDING")  # PENDING, COMPLETED, FAILED
    is_favorite = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="scans")
    prediction = relationship("Prediction", back_populates="scan", uselist=False, cascade="all, delete-orphan")
    domain_intelligence = relationship("DomainIntelligence", back_populates="scan", uselist=False, cascade="all, delete-orphan")
    ssl_analysis = relationship("SSLAnalysis", back_populates="scan", uselist=False, cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    classification = Column(String, nullable=False)  # LEGITIMATE, SUSPICIOUS, PHISHING
    confidence = Column(Float, nullable=False)
    features = Column(JSON, nullable=False)  # dict of extracted features
    feature_importances = Column(JSON, nullable=False)  # dict of feature importances
    explanation = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    scan = relationship("Scan", back_populates="prediction")


class DomainIntelligence(Base):
    __tablename__ = "domain_intelligence"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    registrar = Column(String, nullable=True)
    domain_age_days = Column(Integer, nullable=True)
    expiration_date = Column(DateTime, nullable=True)
    country = Column(String, nullable=True)
    raw_whois = Column(JSON, nullable=True)

    scan = relationship("Scan", back_populates="domain_intelligence")


class SSLAnalysis(Base):
    __tablename__ = "ssl_analysis"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    is_https = Column(Boolean, default=False)
    issuer = Column(String, nullable=True)
    expiration_date = Column(DateTime, nullable=True)
    cipher_suite = Column(String, nullable=True)
    is_valid = Column(Boolean, default=False)

    scan = relationship("Scan", back_populates="ssl_analysis")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String, nullable=False)
    ip_address = Column(String, nullable=True)
    details = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")
