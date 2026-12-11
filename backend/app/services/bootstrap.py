from ..stores import store
from .official_sources import OFFICIAL_SOURCES

FAQS = [
    (
        "How can I reset my ATM PIN?",
        "Use the approved debit-card PIN reset option at an ATM or in the official banking channel.",
    ),
    (
        "How do I block a debit card?",
        "Use official card controls immediately or contact the bank support team.",
    ),
    (
        "What is KYC?",
        "KYC means Know Your Customer, the identity and address verification process.",
    ),
    (
        "What is NEFT?",
        "NEFT is a bank transfer system that processes payments in settlement batches.",
    ),
    (
        "What is RTGS?",
        "RTGS is a real-time gross settlement system for eligible transfers.",
    ),
    (
        "What is IMPS?",
        "IMPS is an instant interbank electronic transfer service.",
    ),
    (
        "What is UPI?",
        "UPI enables instant bank-account payments using an approved app and authentication.",
    ),
    (
        "What are loan eligibility requirements?",
        "Eligibility depends on product rules, verified income and credit assessment.",
    ),
    (
        "How do I repay a loan?",
        "Repay through approved payment channels and follow the repayment schedule.",
    ),
    (
        "What are interest rates?",
        "Current rates vary by product and effective date; consult the approved rate schedule.",
    ),
    (
        "How do I get an account statement?",
        "Request a statement through an approved authenticated banking channel.",
    ),
    (
        "What do I do about a failed transaction?",
        "Record the reference number and use the official dispute channel.",
    ),
    (
        "How do I make a customer complaint?",
        "Raise it through the official complaints channel and retain the acknowledgement number.",
    ),
    (
        "How do I open an account?",
        "Submit an account-opening request through an approved bank channel and complete verification.",
    ),
    (
        "What is the minimum balance?",
        "Minimum balance requirements depend on the account product; check the current schedule.",
    ),
]

DOCS = [
    (
        "debit-card-guidelines",
        "Demonstration Debit Card Guidelines",
        "For DEMONSTRATION only: card PIN reset and blocking must use approved authenticated channels. Never share an OTP or PIN.",
    ),
    (
        "transfer-policy",
        "Demonstration Transfer Policy",
        "For DEMONSTRATION only: NEFT, RTGS, IMPS and UPI are subject to product limits, availability and authentication.",
    ),
    (
        "loan-policy",
        "Demonstration Loan Policy",
        "For DEMONSTRATION only: loan eligibility, rates and repayment conditions depend on product assessment and effective schedule.",
    ),
]


async def seed_if_needed():
    await store.connect()
    if (await store.faq_count()) == 0:
        for q, a in FAQS:
            await store.add_faq(
                {
                    "question": q,
                    "answer": a,
                    "source": "Approved demonstration FAQ",
                    "document_id": "faq",
                    "version": "1",
                }
            )
    if (await store.doc_count()) == 0:
        for did, name, text in DOCS:
            await store.add_doc(
                {
                    "document_id": did,
                    "document_name": name,
                    "chunk_id": f"{did}_1",
                    "access_level": "PUBLIC",
                    "version": "1",
                    "text": text,
                    "page_number": 1,
                    "category": "demonstration",
                    "effective_date": "2026-01-01",
                    "last_verified_date": "2026-12-01",
                    "institution": "Credora Demo",
                    "product_name": name,
                    "source_url": "",
                    "tenant_id": "public",
                    "owner_id": "public",
                }
            )
    await store.add_docs(OFFICIAL_SOURCES)
