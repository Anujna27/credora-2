"""Generate multi-page demonstration policy PDFs for Credora E2E verification."""

from pathlib import Path
import pymupdf


DEMO_DIR = Path(__file__).parent


def _write_multipage_pdf(filename: str, pages: list[tuple[str, str]]) -> Path:
    doc = pymupdf.open()
    for page_num, (heading, body) in enumerate(pages, start=1):
        page = doc.new_page(width=595, height=842)
        header = (
            "CREDORA DEMONSTRATION POLICY — NOT ACTUAL BANK OR RBI REGULATION\n"
            f"Document: {filename} | Page {page_num} of {len(pages)}\n"
            + ("=" * 64)
            + "\n\n"
        )
        content = f"{header}{heading}\n\n{body}"
        rect = pymupdf.Rect(50, 50, 545, 792)
        page.insert_textbox(rect, content, fontsize=11, fontname="helv")
    out_path = DEMO_DIR / filename
    doc.save(out_path)
    doc.close()
    return out_path


def generate_all() -> list[Path]:
    account_pages = [
        (
            "Section 1: Demonstration Savings & Current Account Policies",
            (
                "DEMONSTRATION POLICY ONLY: This document illustrates how Credora "
                "retrieves multi-page account policies. It is not an actual bank or RBI policy.\n\n"
                "1.1 Savings Account Eligibility & KYC:\n"
                "Individuals aged 18 years or older may open a Credora Demo Savings Account "
                "after completing standard Know Your Customer (KYC) identity and address verification.\n\n"
                "1.2 Minimum Average Monthly Balance (AMB):\n"
                "- Metro & Urban Demo Branches: Demo Currency 5,000 minimum average monthly balance.\n"
                "- Semi-Urban & Rural Demo Branches: Demo Currency 2,500 minimum average monthly balance.\n"
                "- Basic Zero-Balance Demo Account: Demo Currency 0 minimum balance with standard "
                "monthly withdrawal limits of 4 free ATM transactions per month."
            ),
        ),
        (
            "Section 2: Demonstration Interest Rate Schedule",
            (
                "DEMONSTRATION POLICY ONLY: Illustrative interest rates for testing RAG retrieval.\n\n"
                "2.1 Savings Account Interest Rates:\n"
                "- Balances up to Demo Currency 100,000 earn 3.25% per annum, calculated daily "
                "on end-of-day balances and credited quarterly.\n"
                "- Balances above Demo Currency 100,000 earn 4.00% per annum on the incremental slab.\n\n"
                "2.2 Fixed Deposit (FD) Demonstration Tiers:\n"
                "- 91 days to 180 days: 5.50% per annum.\n"
                "- 181 days to 364 days: 6.25% per annum.\n"
                "- 1 year to 3 years: 6.85% per annum (senior citizens receive +0.50% additional).\n"
                "Premature withdrawal of a demonstration fixed deposit incurs a 0.50% interest penalty."
            ),
        ),
        (
            "Section 3: Dormant Accounts, Statements & Fee Waivers",
            (
                "DEMONSTRATION POLICY ONLY: Illustrative operational rules.\n\n"
                "3.1 Dormant Account Classification:\n"
                "An account with no customer-initiated debit or credit transactions for 24 consecutive "
                "months is marked as Dormant in the demonstration system. Re-activation requires "
                "fresh KYC verification through an authenticated channel.\n\n"
                "3.2 Statements & Alerts:\n"
                "Monthly electronic statements are provided free of charge. Duplicate physical "
                "statements requested at a branch carry a Demo Currency 50 administrative fee."
            ),
        ),
    ]

    loan_pages = [
        (
            "Section 1: Demonstration Loan Eligibility & Assessment",
            (
                "DEMONSTRATION POLICY ONLY: This document illustrates loan repayment and "
                "eligibility retrieval. It is not an actual bank or RBI regulation.\n\n"
                "1.1 General Eligibility:\n"
                "Applicants must be between 21 and 65 years of age at loan maturity, with "
                "verifiable regular income and a satisfactory credit assessment.\n\n"
                "1.2 Loan-to-Value & Tenure:\n"
                "Personal demonstration loans are offered for tenures from 12 to 60 months. "
                "Home demonstration loans are offered for tenures up to 240 months subject to "
                "collateral valuation."
            ),
        ),
        (
            "Section 2: Demonstration Loan Repayment Conditions & EMI Schedule",
            (
                "DEMONSTRATION POLICY ONLY: Illustrative loan repayment terms.\n\n"
                "2.1 Equated Monthly Installment (EMI) Due Dates:\n"
                "Repayment is collected monthly via automated NACH/standing instruction on the "
                "5th or 10th of each calendar month as selected at disbursement.\n\n"
                "2.2 Grace Period:\n"
                "A 3-day grace period from the scheduled EMI due date applies before late-payment "
                "charges are assessed. Borrowers experiencing temporary hardship may request a "
                "one-time due-date shift through authenticated customer support."
            ),
        ),
        (
            "Section 3: Prepayment, Foreclosure & Late Payment Penalties",
            (
                "DEMONSTRATION POLICY ONLY: Illustrative prepayment and penalty terms.\n\n"
                "3.1 Floating-Rate Loan Prepayment:\n"
                "Individual borrowers on floating-rate demonstration loans may make partial "
                "prepayments or full foreclosure at zero prepayment penalty after 6 EMIs.\n\n"
                "3.2 Fixed-Rate Foreclosure & Late Fee:\n"
                "Fixed-rate demonstration loans carry a 2.00% foreclosure charge on the outstanding "
                "principal. Overdue EMIs beyond the 3-day grace period incur a 2.00% per month "
                "penal interest on the overdue installment amount."
            ),
        ),
    ]

    p1 = _write_multipage_pdf("Credora_Demo_Account_and_Interest_Policy.pdf", account_pages)
    p2 = _write_multipage_pdf("Credora_Demo_Loan_Repayment_Policy.pdf", loan_pages)
    return [p1, p2]


if __name__ == "__main__":
    paths = generate_all()
    for p in paths:
        print(f"Generated: {p}")
