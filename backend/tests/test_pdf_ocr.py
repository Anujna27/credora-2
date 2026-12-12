import sys
from pathlib import Path
from unittest.mock import patch

import pymupdf
import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))

from app.core.config import settings
from app.rag.ingestion import ingest_pdf
from app.stores import store


def _make_pdf(pages: list[str | None]) -> bytes:
    """Create a PDF where str entries are text pages and None entries are blank/image-like pages."""
    doc = pymupdf.open()
    for content in pages:
        page = doc.new_page(width=400, height=400)
        if content:
            page.insert_text((50, 80), content, fontsize=12)
    data = doc.tobytes()
    doc.close()
    return data


@pytest.fixture
def isolated_store(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "document_storage_path", str(tmp_path / "docs"))
    monkeypatch.setattr("app.stores.embed", lambda t: [0.1] * settings.embedding_dim)
    monkeypatch.setattr("app.stores.embed_many", lambda ts: [[0.1] * settings.embedding_dim for _ in ts])
    store.redis = None
    store.redis_available = False
    store.docs = []
    return store


@pytest.mark.anyio
async def test_normal_text_pdf_skips_ocr(isolated_store):
    pdf_bytes = _make_pdf(["Credora banking policy page one with sufficient text."])
    with patch("app.rag.ingestion._ocr_page") as mock_ocr:
        res = await ingest_pdf(pdf_bytes, "normal.pdf", document_id="PDF_TEXT")
    assert not mock_ocr.called
    assert res["pages"] == 1
    assert res["ocr_pages"] == 0
    assert res["chunks"] >= 1


@pytest.mark.anyio
async def test_scanned_image_pdf_uses_ocr_fallback(isolated_store):
    pdf_bytes = _make_pdf([None])
    with patch("app.rag.ingestion._ocr_page", return_value="Scanned IBA education loan policy details on page one."):
        res = await ingest_pdf(pdf_bytes, "iba.pdf", document_id="PDF_OCR")
    assert res["pages"] == 1
    assert res["ocr_pages"] == 1
    assert res["chunks"] >= 1
    assert isolated_store.docs[0]["page_number"] == 1


@pytest.mark.anyio
async def test_mixed_text_and_scanned_pdf_preserves_pages(isolated_store):
    pdf_bytes = _make_pdf(["Page one selectable text for banking policy.", None])
    with patch("app.rag.ingestion._ocr_page", return_value="Page two scanned OCR text for loan repayment.") as mock_ocr:
        res = await ingest_pdf(pdf_bytes, "mixed.pdf", document_id="PDF_MIX")
    assert mock_ocr.call_count == 1
    assert res["pages"] == 2
    assert res["ocr_pages"] == 1
    assert {d["page_number"] for d in isolated_store.docs} == {1, 2}


@pytest.mark.anyio
async def test_empty_pdf_and_ocr_failure_raise_value_error(isolated_store):
    pdf_bytes = _make_pdf([None])
    with patch("app.rag.ingestion._ocr_page", return_value="   "):
        with pytest.raises(ValueError, match="No extractable text found"):
            await ingest_pdf(pdf_bytes, "empty.pdf")

    with patch("app.rag.ingestion._ocr_page", side_effect=RuntimeError("tesseract missing")):
        with pytest.raises(ValueError, match="No extractable text found"):
            await ingest_pdf(pdf_bytes, "broken_ocr.pdf")
