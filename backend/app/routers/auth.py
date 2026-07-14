from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import timedelta
import jwt

from app.database import get_db
from app.models import User, AuditLog
from app.schemas import (
    UserCreate, UserResponse, LoginRequest, Token, 
    RefreshTokenRequest, PasswordChangeRequest, ResetPasswordRequest, 
    ResetPasswordSubmit, UserUpdate
)
from app.auth import (
    get_password_hash, verify_password, create_access_token, 
    create_refresh_token, decode_token, get_current_user
)
from app.config import settings
from app.services.email_service import EmailService

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(user_in: UserCreate, db: Session = Depends(get_db)):
    # Check if email is already taken
    existing_user = db.query(User).filter(User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    hashed_pw = get_password_hash(user_in.password)
    # The first user will be an admin for convenience in testing
    is_first = db.query(User).count() == 0
    
    new_user = User(
        email=user_in.email,
        hashed_password=hashed_pw,
        full_name=user_in.full_name,
        is_active=True,
        is_verified=False,
        is_admin=is_first
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Dispatch email verification token
    verification_token = create_access_token(
        data={"sub": str(new_user.id), "type": "verification"},
        expires_delta=timedelta(days=1)
    )
    EmailService.send_verification_email(new_user.email, verification_token)

    # Add audit log
    log = AuditLog(
        user_id=new_user.id,
        action="USER_SIGNUP",
        details="User registered account successfully"
    )
    db.add(log)
    db.commit()

    return new_user

@router.post("/login", response_model=Token)
def login(login_in: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_in.email).first()
    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is suspended."
        )

    # Generate JWT tokens
    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token = create_refresh_token(data={"sub": str(user.id)})

    # Log user login
    log = AuditLog(
        user_id=user.id,
        action="USER_LOGIN",
        details="User logged in successfully"
    )
    db.add(log)
    db.commit()

    return Token(access_token=access_token, refresh_token=refresh_token)

@router.post("/refresh", response_model=Token)
def refresh_token(token_in: RefreshTokenRequest, db: Session = Depends(get_db)):
    try:
        payload = decode_token(token_in.refresh_token, settings.REFRESH_SECRET_KEY)
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload"
            )
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive"
            )

        new_access = create_access_token(data={"sub": str(user.id)})
        new_refresh = create_refresh_token(data={"sub": str(user.id)})
        return Token(access_token=new_access, refresh_token=new_refresh)
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token is expired or invalid"
        )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/me", response_model=UserResponse)
def update_profile(user_in: UserUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user_in.email and user_in.email != current_user.email:
        # Check if email is already taken
        taken = db.query(User).filter(User.email == user_in.email).first()
        if taken:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email address already registered"
            )
        current_user.email = user_in.email
        current_user.is_verified = False  # Mark unverified if email changes

    if user_in.full_name:
        current_user.full_name = user_in.full_name

    db.add(current_user)
    
    # Audit log update
    log = AuditLog(
        user_id=current_user.id,
        action="PROFILE_UPDATE",
        details="User updated profile information"
    )
    db.add(log)
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/change-password", status_code=status.HTTP_200_OK)
def change_password(req: PasswordChangeRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(req.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password verification"
        )
    
    current_user.hashed_password = get_password_hash(req.new_password)
    db.add(current_user)

    log = AuditLog(
        user_id=current_user.id,
        action="PASSWORD_CHANGE",
        details="User updated account password"
    )
    db.add(log)
    db.commit()
    return {"detail": "Password updated successfully"}

@router.post("/forgot-password", status_code=status.HTTP_200_OK)
def forgot_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if user:
        reset_token = create_access_token(
            data={"sub": str(user.id), "type": "reset"},
            expires_delta=timedelta(hours=2)
        )
        EmailService.send_password_reset(user.email, reset_token)
    # Always return 200 to prevent user enumeration attacks
    return {"detail": "If the account exists, a password reset link has been sent."}

@router.post("/reset-password", status_code=status.HTTP_200_OK)
def reset_password(req: ResetPasswordSubmit, db: Session = Depends(get_db)):
    try:
        payload = decode_token(req.token, settings.SECRET_KEY)
        if payload.get("type") != "reset":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification token type"
            )
        user_id = payload.get("sub")
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User account does not exist"
            )
        
        user.hashed_password = get_password_hash(req.new_password)
        db.add(user)
        
        log = AuditLog(
            user_id=user.id,
            action="PASSWORD_RESET_SUBMIT",
            details="User submitted password reset via token validation"
        )
        db.add(log)
        db.commit()
        return {"detail": "Password has been reset successfully"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset link is invalid or has expired."
        )

@router.get("/verify-email", status_code=status.HTTP_200_OK)
def verify_email(token: str, db: Session = Depends(get_db)):
    try:
        payload = decode_token(token, settings.SECRET_KEY)
        if payload.get("type") != "verification":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid token verification type"
            )
        user_id = payload.get("sub")
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Account does not exist"
            )
        
        user.is_verified = True
        db.add(user)

        log = AuditLog(
            user_id=user.id,
            action="EMAIL_VERIFICATION",
            details="User verified registration email address"
        )
        db.add(log)
        db.commit()
        return {"detail": "Account verified successfully!"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or has expired."
        )
