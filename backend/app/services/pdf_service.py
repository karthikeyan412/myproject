from io import BytesIO
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

class PDFService:
    @staticmethod
    def generate_scan_pdf(scan) -> bytes:
        """
        Generates a professional PDF report from the database Scan object.
        Returns bytes representing the PDF file content.
        """
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )

        styles = getSampleStyleSheet()
        
        # Define clean premium color palette (Slate / Navy Theme)
        primary_color = colors.HexColor("#0f172a")    # Slate 900
        secondary_color = colors.HexColor("#1e293b")  # Slate 800
        accent_color = colors.HexColor("#ef4444")     # Phishing Red
        text_dark = colors.HexColor("#334155")        # Slate 700
        light_bg = colors.HexColor("#f8fafc")         # Slate 50
        border_color = colors.HexColor("#cbd5e1")     # Slate 300

        # Dynamic color coding for threat rating
        classification = "UNKNOWN"
        risk_score = 0.0
        explanation = "No scan analysis records available."
        
        if scan.prediction:
            classification = scan.prediction.classification
            risk_score = scan.risk_score
            explanation = scan.prediction.explanation

        if classification == "LEGITIMATE":
            accent_color = colors.HexColor("#10b981")  # Green
        elif classification == "SUSPICIOUS":
            accent_color = colors.HexColor("#f59e0b")  # Orange

        # Custom Typography Styles
        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=24,
            textColor=primary_color,
            spaceAfter=6
        )
        
        subtitle_style = ParagraphStyle(
            "DocSubtitle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            textColor=colors.HexColor("#64748b"),
            spaceAfter=20
        )

        section_heading = ParagraphStyle(
            "SectionHeading",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=14,
            textColor=secondary_color,
            spaceBefore=12,
            spaceAfter=8
        )

        body_style = ParagraphStyle(
            "DocBody",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            textColor=text_dark,
            leading=14
        )

        bold_label = ParagraphStyle(
            "BoldLabel",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            textColor=primary_color
        )

        story = []

        # 1. Header Title & Subtitle
        story.append(Paragraph("PhishShield AI Security Report", title_style))
        story.append(Paragraph(f"Generated on {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')} | Threat Intelligence Network", subtitle_style))
        story.append(Spacer(1, 10))

        # 2. Executive Scan Summary Box (Banner)
        summary_data = [
            [
                Paragraph("<b>Scanned Target URL:</b>", bold_label),
                Paragraph(scan.url, body_style)
            ],
            [
                Paragraph("<b>Threat Classification:</b>", bold_label),
                Paragraph(f"<font color='{accent_color.hexval()}'><b>{classification}</b></font>", bold_label)
            ],
            [
                Paragraph("<b>Phishing Risk Score:</b>", bold_label),
                Paragraph(f"<b>{int(risk_score * 100)} / 100</b>", body_style)
            ]
        ]
        
        summary_table = Table(summary_data, colWidths=[150, 390])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), light_bg),
            ('BOX', (0, 0), (-1, -1), 1.5, accent_color),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, border_color),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('LEFTPADDING', (0, 0), (-1, -1), 12),
            ('RIGHTPADDING', (0, 0), (-1, -1), 12),
        ]))
        
        story.append(summary_table)
        story.append(Spacer(1, 20))

        # 3. AI Explanation & Reasoning
        story.append(Paragraph("Explainable AI (XAI) Analysis Summary", section_heading))
        story.append(Paragraph(explanation, body_style))
        story.append(Spacer(1, 15))

        # 4. Domain Intelligence Details (WHOIS)
        story.append(Paragraph("Domain Registrar & Registry Intelligence", section_heading))
        domain_age = "N/A"
        registrar_name = "N/A"
        expiration_str = "N/A"
        country_code = "N/A"

        if scan.domain_intelligence:
            di = scan.domain_intelligence
            registrar_name = di.registrar or "N/A"
            domain_age = f"{di.domain_age_days} Days" if di.domain_age_days and di.domain_age_days != -1 else "Unknown"
            expiration_str = di.expiration_date.strftime("%Y-%m-%d") if di.expiration_date else "N/A"
            country_code = di.country or "N/A"

        whois_data = [
            [Paragraph("Domain Age", bold_label), Paragraph("Registrar", bold_label), Paragraph("Country", bold_label), Paragraph("Expiration Date", bold_label)],
            [Paragraph(domain_age, body_style), Paragraph(registrar_name, body_style), Paragraph(country_code, body_style), Paragraph(expiration_str, body_style)]
        ]
        whois_table = Table(whois_data, colWidths=[135, 135, 135, 135])
        whois_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), secondary_color),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, light_bg]),
            ('BOX', (0, 0), (-1, -1), 1, border_color),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, border_color),
        ]))
        
        # Adjusting textcolor inside whois table header requires modifying paragraph styles or using plain strings
        # Since bold_label is primary_color (dark slate), let's override with a white text style for headers
        header_style = ParagraphStyle("HeaderS", parent=bold_label, textColor=colors.white)
        whois_data[0] = [
            Paragraph("Domain Age", header_style), 
            Paragraph("Registrar", header_style), 
            Paragraph("Country", header_style), 
            Paragraph("Expiration Date", header_style)
        ]
        
        story.append(whois_table)
        story.append(Spacer(1, 15))

        # 5. SSL Trust Credentials
        story.append(Paragraph("SSL Certificate & Cipher Suite Integrity", section_heading))
        ssl_status = "Insecure (HTTP)"
        ssl_issuer = "N/A"
        ssl_expiry = "N/A"
        ssl_cipher = "N/A"

        if scan.ssl_analysis:
            sa = scan.ssl_analysis
            ssl_status = "Secure (HTTPS)" if sa.is_https and sa.is_valid else ("Invalid/Expired Certificate" if sa.is_https else "No SSL Enforced")
            ssl_issuer = sa.issuer or "N/A"
            ssl_expiry = sa.expiration_date.strftime("%Y-%m-%d") if sa.expiration_date else "N/A"
            ssl_cipher = sa.cipher_suite or "N/A"

        ssl_data = [
            [Paragraph("SSL Integrity", header_style), Paragraph("Certificate Issuer", header_style), Paragraph("Expiration Date", header_style), Paragraph("Cipher Suite", header_style)],
            [Paragraph(ssl_status, body_style), Paragraph(ssl_issuer, body_style), Paragraph(ssl_expiry, body_style), Paragraph(ssl_cipher, body_style)]
        ]
        ssl_table = Table(ssl_data, colWidths=[135, 135, 135, 135])
        ssl_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), secondary_color),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, light_bg]),
            ('BOX', (0, 0), (-1, -1), 1, border_color),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, border_color),
        ]))
        
        story.append(ssl_table)
        story.append(Spacer(1, 20))

        # 6. ML Feature Vectors Importance Table
        story.append(Paragraph("Classifier Decision Vectors & Structural Entropy", section_heading))
        feature_data = [
            [Paragraph("Extracted Metric Value", header_style), Paragraph("Feature Significance Weight", header_style)]
        ]
        
        if scan.prediction and scan.prediction.features:
            feats = scan.prediction.features
            weights = scan.prediction.feature_importances or {}
            # List top contributing features
            top_features = sorted(weights.items(), key=lambda x: x[1], reverse=True)[:5]
            for feat_name, weight in top_features:
                val = feats.get(feat_name, "N/A")
                # Format name nicely
                name_clean = feat_name.replace("_", " ").title()
                feature_data.append([
                    Paragraph(f"<b>{name_clean}:</b> {val}", body_style),
                    Paragraph(f"{weight * 100:.2f}% contribution", body_style)
                ])

        feature_table = Table(feature_data, colWidths=[270, 270])
        feature_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), secondary_color),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, light_bg]),
            ('BOX', (0, 0), (-1, -1), 1, border_color),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, border_color),
        ]))
        story.append(feature_table)
        story.append(Spacer(1, 25))

        # 7. Disclaimers and Footer
        disclaimer_style = ParagraphStyle(
            "DisclaimerText",
            parent=styles["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=8,
            textColor=colors.HexColor("#94a3b8"),
            alignment=1, # Centered
            spaceBefore=15
        )
        story.append(Paragraph("Disclaimer: PhishShield AI ratings are determined using automatic machine learning algorithms and heuristic profiles. This analysis should be combined with organizational safety protocols to make final security boundary decisions.", disclaimer_style))

        # Build Document
        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes
