import os
import pickle
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from app.ml.feature_extractor import FeatureExtractor

MODEL_PATH = os.path.join(os.path.dirname(__file__), "phishing_rf_model.pkl")

FEATURES_LIST = [
    "url_length",
    "has_ip",
    "has_at",
    "dash_count",
    "underscore_count",
    "query_params_count",
    "subdomain_count",
    "redirection_count",
    "url_entropy",
    "has_keyword",
    "is_https",
    "ssl_valid",
    "domain_age_days",
    "age_less_than_6_months"
]

class PhishingClassifier:
    def __init__(self):
        self.model = None
        self.load_model()

    def load_model(self):
        """Load model from file or train a new one if not found."""
        if os.path.exists(MODEL_PATH):
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                return
            except Exception:
                pass
        
        # Self-train if file missing or corrupted
        self.train_and_save()

    def train_and_save(self) -> float:
        """Generates synthetic dataset and trains a Random Forest model."""
        np.random.seed(42)
        n_samples = 1500
        half = n_samples // 2

        # Generate legitimate URL samples
        legit_data = []
        for _ in range(half):
            url_length = int(np.random.normal(30, 8))
            has_ip = 0
            has_at = 0
            dash_count = int(np.random.poisson(0.5))
            underscore_count = int(np.random.poisson(0.2))
            query_params_count = int(np.random.poisson(0.1))
            subdomain_count = int(np.random.poisson(0.4))
            redirection_count = 0
            url_entropy = float(np.clip(np.random.normal(3.8, 0.4), 2.0, 6.0))
            has_keyword = 1 if np.random.rand() < 0.05 else 0
            is_https = 1 if np.random.rand() < 0.95 else 0
            ssl_valid = 1 if (is_https == 1 and np.random.rand() < 0.95) else 0
            domain_age_days = int(np.random.exponential(1500) + 180)
            age_less_than_6_months = 1 if domain_age_days < 180 else 0

            legit_data.append([
                url_length, has_ip, has_at, dash_count, underscore_count,
                query_params_count, subdomain_count, redirection_count,
                url_entropy, has_keyword, is_https, ssl_valid,
                domain_age_days, age_less_than_6_months, 0  # Label 0: Legitimate
            ])

        # Generate phishing URL samples
        phish_data = []
        for _ in range(half):
            url_length = int(np.random.normal(90, 25))
            has_ip = 1 if np.random.rand() < 0.15 else 0
            has_at = 1 if np.random.rand() < 0.08 else 0
            dash_count = int(np.random.poisson(3.5))
            underscore_count = int(np.random.poisson(1.2))
            query_params_count = int(np.random.poisson(1.8))
            subdomain_count = int(np.random.poisson(2.5))
            redirection_count = int(np.random.poisson(0.4))
            url_entropy = float(np.clip(np.random.normal(5.1, 0.6), 3.0, 7.5))
            has_keyword = 1 if np.random.rand() < 0.75 else 0
            is_https = 1 if np.random.rand() < 0.25 else 0
            ssl_valid = 1 if (is_https == 1 and np.random.rand() < 0.15) else 0
            domain_age_days = int(np.random.uniform(5, 220))
            age_less_than_6_months = 1 if domain_age_days < 180 else 0

            phish_data.append([
                url_length, has_ip, has_at, dash_count, underscore_count,
                query_params_count, subdomain_count, redirection_count,
                url_entropy, has_keyword, is_https, ssl_valid,
                domain_age_days, age_less_than_6_months, 1  # Label 1: Phishing
            ])

        columns = FEATURES_LIST + ["label"]
        df = pd.DataFrame(legit_data + phish_data, columns=columns)

        X = df[FEATURES_LIST]
        y = df["label"]

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        model = RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42)
        model.fit(X_train, y_train)

        y_pred = model.predict(X_test)
        accuracy = float(accuracy_score(y_test, y_pred))

        # Save model file
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(model, f)

        self.model = model
        return accuracy

    def predict(self, features: dict) -> tuple:
        """
        Runs prediction for the features dictionary.
        Returns:
            classification: 'LEGITIMATE', 'SUSPICIOUS', or 'PHISHING'
            probability: confidence score between 0.0 and 1.0
            feature_importances: dict mapping features to their contribution weight
        """
        if not self.model:
            self.load_model()

        # Prepare vector
        x_vector = [features[feat] for feat in FEATURES_LIST]
        
        # Predict probability
        proba = self.model.predict_proba([x_vector])[0]  # [p_legit, p_phish]
        p_phish = float(proba[1])

        # Classification decision based on risk thresholds
        if p_phish < 0.35:
            classification = "LEGITIMATE"
            confidence = float(proba[0])
        elif p_phish < 0.70:
            classification = "SUSPICIOUS"
            confidence = p_phish if p_phish > 0.5 else float(proba[0])
        else:
            classification = "PHISHING"
            confidence = p_phish

        # Compute dynamic explanations (combining model importances with local inputs)
        importances = self.model.feature_importances_
        importance_dict = {FEATURES_LIST[i]: float(importances[i]) for i in range(len(FEATURES_LIST))}

        return classification, p_phish, importance_dict

    def generate_explanation(self, features: dict, classification: str, score: float) -> str:
        """Generates natural language reasoning explanation."""
        factors = []
        if features.get("has_ip") == 1:
            factors.append("the domain uses a raw IP address instead of a standard host name")
        if features.get("has_keyword") == 1:
            factors.append("contains sensitive keywords commonly found in brand spoofing attacks")
        if features.get("age_less_than_6_months") == 1:
            factors.append(f"the domain registration is highly suspicious and recent ({features.get('domain_age_days')} days old)")
        if features.get("subdomain_count", 0) >= 3:
            factors.append(f"it contains an unusually high number of subdomains ({features.get('subdomain_count')})")
        if features.get("dash_count", 0) >= 3:
            factors.append(f"it contains multiple hyphenations ({features.get('dash_count')} dashes) typical of obfuscated lookalike domains")
        if features.get("is_https") == 0:
            factors.append("it fails to enforce secure HTTPS transfer protocols")
        elif features.get("ssl_valid") == 0:
            factors.append("it enforces HTTPS but contains an invalid or expired SSL certificate")

        if not factors:
            if score > 0.5:
                factors.append("high structural entropy and complex parameters")
            else:
                return "The website exhibit normal structural features, valid SSL, mature registration, and standard subdomain distributions, posing minimal risk."

        factor_str = ", ".join(factors)
        if classification == "PHISHING":
            return f"PhishShield AI classified this site as high-risk PHISHING (Risk Score: {int(score * 100)}/100) primarily because {factor_str}. Immediate avoidance is highly recommended."
        elif classification == "SUSPICIOUS":
            return f"This URL is classified as SUSPICIOUS (Risk Score: {int(score * 100)}/100). Contributing risk factors include {factor_str}. Exercise caution prior to entering credentials."
        else:
            return "This URL was assessed as LEGITIMATE. No significant threat vectors were identified during deep structural, SSL, or registrar checks."

# Instantiate global classifier
classifier = PhishingClassifier()
