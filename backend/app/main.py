from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.config import settings
from app.database import Base, engine, SessionLocal
from app.models import User
from app.auth import get_password_hash
from app.routers import auth, scans, analytics, admin

# Automatically build database structures if they don't exist
Base.metadata.create_all(bind=engine)

# Seed an administrator user profile if empty
db = SessionLocal()
try:
    admin_exists = db.query(User).filter(User.is_admin == True).first()
    if not admin_exists:
        admin_user = User(
            email="admin@phishshield.ai",
            hashed_password=get_password_hash("AdminPass123!"),
            full_name="Chief SecOps Officer",
            is_active=True,
            is_verified=True,
            is_admin=True
        )
        db.add(admin_user)
        db.commit()
except Exception:
    db.rollback()
finally:
    db.close()

# Initialize FastAPI with metadata
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Explainable AI (XAI) Security Intelligence platform against malicious URLs.",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json"
)

# CORS Policy configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Managed via Docker Nginx boundaries, allow wildcard for flexible routing
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount APIRouters
app.include_router(auth.router)
app.include_router(scans.router)
app.include_router(analytics.router)
app.include_router(admin.router)

@app.get("/")
def read_root():
    return {
        "status": "ONLINE",
        "service": "PhishShield AI Prediction Gateway",
        "docs": "/api/docs"
    }
