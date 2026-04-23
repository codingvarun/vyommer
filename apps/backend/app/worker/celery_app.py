import os
from celery import Celery
from celery.schedules import crontab
from app.config import settings

celery_app = Celery(
    "astroenv_worker",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.worker.tasks.weather_ingest", "app.worker.tasks.cap_ingest"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

celery_app.conf.beat_schedule = {
    "ingest_weather_every_hour": {
        "task": "app.worker.tasks.weather_ingest.ingest_weather",
        "schedule": crontab(minute=0),
    },
    "ingest_cap_alerts_every_15_mins": {
        "task": "app.worker.tasks.cap_ingest.ingest_cap_alerts",
        "schedule": crontab(minute="*/15"),
    },
}
