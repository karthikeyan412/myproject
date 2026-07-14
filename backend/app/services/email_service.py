import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import logging
from app.config import settings

logger = logging.getLogger(__name__)

class EmailService:
    @staticmethod
    def _send_email(to_email: str, subject: str, html_content: str) -> bool:
        """Helper to compile and send email via SMTP, with mock logging fallback."""
        try:
            # If mail server is set to mock, or smtp configuration is incomplete, log it instead of crashing.
            if settings.MAIL_SERVER == "mailhog" or not settings.MAIL_PASSWORD or settings.MAIL_PASSWORD == "mockpassword123":
                logger.info(f"[MOCK EMAIL] To: {to_email} | Subject: {subject}")
                logger.info(f"[MOCK EMAIL CONTENT]\n{html_content}\n")
                return True

            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{settings.MAIL_FROM_NAME} &lt;{settings.MAIL_FROM}&gt;"
            msg["To"] = to_email

            part = MIMEText(html_content, "html")
            msg.attach(part)

            with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
                if settings.MAIL_PORT == 587:
                    server.starttls()
                if settings.MAIL_USERNAME and settings.MAIL_PASSWORD:
                    server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
                server.sendmail(settings.MAIL_FROM, to_email, msg.as_string())
            return True
        except Exception as e:
            logger.error(f"Email delivery failed to {to_email}: {str(e)}")
            # Log standard fallback for dev simplicity
            logger.info(f"[FALLBACK EMAIL] To: {to_email} | Subject: {subject}")
            return False

    @classmethod
    def send_verification_email(cls, email: str, token: str) -> bool:
        subject = "Verify your PhishShield AI account"
        verification_link = f"http://localhost:5173/verify-email?token={token}"
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #cbd5e1; rx: 8px;">
                    <h2 style="color: #0f172a;">Verify Your Registration</h2>
                    <p>Thank you for signing up for PhishShield AI. Please click the button below to verify your email address and activate your dashboard.</p>
                    <div style="margin: 30px 0; text-align: center;">
                        <a href="{verification_link}" style="background-color: #0f172a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Verify Email Address</a>
                    </div>
                    <p style="font-size: 12px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
                </div>
            </body>
        </html>
        """
        return cls._send_email(email, subject, html_content)

    @classmethod
    def send_phishing_alert(cls, email: str, url: str, risk_score: float) -> bool:
        subject = "ALERT: High Risk Phishing Target Detected"
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 2px solid #ef4444; border-radius: 8px;">
                    <h2 style="color: #ef4444;">High Threat Alert</h2>
                    <p>Our Explainable AI scanning engine has flagged a high-risk URL analyzed under your account:</p>
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                        <tr style="background-color: #f8fafc;">
                            <td style="padding: 10px; border: 1px solid #cbd5e1; font-weight: bold;">Analyzed URL</td>
                            <td style="padding: 10px; border: 1px solid #cbd5e1; font-family: monospace; word-break: break-all;">{url}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px; border: 1px solid #cbd5e1; font-weight: bold;">Risk Score</td>
                            <td style="padding: 10px; border: 1px solid #cbd5e1; color: #ef4444; font-weight: bold;">{int(risk_score * 100)} / 100 (PHISHING)</td>
                        </tr>
                    </table>
                    <p>We recommend adding this domain to your network's outbound firewall boundaries immediately.</p>
                </div>
            </body>
        </html>
        """
        return cls._send_email(email, subject, html_content)

    @classmethod
    def send_password_reset(cls, email: str, token: str) -> bool:
        subject = "Reset your PhishShield AI Password"
        reset_link = f"http://localhost:5173/reset-password?token={token}"
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #cbd5e1; border-radius: 8px;">
                    <h2 style="color: #0f172a;">Password Reset Request</h2>
                    <p>You requested a password reset for your PhishShield AI account. Click the link below to set a new password.</p>
                    <div style="margin: 30px 0; text-align: center;">
                        <a href="{reset_link}" style="background-color: #0f172a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reset Password</a>
                    </div>
                    <p style="font-size: 12px; color: #64748b;">This link is valid for 24 hours. If you did not make this request, your password will remain secure.</p>
                </div>
            </body>
        </html>
        """
        return cls._send_email(email, subject, html_content)
