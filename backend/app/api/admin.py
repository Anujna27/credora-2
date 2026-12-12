import hashlib
from datetime import date

import httpx
from fastapi import APIRouter, Depends

from ..core.security import current_user, require_staff
from ..db import list_source_audits, record_source_audit
from ..models.schemas import FAQRequest
from ..services.official_sources import OFFICIAL_SOURCES
from ..stores import store

router = APIRouter()


@router.post("/admin/faqs")
async def add_faq(req: FAQRequest, user=Depends(current_user)):
    require_staff(user)
    await store.add_faq(req.model_dump())
    return {"status": "created"}


@router.post("/admin/cache/invalidate")
async def invalidate(document_id: str, user=Depends(current_user)):
    require_staff(user)
    await store.invalidate(document_id)
    return {"status": "invalidated"}


@router.post("/admin/sources/refresh")
async def refresh_official_sources(user=Depends(current_user)):
    require_staff(user)
    today = str(date.today())
    results = []

    async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
        for src in OFFICIAL_SOURCES:
            url = src.get("source_url") or ""
            doc_id = src["document_id"]
            inst = src.get("institution", "")
            ver = str(src.get("version", "1"))
            if not url:
                continue
            try:
                resp = await client.get(url)
                if resp.status_code >= 400:
                    record_source_audit(
                        doc_id, inst, url, ver, "", "unavailable",
                        f"HTTP {resp.status_code}; preserved existing indexed data",
                    )
                    results.append({"document_id": doc_id, "institution": inst, "status": "unavailable", "http_status": resp.status_code})
                    continue

                content_hash = hashlib.sha256(resp.text[:5000].encode("utf-8", errors="ignore")).hexdigest()[:16]
                updated = {**src, "last_verified_date": today}
                await store.add_docs([updated])
                record_source_audit(doc_id, inst, url, ver, content_hash, "verified", f"HTTP {resp.status_code}")
                results.append({"document_id": doc_id, "institution": inst, "status": "verified", "last_verified_date": today})
            except Exception as exc:
                record_source_audit(
                    doc_id, inst, url, ver, "", "unavailable",
                    f"{type(exc).__name__}; preserved existing indexed data",
                )
                results.append({"document_id": doc_id, "institution": inst, "status": "unavailable", "error": type(exc).__name__})

    return {"status": "completed", "checked": len(results), "results": results}


@router.get("/admin/sources/audit")
async def source_audit(user=Depends(current_user)):
    require_staff(user)
    return {"audits": list_source_audits()}
