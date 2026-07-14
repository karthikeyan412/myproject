import csv
from io import StringIO
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.models import Scan, User, Prediction
from app.schemas import ScanCreate, ScanResponse, ScanDetailResponse, ChatRequest, ChatResponse
from app.auth import get_current_user
from app.tasks import run_phishing_scan
from app.services.pdf_service import PDFService
from app.services.chatbot_service import ChatbotService

router = APIRouter(prefix="/api/scans", tags=["URL Scans & History"])

@router.post("", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
def create_scan(scan_in: ScanCreate, current_user: Optional[User] = Depends(get_current_user), db: Session = Depends(get_db)):
    # Standardize URL format
    url = scan_in.url.strip()
    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    new_scan = Scan(
        url=url,
        user_id=current_user.id if current_user else None,
        status="PENDING"
    )
    db.add(new_scan)
    db.commit()
    db.refresh(new_scan)

    # Trigger async scanning pipeline
    run_phishing_scan.delay(str(new_scan.id))

    return new_scan

@router.get("", response_model=List[ScanResponse])
def get_scans_history(
    search: Optional[str] = None,
    classification: Optional[str] = None,
    favorites_only: bool = False,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Scan).filter(Scan.user_id == current_user.id)

    if search:
        query = query.filter(Scan.url.ilike(f"%{search}%"))

    if classification:
        query = query.join(Prediction).filter(Prediction.classification == classification.upper())

    if favorites_only:
        query = query.filter(Scan.is_favorite == True)

    # Sort by recent scans first
    query = query.order_by(Scan.created_at.desc())

    # Pagination
    offset = (page - 1) * limit
    return query.offset(offset).limit(limit).all()

@router.get("/export/csv")
def export_scans_csv(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    scans = db.query(Scan).filter(Scan.user_id == current_user.id).order_by(Scan.created_at.desc()).all()
    
    output = StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow(["ID", "URL", "Risk Score (0-100)", "Classification", "Status", "Date Scanned"])
    
    for scan in scans:
        classification = scan.prediction.classification if scan.prediction else "PENDING"
        score = int(scan.risk_score * 100) if scan.prediction else 0
        writer.writerow([
            str(scan.id),
            scan.url,
            score,
            classification,
            scan.status,
            scan.created_at.strftime("%Y-%m-%d %H:%M:%S")
        ])
    
    output.seek(0)
    response = StreamingResponse(output, media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=phishshield_scan_history.csv"
    return response

@router.get("/{scan_id}", response_model=ScanDetailResponse)
def get_scan_details(scan_id: UUID, current_user: Optional[User] = Depends(get_current_user), db: Session = Depends(get_db)):
    # Scan lookup (allow view if public/anonymous or belongs to user)
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found"
        )
    
    if scan.user_id and (not current_user or scan.user_id != current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access to scan record is restricted"
        )

    return scan

@router.delete("/{scan_id}", status_code=status.HTTP_200_OK)
def delete_scan(scan_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    scan = db.query(Scan).filter(Scan.id == scan_id, Scan.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found or unauthorized to delete"
        )
    
    db.delete(scan)
    db.commit()
    return {"detail": "Scan record deleted successfully"}

@router.post("/{scan_id}/favorite", response_model=ScanResponse)
def toggle_scan_favorite(scan_id: UUID, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    scan = db.query(Scan).filter(Scan.id == scan_id, Scan.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found or unauthorized to favorite"
        )
    
    scan.is_favorite = not scan.is_favorite
    db.commit()
    db.refresh(scan)
    return scan

@router.get("/{scan_id}/export/pdf")
def export_scan_pdf(scan_id: UUID, db: Session = Depends(get_db)):
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan record not found"
        )

    pdf_bytes = PDFService.generate_scan_pdf(scan)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=phishshield_report_{scan_id}.pdf"}
    )

@router.post("/chatbot", response_model=ChatResponse)
def run_chatbot_query(req: ChatRequest):
    reply = ChatbotService.generate_reply(req.message, req.context)
    return ChatResponse(reply=reply)
