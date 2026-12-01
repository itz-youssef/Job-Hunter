"""Keep upstream parsing, tailoring and retry logic; route completion calls
through Secret J's existing Groq key and shared atomic provider ledger."""
import os
from urllib.parse import urlsplit
import httpx
from app.secretj_context import require_account, sign_assertion

async def complete_via_secretj(**kwargs):
    origin = os.getenv("SECRETJ_DUCK_PROVIDER_ORIGIN", "")
    parsed = urlsplit(origin)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        raise RuntimeError("Secret J provider gateway is not configured")
    max_tokens = kwargs.get("max_completion_tokens", kwargs.get("max_tokens"))
    if not isinstance(max_tokens, int):
        raise ValueError("Missing completion token limit")
    payload = {"messages": kwargs["messages"], "max_completion_tokens": max_tokens}
    for field in ("temperature", "response_format"):
        if field in kwargs:
            payload[field] = kwargs[field]
    token = sign_assertion(require_account(), purpose="llm")
    timeout = kwargs.get("timeout", 90)
    timeout = min(90, float(timeout)) if isinstance(timeout, (int, float)) else 90
    async with httpx.AsyncClient(timeout=max(1, timeout), trust_env=False, follow_redirects=False) as client:
        response = await client.post(origin.rstrip("/") + "/api/secretj-duck-provider", json=payload, headers={"x-secretj-duck-llm": token})
        if response.status_code != 200:
            raise ValueError("Secret J shared AI capacity unavailable (" + str(response.status_code) + ")")
        from litellm import ModelResponse
        return ModelResponse(**response.json())
