import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parents[1]))
import pytest
from app.decision_engine import decide
from app.embeddings import embed,cosine
def test_embedding_similarity():
    try:
        a,b,c=embed('reset ATM PIN'),embed('forgot debit card PIN'),embed('weather forecast')
    except RuntimeError as exc:
        pytest.skip(f"real Sentence Transformer unavailable in this environment: {exc}")
    assert cosine(a,b)>cosine(a,c)
@pytest.mark.parametrize('q,route',[('hi','CONVERSATIONAL'),('hello','CONVERSATIONAL'),('good morning','CONVERSATIONAL'),('thank you','CONVERSATIONAL'),('What is NEFT?','LOW_DIRECT'),('What are SBI education loan policies?','LOW_RAG'),('What are the current SBI education loan rates?','LOW_RAG'),('Which bank has the lowest education loan interest rate?','HIGH_RAG'),('Compare SBI and Canara Bank education loans.','HIGH_RAG'),('Which is better for studying abroad?','HIGH_RAG'),('Compare education loan options across banks.','HIGH_RAG'),('Compare NEFT and RTGS','HIGH_RAG'),('Why was my loan rejected?','SECURE_WORKFLOW'),('What is the weather?','ABSTAIN'),('help','ABSTAIN')])
def test_routes(q,route): assert decide(q).route==route
