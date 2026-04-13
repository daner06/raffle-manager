from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = Field(
        default="postgresql://postgres:postgres@localhost:5432/raffle_manager",
        validation_alias=AliasChoices("DATABASE_URL", "database_url"),
    )
    upload_dir: str = "uploads"


settings = Settings()
