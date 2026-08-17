import os
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def create_document():
    doc = Document()

    # Page setup - 1 inch margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)

    # Palette
    PRIMARY = RGBColor(6, 78, 59)      # #064E3B Deep Emerald
    SECONDARY = RGBColor(5, 150, 105)  # #059669 Emerald Green
    ACCENT = RGBColor(180, 83, 9)      # #B45309 Warm Amber/Gold
    DARK = RGBColor(30, 41, 59)        # #1E293B Slate Dark
    MUTED = RGBColor(100, 116, 139)    # #64748B Slate Muted
    WHITE = RGBColor(255, 255, 255)

    # Styles Setup
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Calibri'
    normal_style.font.size = Pt(10.5)
    normal_style.font.color.rgb = DARK
    normal_style.paragraph_format.line_spacing = 1.18
    normal_style.paragraph_format.space_after = Pt(4)

    # Helper: Set Cell Shading
    def set_cell_shading(cell, color_hex):
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
        cell._tc.get_or_add_tcPr().append(shading)

    # Helper: Set Cell Borders
    def set_cell_margins(cell, top=120, bottom=120, left=180, right=180):
        tcPr = cell._tc.get_or_add_tcPr()
        tcMar = OxmlElement('w:tcMar')
        for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
            node = OxmlElement(f'w:{m}')
            node.set(qn('w:w'), str(val))
            node.set(qn('w:type'), 'dxa')
            tcMar.append(node)
        tcPr.append(tcMar)

    # Helper: Add Callout Box
    def add_callout(text, title=None, border_color="059669", bg_color="F0FDF4"):
        table = doc.add_table(rows=1, cols=1)
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False
        cell = table.cell(0, 0)
        cell.width = Inches(6.5)
        set_cell_shading(cell, bg_color)
        set_cell_margins(cell, top=140, bottom=140, left=200, right=200)

        tcPr = cell._tc.get_or_add_tcPr()
        borders = parse_xml(f'''
            <w:tcBorders {nsdecls("w")}>
                <w:top w:val="none"/>
                <w:left w:val="single" w:sz="36" w:space="0" w:color="{border_color}"/>
                <w:bottom w:val="none"/>
                <w:right w:val="none"/>
            </w:tcBorders>
        ''')
        tcPr.append(borders)

        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.line_spacing = 1.15
        if title:
            run_title = p.add_run(f"📌 {title}\n")
            run_title.bold = True
            run_title.font.size = Pt(10.5)
            run_title.font.color.rgb = PRIMARY
        run_text = p.add_run(text)
        run_text.font.size = Pt(10)
        run_text.font.color.rgb = DARK
        doc.add_paragraph() # spacing

    # Helper: Headings
    def add_h1(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(16)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(15)
        run.font.color.rgb = PRIMARY
        
        # Bottom accent line under H1
        pBdr = parse_xml(f'''
            <w:pBdr {nsdecls("w")}>
                <w:bottom w:val="single" w:sz="12" w:space="4" w:color="059669"/>
            </w:pBdr>
        ''')
        p._p.get_or_add_pPr().append(pBdr)

    def add_h2(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(12.5)
        run.font.color.rgb = SECONDARY

    def add_h3(text):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.keep_with_next = True
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(11)
        run.font.color.rgb = ACCENT

    # Helper: Bullet Point
    def add_bullet(bold_prefix, text):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        run1 = p.add_run(bold_prefix + ": ")
        run1.bold = True
        run1.font.color.rgb = DARK
        run2 = p.add_run(text)
        run2.font.color.rgb = DARK

    # Helper: Styled Table
    def create_styled_table(headers, rows, col_widths=None):
        table = doc.add_table(rows=len(rows) + 1, cols=len(headers))
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = False

        # Header Row
        hdr_cells = table.rows[0].cells
        for i, header in enumerate(headers):
            hdr_cells[i].text = header
            set_cell_shading(hdr_cells[i], "064E3B")
            set_cell_margins(hdr_cells[i], top=100, bottom=100, left=120, right=120)
            p = hdr_cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.bold = True
                run.font.color.rgb = WHITE
                run.font.size = Pt(9.5)

        # Body Rows
        for r_idx, row in enumerate(rows):
            row_cells = table.rows[r_idx + 1].cells
            bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
            for c_idx, val in enumerate(row):
                row_cells[c_idx].text = str(val)
                set_cell_shading(row_cells[c_idx], bg)
                set_cell_margins(row_cells[c_idx], top=80, bottom=80, left=120, right=120)
                p = row_cells[c_idx].paragraphs[0]
                for run in p.runs:
                    run.font.size = Pt(9)
                    run.font.color.rgb = DARK

        # Set widths if specified
        if col_widths:
            for r in table.rows:
                for c_idx, width in enumerate(col_widths):
                    r.cells[c_idx].width = Inches(width)

        # Table borders
        tblPr = table._tbl.tblPr
        borders = parse_xml(f'''
            <w:tblBorders {nsdecls("w")}>
                <w:top w:val="single" w:sz="6" w:space="0" w:color="E2E8F0"/>
                <w:left w:val="none"/>
                <w:bottom w:val="single" w:sz="12" w:space="0" w:color="059669"/>
                <w:right w:val="none"/>
                <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
                <w:insideV w:val="none"/>
            </w:tblBorders>
        ''')
        tblPr.append(borders)
        doc.add_paragraph() # Spacing
        return table

    # -------------------------------------------------------------
    # COVER / HEADER SECTION
    # -------------------------------------------------------------
    
    # Try embedding logo if exists
    logo_path = r"D:\Circle_Trust\circletrust\logo.png"
    if os.path.exists(logo_path):
        p_logo = doc.add_paragraph()
        p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run_logo = p_logo.add_run()
        run_logo.add_picture(logo_path, width=Inches(1.6))
        p_logo.paragraph_format.space_after = Pt(6)

    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_p.paragraph_format.space_after = Pt(2)
    t_run = title_p.add_run("CircleTrust")
    t_run.bold = True
    t_run.font.size = Pt(24)
    t_run.font.color.rgb = PRIMARY

    sub_p = doc.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_p.paragraph_format.space_after = Pt(14)
    sub_run = sub_p.add_run("Tamper-Evident Ledgers & Portable Reliability Scoring for Informal Savings Circles")
    sub_run.font.size = Pt(12)
    sub_run.font.color.rgb = SECONDARY
    sub_run.bold = True

    meta_table = doc.add_table(rows=2, cols=2)
    meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for row in meta_table.rows:
        for cell in row.cells:
            set_cell_shading(cell, "F1F5F9")
            set_cell_margins(cell, top=60, bottom=60, left=120, right=120)

    meta_table.cell(0, 0).paragraphs[0].text = "Author / Architect: Trie-hard (Solo Developer)"
    meta_table.cell(0, 1).paragraphs[0].text = "Hackathon: Code for Humanity 2026"
    meta_table.cell(1, 0).paragraphs[0].text = "Live Repository: github.com/Trie-hard/circle-trust"
    meta_table.cell(1, 1).paragraphs[0].text = "Category: Financial Inclusion & Decentralized Trust"

    for row in meta_table.rows:
        for cell in row.cells:
            for run in cell.paragraphs[0].runs:
                run.font.size = Pt(9)
                run.font.color.rgb = DARK

    doc.add_paragraph().paragraph_format.space_after = Pt(10)

    # -------------------------------------------------------------
    # 1. EXECUTIVE SUMMARY & PROBLEM STATEMENT
    # -------------------------------------------------------------
    add_h1("1. Executive Summary & Problem Landscape")

    p = doc.add_paragraph()
    p.add_run(
        "More than 1 billion people worldwide participate in informal rotating savings and credit associations (ROSCAs)—known locally as "
    )
    r_em = p.add_run("Chamas")
    r_em.bold = True
    p.add_run(" in East Africa, ")
    r_em = p.add_run("Susus")
    r_em.bold = True
    p.add_run(" in West Africa, ")
    r_em = p.add_run("Tandas")
    r_em.bold = True
    p.add_run(" in Latin America, ")
    r_em = p.add_run("Chit Funds")
    r_em.bold = True
    p.add_run(" in India, and ")
    r_em = p.add_run("Arisan")
    r_em.bold = True
    p.add_run(
        " in Indonesia. In these circles, groups of individuals pool funds on a recurring schedule, with a designated member receiving the lump-sum payout in each rotation cycle."
    )

    doc.add_paragraph(
        "While ROSCAs drive billions of dollars in peer-to-peer liquidity and foster intense social accountability, they suffer from three structural market failures:"
    )

    add_bullet("1. Record Asymmetry & Dispute Vulnerability", "Informal ledger books or private chat messages are vulnerable to silent retroactive alterations by group organizers, with no verifiable audit trail.")
    add_bullet("2. The Credit Invisibility Trap", "Years of immaculate, disciplined savings contributions remain invisible to formal banking institutions and microfinance lenders, locking creditworthy borrowers into predatory loan terms.")
    add_bullet("3. Reputation Non-Portability", "When a member relocates, changes jobs, or switches groups, their accumulated trust and multi-year track record reset to zero.")

    add_callout(
        "CircleTrust introduces a zero-custody cryptographic record layer on top of informal savings circles. By anchoring contribution assertions into SHA-256 hash chains, CircleTrust creates tamper-evident audit trails and calculates a standardized, portable reliability score (0-100) that unbanked savers can independently export to formal financial institutions.",
        "Core Value Proposition"
    )

    # -------------------------------------------------------------
    # 2. ARCHITECTURAL BOUNDARY & SCOPE DEFINITION
    # -------------------------------------------------------------
    add_h1("2. Architectural Boundary: Non-Custodial Trust Layer")

    doc.add_paragraph(
        "A foundational design principle of CircleTrust is strict separation between financial custody and trust record-keeping:"
    )

    add_callout(
        "CRITICAL SCOPE BOUNDARY: CircleTrust never holds, touches, processes, or custodies monetary funds. It is strictly a verifiable trust and record-keeping infrastructure. Members continue executing physical cash exchanges or peer-to-peer mobile money transfers (e.g., M-Pesa) independently. CircleTrust verifies and certifies the history of those contributions.",
        "Non-Custodial Guarantee",
        border_color="B45309",
        bg_color="FFFBEB"
    )

    doc.add_paragraph(
        "This architectural choice confers three immense strategic advantages:"
    )
    add_bullet("Zero Regulatory Friction", "Avoids MSB (Money Service Business) and custodial licensing hurdles, enabling friction-free global deployment across jurisdictions.")
    add_bullet("Zero Custodial Honey-Pot Risk", "Because no pooled funds reside on CircleTrust servers or smart contracts, malicious actors have zero monetary incentive to attack the platform.")
    add_bullet("Maximal User Adoption", "Savers do not need to alter their preferred local transaction methods (cash, M-Pesa, UPI, bank transfers). CircleTrust layers seamlessly over existing habits.")

    # -------------------------------------------------------------
    # 3. END-TO-END TECHNICAL ARCHITECTURE
    # -------------------------------------------------------------
    add_h1("3. Full-Stack System Architecture & Technology Stack")

    doc.add_paragraph(
        "CircleTrust is engineered with a modern, high-performance TypeScript stack split across a lightweight React single-page application and a robust Express backend."
    )

    tech_headers = ["Layer", "Technologies", "Key Architectural Purpose"]
    tech_rows = [
        ["Frontend UI", "React 18, Vite, Tailwind CSS, TypeScript", "Mobile-first, ultra-responsive UI with sub-second page loads and zero layout shift."],
        ["Browser Crypto", "Web Crypto API (SubtleCrypto)", "Client-side SHA-256 hash recalculation and independent verification engine."],
        ["Backend Engine", "Node.js, Express, TypeScript, Node Crypto", "API routing, cryptographic block generation, dispute recording, and scoring services."],
        ["Data Persistence", "SQLite, Prisma ORM 5.x", "ACID-compliant relational storage with strict foreign-key guarantees and migration tracking."],
        ["SMS & Telephony", "Twilio Messaging REST API, Webhooks", "Two-way SMS loops for offline member alerts and text-based contribution confirmations."],
        ["Credential Export", "QRCode Canvas Engine", "Client-side generation and PNG export of cryptographically signed score cards for MFIs."],
        ["Localization (i18n)", "Custom zero-dependency JSON dictionary", "Instant runtime language switching between English and Swahili (Kiswahili)."]
    ]
    create_styled_table(tech_headers, tech_rows, [1.3, 2.2, 3.0])

    add_h2("Relational Data Model (Prisma Schema)")
    doc.add_paragraph(
        "The relational database schema is structured around six core models that guarantee referential integrity and audit permanence:"
    )
    add_bullet("Member", "Represents an individual saver identified by their unique E.164 phone number, name, and account creation timestamp.")
    add_bullet("Circle", "Represents a savings group with defined contribution amount ($), payment frequency (weekly/biweekly/monthly), rotation cycle length, and a collision-resistant 10-character NanoID invite code.")
    add_bullet("CircleMembership", "Join model tracking member enrollment, joined date, and their assigned payout position (e.g. Payout #1, Payout #2).")
    add_bullet("ContributionSchedule", "Pre-calculated timeline of upcoming contribution due dates and cycle indices for each circle rotation.")
    add_bullet("LedgerEntry", "Immutable block in the SHA-256 hash chain storing amount, dueDate, paidDate, previousHash, and current computed hash.")
    add_bullet("Dispute", "Additive-only dispute records submitted by members to contest an erroneous or disputed ledger entry without mutating historical chain records.")

    # -------------------------------------------------------------
    # 4. CRYPTOGRAPHIC INTEGRITY & HASH CHAIN SPECIFICATION
    # -------------------------------------------------------------
    add_h1("4. Cryptographic Hash-Chain & Tamper Detection Engine")

    doc.add_paragraph(
        "To ensure that group organizers cannot silently rewrite contribution histories, CircleTrust implements a cryptographic hash chain inspired by blockchain architectures, tailored specifically for high-speed relational storage."
    )

    add_h2("Mathematical Specification")
    doc.add_paragraph(
        "Each ledger record encapsulates an entry payload concatenated into a deterministic canonical string before SHA-256 hashing:"
    )

    add_callout(
        "Entry Payload String = id || ':' || circleId || ':' || memberId || ':' || amount || ':' || dueDate_UTC || ':' || paidDate_UTC || ':' || previousHash\n\nHash_n = SHA-256( Entry Payload String )\n\nGenesis Condition: For the very first entry (n = 1), previousHash = '0000000000000000000000000000000000000000000000000000000000000000'",
        "Hash Formula & Canonical Payload",
        border_color="064E3B",
        bg_color="F1F5F9"
    )

    add_h2("Dual-Layer Independent Verification")
    doc.add_paragraph(
        "A critical innovation in CircleTrust is independent client-side verification:"
    )
    add_bullet("Server-Side Block Assembly", "When a member marks a contribution, the server fetches the latest chain head, serializes normalized UTC timestamps, computes the SHA-256 hash using Node's crypto subsystem, and appends the entry atomically.")
    add_bullet("Browser-Side Independent Audit", "When any circle member opens the Ledger tab, their browser downloads the raw ledger blocks. The client-side `verifyChain()` function recomputes every SHA-256 digest from genesis using the native browser Web Crypto API (`window.crypto.subtle.digest`).")
    add_bullet("Interactive Tamper Demonstration", "The built-in 'Simulate Tampering' suite alters a database record directly. Upon clicking 'Verify Chain', the client-side engine immediately flags the integrity breach, identifies the exact broken index (e.g., '⚠️ Chain broken at entry #1'), and displays the mismatched hashes.")

    # -------------------------------------------------------------
    # 5. MATHEMATICAL RELIABILITY SCORING ALGORITHM
    # -------------------------------------------------------------
    add_h1("5. Mathematical Reliability Scoring Algorithm")

    doc.add_paragraph(
        "Unlike opaque credit bureau algorithms, CircleTrust utilizes a 100% transparent, deterministic scoring model. The Reliability Score spans from 0 to 100 points, derived from three objective behavioral dimensions:"
    )

    score_headers = ["Component", "Weight", "Mathematical Formulation", "Rationale & Normalization"]
    score_rows = [
        [
            "On-Time Rate",
            "70%",
            "Score_onTime = (N_onTime / N_total) × 70",
            "Measures primary payment discipline. A contribution is on-time if paidDate ≤ dueDate (normalized to UTC midnight)."
        ],
        [
            "Longest Streak",
            "20%",
            "Score_streak = min(Streak_max / 12, 1.0) × 20",
            "Rewards sustained commitment. A streak of 12 consecutive on-time contributions unlocks full 20 points."
        ],
        [
            "Circle Tenure",
            "10%",
            "Score_tenure = min(Months_active / 24, 1.0) × 10",
            "Measures longevity across all circles. 24 active months across groups yields full 10 points."
        ]
    ]
    create_styled_table(score_headers, score_rows, [1.2, 0.8, 2.5, 2.0])

    add_h2("Total Score Formulation")
    doc.add_paragraph(
        "The composite reliability score is computed as:"
    )
    add_callout(
        "Reliability Score = Round( Score_onTime + Score_streak + Score_tenure )\n\nRange: [0, 100]\nTier Classification:\n  • 80 – 100: Prime Saver (Eligible for Tier-1 Microloans & Lower Interest Rates)\n  • 60 – 79: Established Saver (Eligible for Standard Working Capital Loans)\n  • 40 – 59: Emerging Saver (Eligible for Seed Micro-Credit)\n  • 0 – 39: Building Discipline",
        "Score Formula & Credit Tiers",
        border_color="059669",
        bg_color="F0FDF4"
    )

    # -------------------------------------------------------------
    # 6. INCLUSIVE ACCESSIBILITY & TELEPHONY INTEGRATION
    # -------------------------------------------------------------
    add_h1("6. Inclusive Accessibility: SMS Telephony & Localization")

    doc.add_paragraph(
        "Over 40% of informal savings circle participants in developing regions rely on basic 2G feature phones. CircleTrust bridges the digital divide through an integrated two-way SMS engine powered by Twilio:"
    )

    add_bullet("Automated Cron Reminders", "A background cron daemon evaluates contribution due dates daily at 09:00 UTC and automatically dispatches personalized SMS reminders containing circle names and due dates.")
    add_bullet("Interactive SMS Webhook Replies", "Members without smartphones can reply 'PAID' or 'PAID [CircleName]' via SMS. The webhook endpoint matches the sender's phone number, records the contribution, computes the hash, and sends an immediate SMS confirmation.")
    add_bullet("Dispute Flagging via SMS", "Members can text 'DISPUTE [Reason]' to flag anomalies without requiring web access.")
    add_bullet("Bilingual Infrastructure", "Native runtime i18n support in English and Swahili (Kiswahili), reflecting dominant East African chama demographics.")

    # -------------------------------------------------------------
    # 7. VERIFIABLE CREDENTIALS & LENDER INTEGRATION
    # -------------------------------------------------------------
    add_h1("7. Verifiable Credentials & Formal Credit Unlocking")

    doc.add_paragraph(
        "CircleTrust bridges the informal-to-formal credit gap through privacy-preserving, verifiable data export:"
    )
    add_bullet("Offline-Verifiable QR Badges", "Members can generate and download a cryptographically structured QR code containing their score breakdown, total contributions, streak length, and timestamp.")
    add_bullet("Consent-Driven Underwriting", "Lenders scan the QR code to instantly verify a borrower's savings history without accessing private chat logs or unverified spreadsheets.")
    add_bullet("Demo MFI Matching Engine", "The built-in credit portal matches members with partner microfinance institutions (e.g., KivaLink Microfinance, TrustFund Africa) according to their calculated score tier.")

    # -------------------------------------------------------------
    # 8. SECURITY, THREAT MODEL & LIMITATIONS
    # -------------------------------------------------------------
    add_h1("8. Threat Model & Transparent Limitations")

    doc.add_paragraph(
        "In accordance with transparent engineering principles, CircleTrust explicitly addresses its threat model and MVP boundaries:"
    )

    threat_headers = ["Threat Vector", "Mitigation Mechanism", "Honest Limitation / MVP Tradeoff"]
    threat_rows = [
        [
            "Rogue Admin Altering Records",
            "SHA-256 Hash Chain verification",
            "Guarantees tamper-evidence within the application. Direct raw database tampering by a server owner would require re-hashing all blocks."
        ],
        [
            "False 'Mark Paid' Assertions",
            "Additive-Only Dispute Logging",
            "Any member can flag an assertion. Disputes are permanently pinned to the circle for collective social resolution."
        ],
        [
            "Sybil / Fake Circle Creation",
            "Tenure weighting & invite gating",
            "Tenure score requires sustained duration (up to 24 months), preventing instant artificial score inflation."
        ],
        [
            "Data Extraction / Privacy",
            "Client-side QR generation & no banking data",
            "Zero banking credentials or financial account numbers are ever collected or stored."
        ]
    ]
    create_styled_table(threat_headers, threat_rows, [1.5, 2.2, 2.8])

    # -------------------------------------------------------------
    # 9. FUTURE ROADMAP
    # -------------------------------------------------------------
    add_h1("9. Strategic Product Roadmap")

    add_bullet("Phase 1 & 2 (Delivered for Hackathon)", "Full-stack MVP, SHA-256 hash chain, scoring algorithm, client verification engine, QR export, Swahili localization, and Twilio SMS loops.")
    add_bullet("Phase 3: W3C Verifiable Credentials", "Standardizing the QR credential into a cryptographically signed W3C Verifiable Credential using Decentralized Identifiers (DIDs) for automated MFI underwriting.")
    add_bullet("Phase 4: USSD Offline Gateway", "Deploying interactive USSD menus (*384#) allowing 100% offline feature phone users to query scores, browse schedules, and register groups.")
    add_bullet("Phase 5: Automated Mobile Money Receipt Ingestion", "Parsing forwarded M-Pesa / MTN Mobile Money SMS confirmation receipts for automated, zero-touch payment validation.")

    # -------------------------------------------------------------
    # 10. CONCLUSION
    # -------------------------------------------------------------
    add_h1("10. Conclusion & Judge Summary")

    doc.add_paragraph(
        "CircleTrust represents a practical, high-impact intersection of applied cryptography and financial inclusion. By respecting the existing peer-to-peer dynamics of informal savings circles while providing cryptographic tamper-evidence and portable credit scoring, CircleTrust empowers unbanked savers to transform their hard-earned financial discipline into formal economic opportunity."
    )

    add_callout(
        "Built with ❤️ by Trie-hard (Solo Developer) for the Code for Humanity Hackathon.\nLive Repository: https://github.com/Trie-hard/circle-trust",
        "Submission Note",
        border_color="064E3B",
        bg_color="F1F5F9"
    )

    # Save documents
    out_path1 = r"D:\Circle_Trust\circletrust\CircleTrust_Project_Dossier.docx"
    out_path2 = r"D:\Circle_Trust\CircleTrust_Project_Dossier.docx"
    doc.save(out_path1)
    doc.save(out_path2)
    print(f"Document successfully created and saved to:\n  - {out_path1}\n  - {out_path2}")

if __name__ == "__main__":
    create_document()
