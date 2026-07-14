import re
import math
from urllib.parse import urlparse

class FeatureExtractor:
    PHISHING_KEYWORDS = {
        "login", "signin", "verify", "verification", "secure", "update", 
        "account", "banking", "paypal", "netflix", "microsoft", "google", 
        "apple", "amazon", "support", "billing", "recover", "password"
    }

    @staticmethod
    def calculate_entropy(text: str) -> float:
        if not text:
            return 0.0
        entropy = 0.0
        length = len(text)
        frequencies = {}
        for char in text:
            frequencies[char] = frequencies.get(char, 0) + 1
        for count in frequencies.values():
            p = count / length
            entropy -= p * math.log2(p)
        return float(round(entropy, 4))

    @classmethod
    def extract_features(cls, url: str, domain_age_days: int = -1, is_https: bool = False, ssl_valid: bool = False) -> dict:
        parsed_url = urlparse(url)
        # Fallback if scheme is missing
        if not parsed_url.scheme:
            parsed_url = urlparse("http://" + url)
            
        domain = parsed_url.netloc or parsed_url.path
        path = parsed_url.path
        
        # 1. URL Length
        url_length = len(url)
        
        # 2. IP Address Usage
        ip_pattern = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
        has_ip = 1 if re.match(ip_pattern, domain) else 0
        
        # 3. Special Symbol Usage (@, -, _, ?, =, &)
        has_at = 1 if "@" in url else 0
        dash_count = url.count("-")
        underscore_count = url.count("_")
        query_params_count = url.count("?") + url.count("=") + url.count("&")
        
        # 4. Subdomains Count
        parts = domain.split(".")
        subdomain_count = max(0, len(parts) - 2) # e.g. "www.google.com" has parts="www", "google", "com" -> subdomain_count=1
        
        # 5. Redirection count (presence of double slashes inside path)
        redirection_count = path.count("//")
        
        # 6. Entropy of URL
        url_entropy = cls.calculate_entropy(url)
        
        # 7. Keyword presence
        url_lower = url.lower()
        has_keyword = 1 if any(keyword in url_lower for keyword in cls.PHISHING_KEYWORDS) else 0
        
        # 8. HTTPS and SSL validation (from SSL Analysis module)
        https_val = 1 if is_https or parsed_url.scheme == "https" else 0
        ssl_valid_val = 1 if ssl_valid else 0
        
        # 9. Domain Age (standardized: if < 180 days, it's riskier)
        # Value of -1 indicates unknown
        age_score = 0
        if domain_age_days != -1:
            age_score = 1 if domain_age_days < 180 else 0
            
        features = {
            "url_length": url_length,
            "has_ip": has_ip,
            "has_at": has_at,
            "dash_count": dash_count,
            "underscore_count": underscore_count,
            "query_params_count": query_params_count,
            "subdomain_count": subdomain_count,
            "redirection_count": redirection_count,
            "url_entropy": url_entropy,
            "has_keyword": has_keyword,
            "is_https": https_val,
            "ssl_valid": ssl_valid_val,
            "domain_age_days": max(0, domain_age_days),
            "age_less_than_6_months": age_score
        }
        
        return features
