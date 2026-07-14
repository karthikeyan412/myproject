class ChatbotService:
    @staticmethod
    def generate_reply(message: str, context: str = None) -> str:
        """
        Generates security expert replies for the interactive chatbot.
        Enables user queries about suspicious URLs and security advice.
        """
        msg_lower = message.lower()
        
        # 1. Handling contextual responses if user is asking about the current scanned link
        if context and any(kw in msg_lower for kw in ["this link", "that url", "current scan", "is it safe"]):
            return (
                f"Based on the active analysis details for the URL '{context}', we've calculated its safety metrics. "
                "You can inspect the Registrar registration date and the SSL chain verification in the tabs below. "
                "If it was flagged as Suspicious or Phishing, we strongly advise against entering corporate credentials."
            )

        # 2. Key security topics mapping
        if "clicked" in msg_lower or "clicked a link" in msg_lower or "entered my password" in msg_lower:
            return (
                "⚠️ **IMMEDIATE ACTIONS REQUIRED:**\n\n"
                "1. **Change Credentials:** Change the password for the affected account immediately, and ensure you use a strong, unique value.\n"
                "2. **Enable Multi-Factor Authentication (MFA):** Set up MFA immediately if not already enabled.\n"
                "3. **Contact IT/Security Department:** Report the event to your security department or system administrator.\n"
                "4. **Scan Device:** Run an active anti-malware scan on your system to check for session hijacks or background downloads."
            )
        
        if "ssl" in msg_lower or "https" in msg_lower:
            return (
                "🔒 **SSL Certificates & Threat Detection:**\n\n"
                "Secure Socket Layer (SSL) verifies that traffic between your browser and the web host is encrypted. "
                "However, **phishing sites routinely use free certificates (like Let's Encrypt) to look legitimate.** "
                "Therefore, an HTTPS lock icon only guarantees *encrypted transmission*, not *trustworthiness*. "
                "PhishShield AI checks the certificate authority issuer, matching ciphers, and expiration timelines to detect spoofed certificates."
            )

        if "age" in msg_lower or "whois" in msg_lower or "registrar" in msg_lower:
            return (
                "📅 **Domain Age and WHOIS:**\n\n"
                "Phishing domains are frequently registered for brief periods, utilized in email campaigns, and abandoned quickly. "
                "Our domain intelligence pipeline checks the WHOIS registry. Domains younger than 6 months (180 days) "
                "are statistically much more likely to host phishing campaigns. Legit brands usually possess domains registered for several years."
            )

        if "mfa" in msg_lower or "2fa" in msg_lower:
            return (
                "🔑 **Multi-Factor Authentication (MFA):**\n\n"
                "MFA is your strongest safety net. Even if a phishing website steals your password, "
                "the attacker cannot gain access without your secondary verification token (like an authenticator code, push notification, or hardware key). "
                "Always enforce MFA across all accounts!"
            )

        if "how to tell" in msg_lower or "identify" in msg_lower or "clues" in msg_lower:
            return (
                "🕵️‍♂️ **Key Phishing Indicators:**\n\n"
                "1. **Lookalike Domains:** Domain names mimicking trusted brands (e.g., `micros0ft.com` or `secure-paypal.com`).\n"
                "2. **Missing/Invalid SSL:** Sites serving insecure traffic or self-signed errors.\n"
                "3. **Urgency & Scare Tactics:** Messages demanding immediate login to avoid suspension.\n"
                "4. **Generic Salutations:** Emails starting with 'Dear Customer' instead of your name."
            )

        # Standard Fallback reply
        return (
            "Hello! I am your PhishShield AI assistant. "
            "I can help explain security features, advise you on how to handle suspected security incidents, "
            "or review your active URL scans. Ask me things like:\n\n"
            "- *'What should I do if I clicked a phishing link?'*\n"
            "- *'How does domain age affect safety scores?'*\n"
            "- *'Why is an SSL certificate not enough to trust a site?'*\n"
            "- *'What are some typical lookalike URL indicators?'*"
        )
