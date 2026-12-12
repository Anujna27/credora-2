import asyncio
import os
import httpx
from .core.config import settings

_TIMEOUT = httpx.Timeout(connect=10.0, read=30.0, write=10.0, pool=10.0)
_TRANSIENT_STATUSES = {429, 500, 502, 503, 504}


class _TransientProviderError(RuntimeError):
    pass


async def _httpx_gemini(
    model: str,
    messages: list[dict[str, str]],
    api_key: str,
) -> str:
    gem_model = model.split("/", 1)[1] if "/" in model else model
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{gem_model}:generateContent?key={api_key}"
    )
    system_parts = [m["content"] for m in messages if m["role"] == "system"]
    user_parts = [m["content"] for m in messages if m["role"] != "system"]
    payload: dict = {
        "contents": [{"role": "user", "parts": [{"text": "\n\n".join(user_parts)}]}]
    }
    if system_parts:
        payload["systemInstruction"] = {
            "parts": [{"text": "\n".join(system_parts)}]
        }

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code in _TRANSIENT_STATUSES:
                raise _TransientProviderError(
                    f"Gemini API HTTP {resp.status_code} transient error"
                )
            resp.raise_for_status()
            data = resp.json()
    except _TransientProviderError:
        raise
    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Gemini API HTTP {exc.response.status_code} error"
        ) from exc
    except (httpx.ReadTimeout, httpx.ConnectTimeout) as exc:
        raise _TransientProviderError(
            f"Gemini API timeout: {type(exc).__name__}"
        ) from exc
    except httpx.RequestError as exc:
        raise RuntimeError(
            f"Gemini API request failed: {type(exc).__name__}"
        ) from exc

    candidates = data.get("candidates") or []
    if not candidates:
        block_reason = (data.get("promptFeedback") or {}).get("blockReason")
        if block_reason:
            raise RuntimeError(f"Gemini blocked prompt ({block_reason})")
        raise RuntimeError("Gemini returned no candidates")

    first = candidates[0]
    if first.get("finishReason") == "SAFETY":
        raise RuntimeError("Gemini response blocked by safety filter")

    parts = (first.get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if not text:
        raise RuntimeError("Gemini returned an empty response")
    return text


async def _httpx_groq(
    model: str,
    messages: list[dict[str, str]],
    api_key: str,
) -> str:
    groq_model = model.split("/", 1)[1] if "/" in model else model
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={"model": groq_model, "messages": messages},
            )
            if resp.status_code in _TRANSIENT_STATUSES:
                raise _TransientProviderError(
                    f"Groq API HTTP {resp.status_code} transient error"
                )
            resp.raise_for_status()
            data = resp.json()
    except _TransientProviderError:
        raise
    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Groq API HTTP {exc.response.status_code} error"
        ) from exc
    except (httpx.ReadTimeout, httpx.ConnectTimeout) as exc:
        raise _TransientProviderError(
            f"Groq API timeout: {type(exc).__name__}"
        ) from exc
    except httpx.RequestError as exc:
        raise RuntimeError(
            f"Groq API request failed: {type(exc).__name__}"
        ) from exc

    text = (data.get("choices") or [{}])[0].get("message", {}).get("content", "")
    if not text.strip():
        raise RuntimeError("Groq returned an empty response")
    return text.strip()


async def _call_with_single_retry(fn, model: str, messages: list[dict[str, str]], api_key: str) -> str:
    try:
        return await fn(model, messages, api_key)
    except _TransientProviderError:
        await asyncio.sleep(1.0)
        return await fn(model, messages, api_key)


async def generate(
    prompt: str,
    route: str,
    system_prompt: str | None = None,
) -> tuple[str, str]:
    gem_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY")
    groq_key = settings.groq_api_key or os.getenv("GROQ_API_KEY")
    gem_model = os.getenv("LOW_LLM_MODEL") or settings.low_llm_model
    groq_model = os.getenv("HIGH_LLM_MODEL") or settings.high_llm_model

    messages: list[dict[str, str]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    # Build ordered provider chain:
    # - LOW_* routes: Gemini primary, Groq fallback (if configured)
    # - HIGH_* routes: Groq primary (if configured), Gemini primary/fallback
    providers: list[tuple[str, object, str]] = []
    if route.startswith("LOW"):
        if gem_key:
            providers.append((gem_model, _httpx_gemini, gem_key))
        if groq_key:
            providers.append((groq_model, _httpx_groq, groq_key))
    else:
        if groq_key:
            providers.append((groq_model, _httpx_groq, groq_key))
        if gem_key:
            providers.append((gem_model, _httpx_gemini, gem_key))

    if not providers:
        raise RuntimeError(
            "Live LLM credentials are not configured; unable to generate an answer"
        )

    errors: list[str] = []
    for model_name, fn, key in providers:
        try:
            text = await _call_with_single_retry(fn, model_name, messages, key)
            return text, model_name
        except Exception as exc:
            errors.append(f"{model_name}: {exc}")

    raise RuntimeError("All configured LLM providers failed: " + "; ".join(errors))
