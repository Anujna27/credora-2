from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from ..core.security import current_user, require_staff
from ..rag.ingestion import ingest_pdf
from ..stores import store

router = APIRouter()


@router.get("/documents")
async def list_docs(user=Depends(current_user)):
    return await store.list_documents(user)


@router.post("/documents/upload")
async def upload(
    file: UploadFile = File(...),
    document_id: str | None = Form(default=None),
    category: str = Form(default="banking"),
    access_level: str = Form(default="PUBLIC"),
    tenant_id: str = Form(default="public"),
    owner_id: str = Form(default="public"),
    version: str = Form(default="1"),
    effective_date: str | None = Form(default=None),
    user=Depends(current_user),
):
    require_staff(user)
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "PDF upload required for ingestion")
    try:
        result = await ingest_pdf(
            content=await file.read(),
            filename=file.filename,
            document_id=document_id,
            category=category,
            access_level=access_level,
            tenant_id=tenant_id,
            owner_id=owner_id,
            version=version,
            effective_date=effective_date,
        )
        return {"status": "processed", **result}
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc


@router.delete("/documents/{document_id}")
async def delete_document(document_id: str, user=Depends(current_user)):
    require_staff(user)
    await store.invalidate(document_id)
    return {"status": "deleted", "document_id": document_id}
