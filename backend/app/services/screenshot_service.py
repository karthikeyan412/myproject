import base64
from urllib.parse import urlparse

class ScreenshotService:
    @classmethod
    def generate_screenshot(cls, url: str, risk_score: float, classification: str) -> str:
        """
        Generates a base64 SVG representation of the site mockup.
        This provides a secure, lightning-fast visual preview of the domain.
        """
        parsed = urlparse(url)
        domain = parsed.netloc or parsed.path
        scheme = parsed.scheme or "https"
        
        # Color coding matching risk severity
        if classification == "PHISHING":
            theme_color = "#ef4444"  # Red
            bg_gradient = "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)"
            badge_text = "DANGER: Phishing Detected"
            status_desc = "Suspicious domain layout containing unauthorized brand spoofing features."
        elif classification == "SUSPICIOUS":
            theme_color = "#f59e0b"  # Orange/Yellow
            bg_gradient = "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)"
            badge_text = "WARNING: Suspicious Site"
            status_desc = "Deceptive domain patterns or missing cryptographic safety benchmarks."
        else:
            theme_color = "#10b981"  # Green
            bg_gradient = "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)"
            badge_text = "SAFE: Legitimate Website"
            status_desc = "Verified registration authority, secure SSL chain, and standard URL components."

        # Dynamic SVG representation
        svg_content = f"""<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
            <defs>
                <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#f8fafc" />
                    <stop offset="100%" stop-color="#e2e8f0" />
                </linearGradient>
                <linearGradient id="siteBg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" />
                    <stop offset="100%" stop-color="#f1f5f9" />
                </linearGradient>
            </defs>
            
            <!-- Browser Outer Window -->
            <rect width="800" height="500" rx="12" fill="url(#bg)" stroke="#cbd5e1" stroke-width="2"/>
            
            <!-- Browser Header Bar -->
            <path d="M 12,0 H 788 A 12,12 0 0 1 800,12 V 45 H 0 V 12 A 12,12 0 0 1 12,0 Z" fill="#e2e8f0"/>
            
            <!-- Window Control Buttons (Red, Yellow, Green) -->
            <circle cx="25" cy="22" r="6" fill="#ef4444"/>
            <circle cx="45" cy="22" r="6" fill="#f59e0b"/>
            <circle cx="65" cy="22" r="6" fill="#10b981"/>
            
            <!-- URL Address Bar -->
            <rect x="100" y="10" width="600" height="25" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
            <text x="115" y="27" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">{scheme}://{domain}</text>
            
            <!-- SSL Lock Icon -->
            <path d="M 108,22 H 112 V 26 H 108 Z M 109,22 V 20 A 1.5,1.5 0 0 1 111,20 V 22" fill="{theme_color}" stroke="{theme_color}" stroke-width="1" stroke-linecap="round"/>
            
            <!-- Simulated Website Content Area -->
            <rect x="20" y="65" width="760" height="415" rx="8" fill="url(#siteBg)" stroke="#e2e8f0" stroke-width="1"/>
            
            <!-- Mock Banner Section -->
            <rect x="40" y="85" width="720" height="120" rx="6" fill="{theme_color}" fill-opacity="0.1"/>
            <rect x="40" y="85" width="10" height="120" fill="{theme_color}" rx="2"/>
            
            <text x="70" y="125" font-family="system-ui, sans-serif" font-size="20" font-weight="bold" fill="#0f172a">{badge_text}</text>
            <text x="70" y="155" font-family="system-ui, sans-serif" font-size="14" fill="#334155">{status_desc}</text>
            <text x="70" y="180" font-family="system-ui, sans-serif" font-size="12" font-weight="500" fill="{theme_color}">PhishShield Risk Rating: {int(risk_score * 100)}/100</text>
            
            <!-- Grid Layout of Fake Components -->
            <rect x="40" y="225" width="220" height="220" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
            <circle cx="150" cy="300" r="40" fill="{theme_color}" fill-opacity="0.2"/>
            <text x="150" y="305" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" text-anchor="middle" fill="{theme_color}">{int(risk_score * 100)}%</text>
            <text x="150" y="370" font-family="system-ui, sans-serif" font-size="14" font-weight="500" text-anchor="middle" fill="#475569">Calculated Threat</text>
            
            <rect x="280" y="225" width="480" height="100" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
            <rect x="300" y="245" width="300" height="12" rx="3" fill="#cbd5e1"/>
            <rect x="300" y="270" width="400" height="8" rx="3" fill="#cbd5e1" fill-opacity="0.5"/>
            <rect x="300" y="290" width="360" height="8" rx="3" fill="#cbd5e1" fill-opacity="0.5"/>
            
            <rect x="280" y="345" width="480" height="100" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
            <rect x="300" y="365" width="180" height="12" rx="3" fill="#cbd5e1"/>
            <rect x="300" y="390" width="320" height="8" rx="3" fill="#cbd5e1" fill-opacity="0.5"/>
            <rect x="300" y="410" width="200" height="8" rx="3" fill="#cbd5e1" fill-opacity="0.5"/>
        </svg>"""
        
        encoded_svg = base64.b64encode(svg_content.encode("utf-8")).decode("utf-8")
        return f"data:image/svg+xml;base64,{encoded_svg}"
