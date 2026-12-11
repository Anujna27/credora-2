import os
import httpx
from .core.config import settings


async def _httpx_gemini(
    model: str,
    messages: list[dict[str, str]],
    api_key: str,
    timeout: float = 30.0,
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
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Gemini API HTTP {exc.response.status_code} error"
        ) from exc
    except httpx.RequestError as exc:
        raise RuntimeError(f"Gemini API request failed: {type(exc).__name__}") from exc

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
    timeout: float = 30.0,
) -> str:
    groq_model = model.split("/", 1)[1] if "/" in model else model
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": groq_model, "messages": messages},
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"] or ""


async def generate(
    prompt: str,
    route: str,
    system_prompt: str | None = None,
) -> tuple[str, str]:
    is_low = route.startswith("LOW")
    api_key = (
        (settings.gemini_api_key or os.getenv("GEMINI_API_KEY"))
        if is_low
        else (settings.groq_api_key or os.getenv("GROQ_API_KEY"))
    )
    if not api_key:
        raise RuntimeError(
            "Live LLM credentials are not configured; unable to generate an answer"
        )

    model = (
        (os.getenv("LOW_LLM_MODEL") or settings.low_llm_model)
        if is_low
        else (os.getenv("HIGH_LLM_MODEL") or settings.high_llm_model)
    )
    messages: list[dict[str, str]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    if model.startswith("gemini/"):
        text = await _httpx_gemini(model, messages, api_key, timeout=30.0)
        return text, model

    try:
        from litellm import acompletion

        r = await acompletion(
            model=model,
            messages=messages,
            api_key=api_key,
            timeout=30,
        )
        return r.choices[0].message.content or "", model
    except (ImportError, OSError):
        if model.startswith("groq/"):
            text = await _httpx_groq(model, messages, api_key, timeout=30.0)
            return text, model
        raise RuntimeError(f"Unsupported provider model '{model}' without LiteLLM")
