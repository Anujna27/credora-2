from pydantic import BaseModel,Field
from typing import Any
class ChatRequest(BaseModel): query:str=Field(min_length=1,max_length=2000); session_id:str="default"
class Source(BaseModel):
    document_id: str
    document_name: str
    page_number: int | None = None
    chunk_id: str | None = None
    version: str = "1"
    institution: str | None = None
    product_name: str | None = None
    source_url: str | None = None
    effective_date: str | None = None
    last_verified_date: str | None = None
class ChatResponse(BaseModel):
    answer: str
    route: str
    cached: bool = False
    confidence: float = 0
    sources: list[Source] = []
    status: str = "success"
    session_id: str | None = None
    technical: dict[str, Any] = {}
class Decision(BaseModel): route:str; complexity:str; risk:str; intent:str; retrieval_required:bool; reason:str
class FAQRequest(BaseModel): question:str; answer:str; source:str="Approved FAQ"; document_id:str="faq"; version:str="1"
