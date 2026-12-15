from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "mysql+pymysql://dbuser:dbpassword@localhost:3306/dblearning"

    # Redis Cache & Distributed Rate Limit
    REDIS_URL: str = "redis://redis:6379/0"

    # JWT
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = True

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]


INSECURE_SECRETS = {
    "your-secret-key-change-in-production",
    "your-super-secret-key-change-in-production",
    "secret",
    "changeme",
}


@lru_cache()
def get_settings() -> Settings:
    s = Settings()
    if s.SECRET_KEY in INSECURE_SECRETS or len(s.SECRET_KEY) < 32:
        raise RuntimeError(
            "SECRET_KEY không an toàn (đang dùng giá trị mặc định hoặc < 32 ký tự). "
            "Hãy đặt SECRET_KEY ngẫu nhiên trong file .env, ví dụ: "
            "python -c \"import secrets; print(secrets.token_urlsafe(48))\""
        )
    return s


settings = get_settings()
