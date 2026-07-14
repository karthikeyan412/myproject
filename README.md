# PhishShield AI 🛡️
### Explainable AI Powered Phishing Website Detection System

PhishShield AI is an enterprise-grade cybersecurity threat intelligence platform that analyzes domain URLs in real-time, extracts 14 structural, statistical, and cryptographic features, and feeds them into a trained **Random Forest Classifier** to compute phishing risk scores (0-100). The engine couples ML probabilities with **Explainable AI (XAI)** reasoning to provide natural language justifications of its decisions.

---

## Features Matrix
- **Explainable Threat Scoring**: High-fidelity classification (`LEGITIMATE`, `SUSPICIOUS`, `PHISHING`) backed by feature-significance charts and natural language explanations.
- **SSL Certificate Verification**: Inspects active certificates, checking validity, expiry dates, issuers, and cipher suits.
- **Domain Registrar Profiling (WHOIS)**: Calculates domain registration age (statistically flagging fresh lookalike sites registered under 6 months).
- **Mock Visual Previews**: Auto-generates lightweight visual mockup screenshots (SVG base64 vectors) corresponding to threats.
- **Interactive Security Advisor (Chatbot)**: Live chat widget offering actions checklist (e.g. what to do if credential fields are leaked).
- **Data Export & Reports**: Allows clients to toggle favorites, export registries to CSV, or compile details into PDF Security Reports.
- **Dark/Light Themes**: Dynamic dark-mode selector using Tailwind class triggers.

---

## System Architecture Diagram

```mermaid
graph TD
    User([Security User / Guest]) -->|HTTPS| Frontend[React 19 SPA served via Nginx]
    Frontend -->|API requests /api| Backend[FastAPI prediction gateway]
    Backend -->|Enqueue scans| Redis[(Redis Queue)]
    Celery[Celery Task Worker] -->|Fetch task| Redis
    Celery -->|1. SSL handshakes| Internet[Internet Target Domain]
    Celery -->|2. WHOIS lookups| Internet
    Celery -->|3. Feature Extractor| RF[Random Forest ML Model]
    Celery -->|4. Renders SVG mockup| Screenshot[Screenshot Service]
    Celery -->|Write Scan detail| Postgres[(PostgreSQL db)]
    Backend -->|Read Scan detail| Postgres
    Backend -->|Audit logs / profiles| Postgres
```

---

## Database ER Diagram

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        string hashed_password
        string full_name
        boolean is_active
        boolean is_verified
        boolean is_admin
        timestamp created_at
    }
    
    SCANS {
        uuid id PK
        uuid user_id FK
        string url
        string screenshot_url
        float risk_score
        string status
        timestamp created_at
    }
    
    PREDICTIONS {
        uuid id PK
        uuid scan_id FK
        string classification
        float confidence
        jsonb features
        jsonb feature_importances
        string explanation
    }

    DOMAIN_INTELLIGENCE {
        uuid id PK
        uuid scan_id FK
        string registrar
        integer domain_age_days
        timestamp expiration_date
        string country
    }

    SSL_ANALYSIS {
        uuid id PK
        uuid scan_id FK
        boolean is_https
        string issuer
        timestamp expiration_date
        string cipher_suite
        boolean is_valid
    }

    USERS ||--o{ SCANS : initiates
    SCANS ||--|| PREDICTIONS : contains
    SCANS ||--|| DOMAIN_INTELLIGENCE : profiles
    SCANS ||--|| SSL_ANALYSIS : verifies
```

---

## Getting Started

### Prerequisites
Ensure you have the following installed on your host system:
- [Docker Engine & Docker Compose](https://docs.docker.com/engine/install/)
- [Node.js v18+](https://nodejs.org/en) (Optional, for standalone frontend dev testing)
- [Python 3.11+](https://www.python.org/downloads/) (Optional, for standalone backend dev testing)

---

## Deployment & Execution

### 1. Configure the Environment
A root `.env` template file has been generated. Ensure variables are loaded before docker builds:
```bash
# Verify .env configurations exist in the root folder
cat .env
```

### 2. Standup Containers (Docker Compose)
Run the following terminal command from the project root directory. This downloads alpine dependencies, compiles the React SPA bundle, seeds a default admin account, and exposes endpoints:
```bash
docker-compose up --build -d
```

### 3. Access Portals
- **Security Dashboard (Frontend)**: [http://localhost/](http://localhost/)
- **FastAPI OpenAPI Swagger (Backend Docs)**: [http://localhost/api/docs](http://localhost/api/docs)
- **Database Engine**: `localhost:5432` (user/pass: `postgres`/`postgres`)
- **Redis Cache Manager**: `localhost:6379`

### Default Credentials (Admin Account)
- **Username**: `admin@phishshield.ai`
- **Password**: `AdminPass123!`

---

## Automated Testing Suite

### Backend Unit Tests
To run unit tests inside the backend sandbox container (covering user registrations, OAuth logins, and dependency configurations):
```bash
docker-compose run --rm backend pytest
```
