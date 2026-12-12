import re
from .models.schemas import Decision
def decide(q):
    if re.fullmatch(
        r"\s*(hi|hello|hey|good morning|good afternoon|good evening|how are you|thank you|thanks|bye|goodbye)[!.\s?]*",
        q,
        re.I,
    ):
        return Decision(
            route="CONVERSATIONAL",
            complexity="low",
            risk="low",
            intent="greeting_or_acknowledgement",
            retrieval_required=False,
            reason="Simple conversational greeting or acknowledgement",
        )
    if re.search(
        r"\b(i'?m|i am)\s+(a\s+)?(student|studying|planning to study|applying for)\b",
        q,
        re.I,
    ) and not re.search(r"\b(rate|interest|fee|compare|policy|scheme|loan)\b", q, re.I):
        return Decision(
            route="CONVERSATIONAL",
            complexity="low",
            risk="low",
            intent="student_context",
            retrieval_required=False,
            reason="Conversational student context statement",
        )
    if re.search(r"\b(stock|crypto|weather|sports|recipe|medical)\b",q,re.I): return Decision(route="ABSTAIN",complexity="unknown",risk="low",intent="unsupported",retrieval_required=False,reason="Topic is outside banking support scope")
    if re.fullmatch(r"\s*(help|loan|card|account|payment|it|this)\W*",q,re.I): return Decision(route="ABSTAIN",complexity="ambiguous",risk="low",intent="unclear",retrieval_required=False,reason="Please clarify what you need help with")
    if re.search(r"\b(otp|pin|password|blocked|stolen|rejected|fraud|unauthori[sz]ed)\b",q,re.I) or re.search(r"\b(my|why)\b",q,re.I) and re.search(r"\b(account|loan|transaction|balance|statement)\b",q,re.I): return Decision(route="SECURE_WORKFLOW",complexity="high",risk="high",intent="account_specific_or_sensitive",retrieval_required=False,reason="Requires authenticated secure workflow or safe handoff")
    if re.search(r"\b(compare|difference|both|detailed|versus|vs)\b",q,re.I) or re.search(r"\b(which\s+(bank|loan|one|is)\b.*\b(lowest|best|cheapest|better)\b|\b(lowest|cheapest|best)\b.*\b(rate|interest|loan|bank)\b)",q,re.I): return Decision(route="HIGH_RAG",complexity="high",risk="medium",intent="policy_comparison",retrieval_required=True,reason="Multi-step or multi-document policy reasoning")
    if re.search(r"\b(what is|define|meaning of|how does)\b",q,re.I) and not re.search(r"\b(bank|our|current|rate|policy)\b",q,re.I): return Decision(route="LOW_DIRECT",complexity="low",risk="low",intent="general_education",retrieval_required=False,reason="General banking terminology")
    return Decision(route="LOW_RAG",complexity="medium",risk="low",intent="institutional_policy",retrieval_required=True,reason="Institutional information should be grounded in approved documents")
