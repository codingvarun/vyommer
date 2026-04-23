"""Application configuration via environment variables."""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    # App
    app_name: str = "Vyommer"
    debug: bool = False

    # Database
    database_url: str = "postgresql+asyncpg://vyommer:vyommer@localhost:5432/vyommer"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # CORS
    cors_origins: list[str] = ["*"]

    # External APIs (all free-tier, keys optional initially)
    open_meteo_base_url: str = "https://api.open-meteo.com/v1"
    astronomy_api_id: str = ""
    astronomy_api_secret: str = ""

    # Geohash precision for privacy (5 = ~5km)
    geohash_precision: int = 5

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
    }


settings = Settings()
