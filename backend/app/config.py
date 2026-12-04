from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "NIGHTWATCH AI"
    app_version: str = "0.1.0"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    database_url: str = "sqlite:///./nightwatch.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    demo_app_dir: str = "../demo-app"
    demo_app_url: str = "http://127.0.0.1:8001"

    log_upload_max_mb: int = 5
    cpu_threshold_percent: float = 85.0
    memory_threshold_percent: float = 85.0
    response_time_threshold_ms: float = 1000.0
    http_500_threshold_count: int = 3

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
