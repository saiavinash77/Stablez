"""
App configuration. Reads from environment variables.
Set in .env or export before running.
"""

from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # App
    APP_NAME: str = "Layoff Rescue Platform"
    DEBUG: bool = False
    
    # Database
    DATABASE_URL: str = "postgresql://user:pass@localhost:5432/layoff_rescue"
    
    # Auth (Insforge or custom JWT)
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    INSFORGE_AUTH_JWKS_URL: str = ""
    INSFORGE_AUTH_AUDIENCE: str = ""
    
    # AI / NVIDIA NIM
    NVIDIA_NIM_API_KEY: str = ""
    NVIDIA_NIM_MODEL: str = "meta/llama-3.1-8b-instruct"
    NVIDIA_NIM_BASE_URL: str = "https://integrate.api.nvidia.com/v1"
    AI_DEMO_MODE: bool = False

    # Voice Interview (Deepgram STT + ElevenLabs TTS)
    DEEPGRAM_API_KEY: str = ""
    ELEVENLABS_API_KEY: str = ""
    ELEVENLABS_VOICE_ID: str = "21m00Tcm4TlvDq8ikWAM"  # Rachel voice
    
    # File Storage (Insforge Storage or S3)
    STORAGE_BUCKET: str = "layoff-rescue-uploads"
    STORAGE_ENDPOINT: str = ""
    STORAGE_ACCESS_KEY: str = ""
    STORAGE_SECRET_KEY: str = ""
    INSFORGE_API_KEY: str = ""
    INSFORGE_API_BASE_URL: str = ""
    
    # Email
    RESEND_API_KEY: str = ""
    FROM_EMAIL: str = "noreply@layoffrescue.com"

    @field_validator("DEBUG", "AI_DEMO_MODE", mode="before")
    @classmethod
    def parse_loose_bool(cls, value):
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"true", "1", "yes", "on", "debug"}:
                return True
            if normalized in {"false", "0", "no", "off", "release", "prod", "production", "warn", "warning", ""}:
                return False
        return value

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8-sig"
        extra = "ignore"


settings = Settings()
