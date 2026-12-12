import re
from .models.schemas import Decision

_GREETING_RE = re.compile(
    r"\s*(hi|hello|hey|good morning|good afternoon|good evening|how are you|thank you|thanks|bye|goodbye)[!.\s?]*",
    re.I,
)
_STUDENT_CONTEXT_RE = re.compile(
    r"\b(?:i'?m|im|i\s+am)\s+(?:an?\s+|currently\s+)?(?:[\w.-]+\s+){0,3}"
    r"(?:student|studying|planning\s+to\s+study|want\s+to\s+study|going\s+to\s+study|applying(?:\s+for)?)\b"
    r"|^\s*(?:currently\s+)?(?:studying|planning\s+to\s+study|want\s+to\s+study)\b",
    re.I,
)
_POLICY_QUESTION_RE = re.compile(
    r"\b(rate|rates|interest|fee|fees|compare|comparison|policy|policies|scheme|schemes|"
    r"loan|loans|collateral|eligibility|repayment|emi|recommend|suggest|best|which|what|how)\b",
    re.I,
)
_UNSUPPORTED_RE = re.compile(r"\b(stock|crypto|weather|sports|recipe)\b", re.I)
_MEDICAL_ADVICE_RE = re.compile(r"\bmedical\b", re.I)
_MEDICAL_STUDY_CONTEXT_RE = re.compile(
    r"\b(student|studying|study|college|university|course|degree|mbbs|education|loan|admission|seat)\b",
    re.I,
)
_AMBIGUOUS_SINGLE_RE = re.compile(r"\s*(help|loan|card|account|payment|it|this)\W*", re.I)
_SENSITIVE_SECURITY_RE = re.compile(
    r"\b(otp|pin|password|blocked|stolen|rejected|fraud|unauthori[sz]ed)\b",
    re.I,
)
_PERSONAL_ACCOUNT_RE = re.compile(r"\b(my|why)\b", re.I)
_PERSONAL_TARGET_RE = re.compile(r"\b(account|loan|transaction|balance|statement)\b", re.I)
_EDU_LOAN_EXPLORATION_RE = re.compile(
    r"\b(education|student)\s+loan\b|\b(best|which|recommend|suggest|compare|suitable|eligible|options)\b",
    re.I,
)
_ACCOUNT_STATUS_RE = re.compile(
    r"\b(rejected|status|balance|statement|transaction|existing|disbursed|sanctioned|approved|declined|failed)\b",
    re.I,
)
_HIGH_RAG_RE = re.compile(
    r"\b(compare|comparison|difference|both|detailed|versus|vs)\b"
    r"|\bwhich\s+(bank|loan|one|is|id)\b.*\b(lowest|best|cheapest|better)\b"
    r"|\b(lowest|cheapest|best)\b.*\b(rate|interest|loan|bank)\b"
    r"|\b(recommend|suggest)\b.*\b(loan|bank)\b",
    re.I,
)
_LOW_DIRECT_RE = re.compile(r"\b(what is|define|meaning of|how does)\b", re.I)
_LOW_DIRECT_INSTITUTIONAL_RE = re.compile(r"\b(bank|our|current|rate|policy)\b", re.I)


def decide(q: str) -> Decision:
    if _GREETING_RE.fullmatch(q):
        return Decision(
            route="CONVERSATIONAL",
            complexity="low",
            risk="low",
            intent="greeting_or_acknowledgement",
            retrieval_required=False,
            reason="Simple conversational greeting or acknowledgement",
        )
    if _STUDENT_CONTEXT_RE.search(q) and not _POLICY_QUESTION_RE.search(q):
        return Decision(
            route="CONVERSATIONAL",
            complexity="low",
            risk="low",
            intent="student_context",
            retrieval_required=False,
            reason="Conversational student context statement",
        )
    if _UNSUPPORTED_RE.search(q) or (
        _MEDICAL_ADVICE_RE.search(q) and not _MEDICAL_STUDY_CONTEXT_RE.search(q)
    ):
        return Decision(
            route="ABSTAIN",
            complexity="unknown",
            risk="low",
            intent="unsupported",
            retrieval_required=False,
            reason="Topic is outside banking support scope",
        )
    if _AMBIGUOUS_SINGLE_RE.fullmatch(q):
        return Decision(
            route="ABSTAIN",
            complexity="ambiguous",
            risk="low",
            intent="unclear",
            retrieval_required=False,
            reason="Please clarify what you need help with",
        )
    if _SENSITIVE_SECURITY_RE.search(q) or (
        _PERSONAL_ACCOUNT_RE.search(q)
        and _PERSONAL_TARGET_RE.search(q)
        and (not _EDU_LOAN_EXPLORATION_RE.search(q) or _ACCOUNT_STATUS_RE.search(q))
    ):
        return Decision(
            route="SECURE_WORKFLOW",
            complexity="high",
            risk="high",
            intent="account_specific_or_sensitive",
            retrieval_required=False,
            reason="Requires authenticated secure workflow or safe handoff",
        )
    if _HIGH_RAG_RE.search(q):
        return Decision(
            route="HIGH_RAG",
            complexity="high",
            risk="medium",
            intent="policy_comparison",
            retrieval_required=True,
            reason="Multi-step or multi-document policy reasoning",
        )
    if _LOW_DIRECT_RE.search(q) and not _LOW_DIRECT_INSTITUTIONAL_RE.search(q):
        return Decision(
            route="LOW_DIRECT",
            complexity="low",
            risk="low",
            intent="general_education",
            retrieval_required=False,
            reason="General banking terminology",
        )
    return Decision(
        route="LOW_RAG",
        complexity="medium",
        risk="low",
        intent="institutional_policy",
        retrieval_required=True,
        reason="Institutional information should be grounded in approved documents",
    )
