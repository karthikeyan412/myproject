from celery import Celery
from uuid import UUID
from datetime import datetime
import logging

from app.config import settings
from app.database import SessionLocal
from app.models import Scan, Prediction, SSLAnalysis, DomainIntelligence, User, AuditLog
from app.ml.feature_extractor import FeatureExtractor
from app.ml.classifier import classifier
from app.services.whois_service import WhoisService
from app.services.ssl_service import SSLService
from app.services.screenshot_service import ScreenshotService
from app.services.email_service import EmailService

logger = logging.getLogger(__name__)

# Initialize Celery
celery_app = Celery(
    "phishshield_tasks",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

@celery_app.task(name="app.tasks.run_phishing_scan")
def run_phishing_scan(scan_id_str: str):
    """
    Performs full asynchronous domain safety profiling and classification.
    Runs WHOIS lookup, SSL validation, Feature engineering, RF prediction, and screenshot generation.
    """
    scan_id = UUID(scan_id_str)
    db = SessionLocal()
    try:
        scan = db.query(Scan).filter(Scan.id == scan_id).first()
        if not scan:
            logger.error(f"Scan with ID {scan_id_str} not found in database.")
            return False

        # Set status to PROCESSING
        scan.status = "PROCESSING"
        db.commit()

        url = scan.url

        # 1. Run SSL Handshake Verification
        ssl_data = SSLService.check_ssl(url)
        
        # 2. Run WHOIS Registrar profiling
        whois_data = WhoisService.get_domain_intelligence(url)

        # 3. Assemble ML Features Vector
        features = FeatureExtractor.extract_features(
            url=url,
            domain_age_days=whois_data["domain_age_days"],
            is_https=ssl_data["is_https"],
            ssl_valid=ssl_data["is_valid"]
        )

        # 4. Trigger Random Forest Classifier Prediction
        classification, risk_score, feature_importances = classifier.predict(features)
        
        # 5. Generate Natural Language reasoning explanation
        explanation = classifier.generate_explanation(features, classification, risk_score)

        # 6. Generate Mock Visual representation (SVG base64 string)
        screenshot_b64 = ScreenshotService.generate_screenshot(url, risk_score, classification)

        # 7. Write results back to Postgres database
        # Create SSL record
        db_ssl = SSLAnalysis(
            scan_id=scan.id,
            is_https=ssl_data["is_https"],
            issuer=ssl_data["issuer"],
            expiration_date=ssl_data["expiration_date"],
            cipher_suite=ssl_data["cipher_suite"],
            is_valid=ssl_data["is_valid"]
        )
        db.add(db_ssl)

        # Create Domain intelligence record
        db_whois = DomainIntelligence(
            scan_id=scan.id,
            registrar=whois_data["registrar"],
            domain_age_days=whois_data["domain_age_days"],
            expiration_date=whois_data["expiration_date"],
            country=whois_data["country"],
            raw_whois=whois_data["raw_whois"]
        )
        db.add(db_whois)

        # Create Prediction & Explainability metrics
        db_pred = Prediction(
            scan_id=scan.id,
            classification=classification,
            confidence=risk_score if classification == "PHISHING" else (1.0 - risk_score),
            features=features,
            feature_importances=feature_importances,
            explanation=explanation
        )
        db.add(db_pred)

        # Finalize main scan record updates
        scan.risk_score = risk_score
        scan.screenshot_url = screenshot_b64
        scan.status = "COMPLETED"
        db.commit()

        # 8. Alert Dispatcher (e.g. Email Alert for High Risk detections)
        if classification == "PHISHING" and scan.user_id:
            user = db.query(User).filter(User.id == scan.user_id).first()
            if user:
                EmailService.send_phishing_alert(user.email, url, risk_score)
                # Audit log high risk notification
                log = AuditLog(
                    user_id=user.id,
                    action="HIGH_RISK_ALERT_SENT",
                    details=f"Phishing alert dispatched for URL: {url} (Score: {int(risk_score * 100)})"
                )
                db.add(log)
                db.commit()

        logger.info(f"Scan {scan_id_str} completed successfully. Result: {classification}")
        return True

    except Exception as e:
        db.rollback()
        logger.error(f"Scan task execution failed for scan ID {scan_id_str}: {str(e)}")
        try:
            # Attempt to set scan status to FAILED in case of crash
            scan = db.query(Scan).filter(Scan.id == scan_id).first()
            if scan:
                scan.status = "FAILED"
                db.commit()
        except Exception:
            pass
        return False
    finally:
        db.close()
