import io
import logging
from datetime import date
from pathlib import Path
from uuid import uuid4

from ..core.config import settings
from ..stores import store

logger = logging.getLogger(__name__)
VALID_ACCESS_LEVELS = {"PUBLIC", "CUSTOMER", "INTERNAL"}
MIN_PAGE_TEXT_CHARS = 15


def _chunks(text: str, size: int | None = None, overlap: int | None = None) -> list[str]:
    """Split text into overlapping word chunks sized for all-MiniLM-L6-v2."""
    chunk_size = size or settings.chunk_size_words
    chunk_overlap = overlap if overlap is not None else settings.chunk_overlap_words
    words = text.split()
    if not words:
        return []
    out: list[str] = []
    start = 0
    while start < len(words):
        end = min(len(words), start + chunk_size)
        out.append(" ".join(words[start:end]))
        if end == len(words):
            break
        start = max(start + 1, end - chunk_overlap)
    return out


def _ocr_page(page) -> str:
    """Render a PyMuPDF page to an image and run Tesseract OCR."""
    from PIL import Image
    import pytesseract

    pix = page.get_pixmap(dpi=200)
    img = Image.open(io.BytesIO(pix.tobytes("png")))
    raw = pytesseract.image_to_string(img)
    return " ".join(raw.split())


async def ingest_pdf(
    content: bytes,
    filename: str,
    document_id: str | None = None,
    category: str = "banking",
    access_level: str = "PUBLIC",
    tenant_id: str = "public",
    owner_id: str = "public",
    version: str = "1",
    effective_date: str | None = None,
) -> dict:
    safe_name = Path(filename).name
    if not safe_name.lower().endswith(".pdf"):
        raise ValueError("Only PDF documents are accepted")
    if not content:
        raise ValueError("Uploaded PDF file is empty")
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise ValueError(f"File exceeds {settings.max_upload_mb} MB limit")

    norm_access = access_level.strip().upper()
    if norm_access not in VALID_ACCESS_LEVELS:
        raise ValueError(
            f"Invalid access_level '{access_level}'. Must be one of {sorted(VALID_ACCESS_LEVELS)}"
        )

    try:
        import pymupdf
        pdf = pymupdf.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"PDF extraction failed: {exc}") from exc

    if getattr(pdf, "is_encrypted", False):
        pdf.close()
        raise ValueError("Encrypted PDFs are not supported")

    page_count = len(pdf)
    if page_count == 0:
        pdf.close()
        raise ValueError("PDF contains no pages")

    doc_id = (
        document_id.strip()
        if document_id and document_id.strip()
        else f"DOC_{uuid4().hex[:12]}"
    )
    eff_date = effective_date or str(date.today())

    records: list[dict] = []
    ocr_pages = 0
    ocr_errors: list[str] = []

    try:
        for page_index, page in enumerate(pdf):
            page_num = page_index + 1
            text = " ".join(page.get_text("text").split())
            if len(text) >= MIN_PAGE_TEXT_CHARS:
                logger.info("PDF %s page %d: extracted via text", safe_name, page_num)
            else:
                try:
                    ocr_text = _ocr_page(page)
                    if len(ocr_text) >= MIN_PAGE_TEXT_CHARS:
                        text = ocr_text
                        ocr_pages += 1
                        logger.info("PDF %s page %d: extracted via OCR", safe_name, page_num)
                    else:
                        text = ""
                        logger.info("PDF %s page %d: empty after OCR", safe_name, page_num)
                except Exception as exc:
                    text = ""
                    ocr_errors.append(f"p.{page_num}: {type(exc).__name__}")
                    logger.warning("PDF %s page %d OCR failed: %s", safe_name, page_num, exc)

            for chunk_index, chunk in enumerate(_chunks(text)):
                if not chunk:
                    continue
                records.append(
                    {
                        "document_id": doc_id,
                        "document_name": safe_name,
                        "chunk_id": f"{doc_id}_P{page_num}_C{chunk_index + 1}",
                        "page_number": page_num,
                        "category": category,
                        "version": version,
                        "effective_date": eff_date,
                        "access_level": norm_access,
                        "tenant_id": tenant_id,
                        "owner_id": owner_id,
                        "text": chunk,
                    }
                )
    finally:
        pdf.close()

    if not records:
        detail = f" (OCR errors: {', '.join(ocr_errors)})" if ocr_errors else ""
        raise ValueError(f"No extractable text found in PDF{detail}")

    await store.invalidate(doc_id)

    root = Path(settings.document_storage_path)
    root.mkdir(parents=True, exist_ok=True)
    (root / f"{doc_id}.pdf").write_bytes(content)

    await store.add_docs(records)

    return {
        "document_id": doc_id,
        "document_name": safe_name,
        "chunks": len(records),
        "pages": page_count,
        "ocr_pages": ocr_pages,
        "version": version,
        "access_level": norm_access,
        "storage_backend": store.backend_mode,
    }
