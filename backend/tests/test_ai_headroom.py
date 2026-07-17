import sys
from pathlib import Path
from unittest.mock import patch

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import config
from app.services.ai_interview import AIInterviewService


class FakeResponse:
    def raise_for_status(self):
        return None

    def json(self):
        return {"choices": [{"message": {"content": "{}"}}]}


class FakeAsyncClient:
    def __init__(self, *args, **kwargs):
        self.request_url = None
        self.request_headers = None
        self.request_json = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, headers=None, json=None):
        self.request_url = url
        self.request_headers = headers
        self.request_json = json
        return FakeResponse()


@pytest.mark.asyncio
async def test_call_llm_uses_headroom_proxy_when_enabled(monkeypatch):
    monkeypatch.setattr(config.settings, "HEADROOM_ENABLED", True, raising=False)
    monkeypatch.setattr(config.settings, "HEADROOM_PROXY_BASE_URL", "http://127.0.0.1:8787", raising=False)
    monkeypatch.setattr(config.settings, "HEADROOM_API_KEY", "headroom-secret", raising=False)
    monkeypatch.setattr(config.settings, "NVIDIA_NIM_API_KEY", "nvapi-test", raising=False)

    client = FakeAsyncClient()

    with patch("app.services.ai_interview.httpx.AsyncClient", lambda *args, **kwargs: client):
        service = AIInterviewService()
        result = await service._call_llm([{"role": "user", "content": "hi"}], temperature=0.1)

    assert result == {}
    assert client.request_url == "http://127.0.0.1:8787/v1/chat/completions"
    assert client.request_headers["Authorization"] == "Bearer headroom-secret"
    assert client.request_json["model"] == "meta/llama-3.1-8b-instruct"
