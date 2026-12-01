"""ASGI account boundary for the vendored upstream backend.

Integrated mode intentionally fails closed. Global admin/config operations and
the upstream single-user queue are blocked until their multi-tenant adapters
are implemented. Standalone upstream mode retains the original behavior.
"""
from starlette.datastructures import Headers
from starlette.responses import JSONResponse
from app.secretj_context import ACCOUNT, HEADER, verify_assertion, schema_for
from app.database import Database, tenant_db
from app.config import settings

READ_CONFIG = {"/api/v1/config/features", "/api/v1/config/language", "/api/v1/config/prompts", "/api/v1/config/feature-prompts"}
DOCUMENT_PREFIXES = ("/api/v1/resumes", "/api/v1/jobs", "/api/v1/ats", "/api/v1/writing", "/api/v1/enrichment", "/api/v1/resume-wizard")
def under(path, prefix):
    return path == prefix or path.startswith(prefix + "/")

def allowed(path: str, method: str, purpose: str) -> bool:
    if purpose == "render":
        return method == "GET" and (path == "/api/v1/resumes" or under(path, "/api/v1/resumes/render-drafts"))
    if path in READ_CONFIG:
        return method == "GET"
    if path == "/api/v1/status":
        return method == "GET"
    if under(path, "/api/v1/jobs/queue"):
        return False
    # Application tracker is Secret J's existing account-scoped tracker.
    return method in {"GET", "POST", "PUT", "PATCH", "DELETE"} and any(under(path, p) for p in DOCUMENT_PREFIXES)

class SecretJAccountMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            return await self.app(scope, receive, send)
        if scope["type"] != "http":
            if scope["type"] == "websocket":
                await send({"type": "websocket.close", "code": 1008})
            return
        path, method = scope["path"], scope["method"]
        if path == "/api/v1/health" and method == "GET":
            return await self.app(scope, receive, send)
        assertion = verify_assertion(Headers(scope=scope).get(HEADER, ""))
        if not assertion:
            return await JSONResponse({"detail": "Sign in to Secret J"}, status_code=401)(scope, receive, send)
        if not allowed(path, method, assertion["purpose"]):
            return await JSONResponse({"detail": "Not available in the integrated workspace"}, status_code=403)(scope, receive, send)
        if not settings.database_url or not settings.database_schema == "duck_integration":
            return await JSONResponse({"detail": "Duck storage is not configured"}, status_code=503)(scope, receive, send)
        account = ACCOUNT.set(assertion["sub"])
        # Each request owns its own Database facade and dedicated schema; no default
        # public schema, global document store, or browser-supplied schema selector.
        storage = Database(url=settings.database_url, schema=schema_for(assertion["sub"]))
        token = tenant_db.set(storage)
        try:
            await self.app(scope, receive, send)
        finally:
            try:
                await storage.close()
            finally:
                tenant_db.reset(token)
                ACCOUNT.reset(account)
