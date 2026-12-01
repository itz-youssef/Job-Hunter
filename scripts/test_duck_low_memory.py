"""Run against the actual built native Docker image, without external calls."""
import asyncio
import sys
from unittest.mock import AsyncMock, patch

from app import llm
from app import secretj_provider


async def main():
    assert llm.SECRETJ_TENANT_MODE
    assert "litellm" not in sys.modules, "unexpected heavyweight startup import"
    config = llm.get_llm_config()
    model = llm.get_model_name(config)
    assert model == "groq/openai/gpt-oss-120b"
    assert llm.get_safe_max_tokens(model, 8192, config) == 8192
    assert llm.get_safe_max_tokens(model, 65536, config) == 32768
    assert llm._supports_json_mode(model)
    assert llm._supports_temperature(model, 0.1, "low")
    envelope = secretj_provider.gateway_response({
        "model": "openai/gpt-oss-120b",
        "choices": [{"message": {"content": '{"result":"synthetic"}', "reasoning_content": "not final"}, "finish_reason": "stop"}],
        "usage": {"total_tokens": 20},
    })
    with patch.object(secretj_provider, "complete_via_secretj", new=AsyncMock(return_value=envelope)) as complete:
        result = await llm.complete_json("Synthetic test", schema_type="keywords", max_tokens=8192)
        assert result == {"result": "synthetic"}
        kwargs = complete.await_args.kwargs
        assert kwargs["max_tokens"] == 8192
        assert kwargs["response_format"] == {"type": "json_object"}
        assert kwargs["reasoning_effort"] == "low"
        assert await llm.complete("Synthetic test") == '{"result":"synthetic"}'
    assert "litellm" not in sys.modules, "gateway completion imported multi-provider registry"
    print("Native gateway completion preserves JSON/text behavior without LiteLLM import")


if __name__ == "__main__":
    asyncio.run(main())
