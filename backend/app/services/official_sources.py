"""Curated official Indian banking and government financial scheme knowledge base.

All entries retain explicit institution, product/scheme name, source URL,
effective_date, last_verified_date, version, and access_level metadata.
"""

OFFICIAL_SOURCES: list[dict] = [
    {
        "document_id": "RBI_NEFT_OMBUDSMAN_2026",
        "document_name": "RBI Payment Systems & Integrated Ombudsman Reference",
        "chunk_id": "RBI_NEFT_OMBUDSMAN_2026_P1_C1",
        "page_number": 1,
        "institution": "RBI",
        "category": "regulation",
        "product_name": "NEFT, RTGS & Integrated Ombudsman Scheme",
        "source_url": "https://www.rbi.org.in/",
        "effective_date": "2026-01-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Reserve Bank of India (RBI) Payment & Grievance Reference (https://www.rbi.org.in/): "
            "NEFT operates 24x7x365 in half-hourly settlement batches with no RBI-mandated minimum or maximum "
            "transaction limit for retail customers. RTGS is for high-value real-time gross settlement "
            "(minimum INR 2,00,000). Under the Reserve Bank - Integrated Ombudsman Scheme, customers whose "
            "complaints are not resolved by their bank within 30 days may escalate to the RBI Ombudsman."
        ),
    },
    {
        "document_id": "SBI_SAVINGS_LOAN_2026",
        "document_name": "SBI Retail Savings & Loan Reference",
        "chunk_id": "SBI_SAVINGS_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "SBI",
        "category": "retail_banking",
        "product_name": "SBI Savings Account & Retail Term Deposit",
        "source_url": "https://sbi.bank.in/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "State Bank of India (SBI) Reference (https://sbi.bank.in/, effective_date: 2026-10-01, "
            "last_verified_date: 2026-12-01): SBI regular savings accounts have no penalty for non-maintenance "
            "of average monthly balance (waived since 2020) and offer tiered savings interest rates subject to "
            "periodic revision on the official SBI interest rate schedule. Always verify current slab rates on sbi.bank.in."
        ),
    },
    {
        "document_id": "CANARA_SAVINGS_MSME_2026",
        "document_name": "Canara Bank Deposits & MSME Reference",
        "chunk_id": "CANARA_SAVINGS_MSME_2026_P1_C1",
        "page_number": 1,
        "institution": "Canara Bank",
        "category": "retail_banking",
        "product_name": "Canara Bank Savings & MSME Deposit Products",
        "source_url": "https://canarabank.com/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Canara Bank Reference (https://canarabank.com/, effective_date: 2026-10-01, "
            "last_verified_date: 2026-12-01): Canara Bank offers savings and term deposit accounts with "
            "interest rates linked to deposit slabs and tenures published on canarabank.com. Minimum balance "
            "requirements vary by metro, urban, semi-urban, and rural branch categories."
        ),
    },
    {
        "document_id": "BOB_DIGITAL_LOAN_2026",
        "document_name": "Bank of Baroda Digital & Retail Loan Reference",
        "chunk_id": "BOB_DIGITAL_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "Bank of Baroda",
        "category": "retail_banking",
        "product_name": "Bank of Baroda Advantage Savings & Retail Loans",
        "source_url": "https://bankofbaroda.bank.in/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Bank of Baroda Reference (https://bankofbaroda.bank.in/, effective_date: 2026-10-01, "
            "last_verified_date: 2026-12-01): Bank of Baroda provides Advantage Savings Accounts with "
            "branch-tier quarterly average balance norms and repo-linked floating-rate retail loans. "
            "Current interest rates depend on the published Baroda Repo Linked Lending Rate (BRLLR) and borrower credit profile."
        ),
    },
    {
        "document_id": "JANSAMARTH_CREDIT_SCHEMES_2026",
        "document_name": "JanSamarth Credit-Linked Government Schemes Guide",
        "chunk_id": "JANSAMARTH_CREDIT_SCHEMES_2026_P1_C1",
        "page_number": 1,
        "institution": "JanSamarth",
        "category": "government_scheme",
        "product_name": "JanSamarth Credit-Linked Schemes (Education, Mudra, Agri)",
        "source_url": "https://www.jansamarth.in/",
        "effective_date": "2026-04-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "JanSamarth Portal (https://www.jansamarth.in/): National portal linking beneficiaries directly "
            "to credit-linked government schemes including Education Loans, Business Activity Loans (PMMY Mudra), "
            "and Agriculture Infrastructure schemes. Eligibility depends on scheme-specific criteria such as age, "
            "income, business registration, or admission letter. Required documents typically include Aadhaar, PAN, "
            "income/business proof, and bank account details. Application is submitted online on jansamarth.in "
            "to receive digital in-principle sanction from participating banks."
        ),
    },
    {
        "document_id": "MYSCHEME_DISCOVERY_2026",
        "document_name": "MyScheme Government Welfare & Financial Schemes Guide",
        "chunk_id": "MYSCHEME_DISCOVERY_2026_P1_C1",
        "page_number": 1,
        "institution": "MyScheme",
        "category": "government_scheme",
        "product_name": "MyScheme Eligibility & Application Portal",
        "source_url": "https://www.myscheme.gov.in/",
        "effective_date": "2026-04-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "MyScheme Portal (https://www.myscheme.gov.in/): Official Government of India platform to discover "
            "central and state schemes based on user demographics. Each scheme page lists exact eligibility, "
            "benefits, exclusions (e.g., income-tax payers or government employees excluded in certain schemes), "
            "required documents, and step-by-step application instructions. Eligibility cannot be confirmed without "
            "verifying the applicant's specific age, income, state, and category details."
        ),
    },
    {
        "document_id": "DFS_PMJDY_SOCIAL_SECURITY_2026",
        "document_name": "DFS Financial Inclusion Schemes (PMJDY, PMJJBY, PMSBY)",
        "chunk_id": "DFS_PMJDY_SOCIAL_SECURITY_2026_P1_C1",
        "page_number": 1,
        "institution": "Department of Financial Services",
        "category": "government_scheme",
        "product_name": "PMJDY, PMJJBY & PMSBY",
        "source_url": "https://financialservices.gov.in/",
        "effective_date": "2026-04-01",
        "last_verified_date": "2026-12-01",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Department of Financial Services (https://financialservices.gov.in/): "
            "1) Pradhan Mantri Jan Dhan Yojana (PMJDY): Zero-balance Basic Savings Bank Deposit Account for "
            "unbanked individuals with RuPay debit card and accidental insurance cover; requires valid KYC. "
            "2) Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY): Life cover for savings account holders aged "
            "18-50 years (auto-debit annual premium). "
            "3) Pradhan Mantri Suraksha Bima Yojana (PMSBY): Accidental death/disability cover for savings "
            "account holders aged 18-70 years. Exclusions and exact premiums are governed by DFS notifications."
        ),
    },
    {
        "document_id": "SBI_EDU_LOAN_2026",
        "document_name": "SBI Education Loan Schemes (Student Loan & Scholar Loan)",
        "chunk_id": "SBI_EDU_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "SBI",
        "category": "education_loan",
        "product_name": "SBI Student Loan & SBI Scholar Loan",
        "source_url": "https://sbi.bank.in/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-12",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "SBI Education Loan Interest Rates (Source: https://sbi.bank.in/, effective_date: 2026-10-01, "
            "last_verified_date: 2026-12-12): "
            "Category: Domestic & Abroad Higher Education. "
            "1) SBI Student Loan (Standard): Floating interest rates typically start around 9.15% p.a. "
            "depending on loan slab and collateral. "
            "2) SBI Scholar Loan (Premier Institutes - List A/B/C such as IITs, IIMs, NITs): Competitive "
            "floating rates based on institute tier. "
            "Conditions & Concessions: 0.50% interest concession for girl students; 1.00% concession if full "
            "interest is serviced during the study and moratorium period (course duration + 1 year). "
            "Processing fee: Nil for standard domestic education loans."
        ),
    },
    {
        "document_id": "CANARA_EDU_LOAN_2026",
        "document_name": "Canara Bank Education Loan (Vidya Turant & IBA Model)",
        "chunk_id": "CANARA_EDU_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "Canara Bank",
        "category": "education_loan",
        "product_name": "Canara Vidya Turant & IBA Model Education Loan",
        "source_url": "https://canarabank.com/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-12",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Canara Bank Education Loan Interest Rates (Source: https://canarabank.com/, effective_date: 2026-10-01, "
            "last_verified_date: 2026-12-12): "
            "Benchmark RLLR: 8.75% p.a. "
            "1) Canara Vidya Turant (Premier Institutes): "
            "- Select Top Premier Institutes (Top 7): 8.10% to 8.85% p.a. (concessional spread). "
            "- With Co-Borrower: RLLR + 0.75% (approx. 9.50% p.a.). "
            "- Without Co-Borrower: RLLR + 1.35% (approx. 10.10% p.a.). "
            "Zero processing fee; no collateral required up to specified premier institute limits (up to INR 50 Lakhs). "
            "2) IBA Model Education Loan (General Higher Education): Floating RLLR/MCLR-linked rates by loan slab "
            "(up to INR 4L, INR 4L-7.5L, above INR 7.5L); girl student concessions apply."
        ),
    },
    {
        "document_id": "BOB_EDU_LOAN_2026",
        "document_name": "Bank of Baroda Education Loan (Baroda Gyan & Baroda Scholar)",
        "chunk_id": "BOB_EDU_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "Bank of Baroda",
        "category": "education_loan",
        "product_name": "Baroda Gyan (India) & Baroda Scholar (Abroad)",
        "source_url": "https://bankofbaroda.bank.in/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-12",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Bank of Baroda Education Loan Interest Rates (Source: https://bankofbaroda.bank.in/, "
            "effective_date: 2026-10-01, last_verified_date: 2026-12-12): "
            "1) Baroda Gyan (Higher Education in India): "
            "- Premier Institutions: Starting around 8.10% p.a. depending on institute tier. "
            "- Non-Premier Institutions: 9.25% to 11.15% p.a. (0.50% concession for girl students). "
            "Collateral: Nil up to INR 7.50 Lakh (up to INR 40 Lakh for select premier institutes); tangible collateral above INR 7.50 Lakh. "
            "2) Baroda Scholar (Studies Abroad): Approx. 9.20% to 10.70% p.a. depending on university list and collateral; "
            "maximum loan up to INR 1.5 Crore. Repayment tenure up to 10-15 years including moratorium."
        ),
    },
    {
        "document_id": "PNB_EDU_LOAN_2026",
        "document_name": "Punjab National Bank Education Loan (PNB Saraswati & PNB Udaan)",
        "chunk_id": "PNB_EDU_LOAN_2026_P1_C1",
        "page_number": 1,
        "institution": "Punjab National Bank",
        "category": "education_loan",
        "product_name": "PNB Saraswati (India) & PNB Udaan (Abroad)",
        "source_url": "https://www.pnbindia.in/",
        "effective_date": "2026-10-01",
        "last_verified_date": "2026-12-12",
        "version": "1",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": (
            "Punjab National Bank (PNB) Education Loan Interest Rates (Source: https://www.pnbindia.in/, "
            "effective_date: 2026-10-01, last_verified_date: 2026-12-12): "
            "1) PNB Saraswati (Higher Education in India): Floating RLLR-linked rates starting around 8.10% to 8.85% p.a. "
            "and upward depending on loan slab and applicant category; concessional rates for female students. "
            "2) PNB Udaan (Higher Education Abroad): Floating RLLR-linked rates starting as low as 8.35% p.a. for "
            "listed premier global universities; other foreign universities vary by collateral and moratorium servicing."
        ),
    },
]
