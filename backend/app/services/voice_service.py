"""
Voice Service — Deepgram STT + ElevenLabs TTS.

Handles speech-to-text transcription (candidate voice → text)
and text-to-speech synthesis (AI interviewer → audio).
"""

import base64
from typing import Optional

import httpx

from app.core.config import settings


class VoiceService:
    """Integrates Deepgram (STT) and ElevenLabs (TTS) for voice interviews."""

    def __init__(self):
        self.deepgram_key = settings.DEEPGRAM_API_KEY
        self.elevenlabs_key = settings.ELEVENLABS_API_KEY
        self.elevenlabs_voice_id = settings.ELEVENLABS_VOICE_ID

    async def transcribe_audio(self, audio_bytes: bytes, mime_type: str = "audio/webm") -> str:
        """
        Transcribe audio using Deepgram.

        Args:
            audio_bytes: Raw audio bytes from the browser MediaRecorder.
            mime_type: MIME type of the audio (default: audio/webm from browser).

        Returns:
            Transcribed text string.
        """
        if not self.deepgram_key:
            raise RuntimeError("Deepgram API key is not configured")

        url = "https://api.deepgram.com/v1/listen"
        headers = {
            "Authorization": f"Token {self.deepgram_key}",
            "Content-Type": mime_type,
        }
        params = {
            "model": "nova-2",
            "language": "en",
            "smart_format": "true",
            "punctuate": "true",
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers=headers,
                    params=params,
                    content=audio_bytes,
                )
            response.raise_for_status()
            data = response.json()

            # Extract transcript from Deepgram response
            channels = data.get("results", {}).get("channels", [])
            if channels:
                alternatives = channels[0].get("alternatives", [])
                if alternatives:
                    return alternatives[0].get("transcript", "")

            return ""
        except httpx.HTTPStatusError as e:
            print(f"Deepgram API error: {e.response.status_code} - {e.response.text}")
            raise
        except Exception as e:
            print(f"Deepgram unexpected error: {e}")
            raise

    async def synthesize_speech(self, text: str) -> bytes:
        """
        Convert text to speech using ElevenLabs.

        Args:
            text: The text to convert to speech.

        Returns:
            Audio bytes (mp3 format).
        """
        if not self.elevenlabs_key:
            raise RuntimeError("ElevenLabs API key is not configured")

        url = f"https://api.elevenlabs.io/v1/text-to-speech/{self.elevenlabs_voice_id}"
        headers = {
            "xi-api-key": self.elevenlabs_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        }
        payload = {
            "text": text,
            "model_id": "eleven_monolingual_v1",
            "voice_settings": {
                "stability": 0.5,
                "similarity_boost": 0.75,
                "style": 0.0,
                "use_speaker_boost": True,
            },
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers=headers,
                    json=payload,
                )
            response.raise_for_status()
            return response.content
        except httpx.HTTPStatusError as e:
            print(f"ElevenLabs API error: {e.response.status_code} - {e.response.text}")
            raise
        except Exception as e:
            print(f"ElevenLabs unexpected error: {e}")
            raise

    async def synthesize_speech_base64(self, text: str) -> str:
        """Convert text to speech and return as base64-encoded string."""
        audio_bytes = await self.synthesize_speech(text)
        return base64.b64encode(audio_bytes).decode("utf-8")


# Singleton
voice_service = VoiceService()
