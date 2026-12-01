"""Secret J integration: verified account context, never a browser-selected tenant.

The original standalone mode remains unchanged. In integrated mode the edge
must authenticate each request and attach a short-lived signed assertion.
"""
import base64
import hashlib
import hmac
import json
import os
import time
import uuid
from contextvars import ContextVar

ENABLED = os.getenv("SECRETJ_DUCK_TENANT_MODE") == "true"
ACCOUNT = ContextVar("secretj_duck_account", default=None)
HEADER = "x-secretj-duck-account"

def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")

def _decode(value: str) -> bytes:
    return base64.b64decode(value + "=" * (-len(value) % 4), altchars=b"-_", validate=True)

def account_id(value: str) -> str:
    canonical = str(uuid.UUID(value))
    if canonical != value:
        raise ValueError("Noncanonical account ID")
    return canonical

def schema_for(value: str) -> str:
    return "duck_" + uuid.UUID(account_id(value)).hex

def require_account() -> str:
    value = ACCOUNT.get()
    if value is None:
        raise RuntimeError("No authenticated Secret J account context")
    return value

def scoped_key(value: str) -> str:
    return require_account() + ":" + value if ENABLED else value

def signing_secret() -> bytes:
    value = os.getenv("SECRETJ_DUCK_SIGNING_SECRET", "")
    if len(value) < 32:
        raise RuntimeError("Duck account signing secret is not configured")
    return value.encode()

def sign_assertion(owner: str, purpose: str = "render", now: int | None = None) -> str:
    now = int(time.time()) if now is None else now
    payload = {"aud": "secretj-duck-v1", "sub": account_id(owner), "purpose": purpose, "iat": now, "exp": now + 120}
    raw = _b64(json.dumps(payload, separators=(",", ":")).encode())
    return raw + "." + _b64(hmac.digest(signing_secret(), raw.encode(), "sha256"))

def verify_assertion(token: str, now: int | None = None) -> dict | None:
    if not isinstance(token, str) or len(token) > 1024:
        return None
    now = int(time.time()) if now is None else now
    try:
        raw, signature = token.split(".")
        expected = hmac.digest(signing_secret(), raw.encode(), "sha256")
        if not hmac.compare_digest(_decode(signature), expected):
            return None
        p = json.loads(_decode(raw))
        if p["aud"] != "secretj-duck-v1" or p["purpose"] not in ("member", "render"):
            return None
        account_id(p["sub"])
        if type(p["iat"]) is not int or type(p["exp"]) is not int:
            return None
        if not (now - 120 <= p["iat"] <= now + 5 and now < p["exp"] <= p["iat"] + 120):
            return None
        return p
    except (ValueError, TypeError, KeyError, RuntimeError):
        return None

def renderer_headers() -> dict[str, str]:
    return {HEADER: sign_assertion(require_account())} if ENABLED else {}
