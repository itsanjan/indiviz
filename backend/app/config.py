from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = (
        "postgresql+asyncpg://indiviz:indiviz@localhost:5432/indiviz"
    )
    mqtt_broker_host: str = "localhost"
    mqtt_broker_port: int = 1883
    opcua_simulator_url: str = "opc.tcp://localhost:4840/freeopcua/server/"
    upload_dir: str = "uploads"
    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()
