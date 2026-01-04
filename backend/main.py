# backend/main.py

from dotenv import load_dotenv
load_dotenv()  # MUST be first

from fastapi import FastAPI
from routers.api import router as api_router
from routers.user import router as users_router
from routers.assessments import router as assessments_router

app = FastAPI(title="MHA Backend")

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(api_router)
app.include_router(users_router)
app.include_router(assessments_router)