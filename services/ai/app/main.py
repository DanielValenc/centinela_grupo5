from fastapi import FastAPI

from app.interfaces.http.health import router as health_router

app = FastAPI(title="testigo-ai")
app.include_router(health_router)
