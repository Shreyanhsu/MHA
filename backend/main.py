# backend/main.py

from dotenv import load_dotenv
load_dotenv()  # MUST be first

import os
from fastapi import FastAPI
from routers.api import router as api_router
from routers.assessments import router as assessments_router
from routers.dashboard import router as dashboard_router
from routers.admin import router as admin_router
from middleware.performance import PerformanceMiddleware

app = FastAPI(title="MHA Backend")

from fastapi.middleware.cors import CORSMiddleware

# Performance monitoring middleware
app.add_middleware(PerformanceMiddleware)

# CORS middleware - uses environment variable for production flexibility
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(api_router)
app.include_router(assessments_router)
app.include_router(dashboard_router)
app.include_router(admin_router)