import importlib.util
import os
import unittest
from pathlib import Path

P = Path(__file__).resolve().parents[1] / "products/duck/resume-matcher/apps/backend/app/secretj_context.py"
os.environ["SECRETJ_DUCK_SIGNING_SECRET"] = "test-signing-secret-" * 4
os.environ["SECRETJ_DUCK_TENANT_MODE"] = "true"
spec = importlib.util.spec_from_file_location("duck_context_test", P)
ctx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ctx)

A = "e07bb2d6-a213-45d0-ab23-e5051967a616"
B = "fdc01d09-20e9-466f-bf8b-afdca97fec01"

class TenantContextTest(unittest.TestCase):
    def test_verified_assertion(self):
        token = ctx.sign_assertion(A, purpose="member", now=1000)
        self.assertEqual(ctx.verify_assertion(token, now=1001)["sub"], A)
        self.assertIsNone(ctx.verify_assertion(token + "x", now=1001))
        self.assertIsNone(ctx.verify_assertion(token, now=1120))
        self.assertIsNone(ctx.verify_assertion(token, now=900))
    def test_scoped_keys_and_fail_closed(self):
        self.assertNotEqual(ctx.schema_for(A), ctx.schema_for(B))
        with self.assertRaises(RuntimeError):
            ctx.scoped_key("same-id")
        token = ctx.ACCOUNT.set(A)
        try:
            left = ctx.scoped_key("same-id")
        finally:
            ctx.ACCOUNT.reset(token)
        token = ctx.ACCOUNT.set(B)
        try:
            self.assertNotEqual(left, ctx.scoped_key("same-id"))
        finally:
            ctx.ACCOUNT.reset(token)
    def test_render_token_has_render_only_purpose(self):
        token = ctx.ACCOUNT.set(A)
        try:
            headers = ctx.renderer_headers()
            self.assertEqual(ctx.verify_assertion(headers[ctx.HEADER])["purpose"], "render")
        finally:
            ctx.ACCOUNT.reset(token)

if __name__ == "__main__":
    unittest.main()
