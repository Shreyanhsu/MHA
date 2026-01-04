# backend/tests/test_env.py

import os
from dotenv import load_dotenv
from pathlib import Path

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"

print("🔍 Loading env from:", ENV_PATH)

if not ENV_PATH.exists():
    raise RuntimeError("❌ .env file NOT FOUND")

load_dotenv(ENV_PATH)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

def mask(key: str | None):
    if not key:
        return None
    return key[:6] + "..." + key[-4:]

print("\n✅ ENV CHECK RESULTS")
print("SUPABASE_URL:", SUPABASE_URL)
print("SUPABASE_ANON_KEY:", mask(SUPABASE_ANON_KEY))
print("SUPABASE_SERVICE_ROLE_KEY:", mask(SUPABASE_SERVICE_ROLE_KEY))

if not SUPABASE_URL:
    raise RuntimeError("❌ SUPABASE_URL missing")

if not SUPABASE_ANON_KEY:
    raise RuntimeError("❌ SUPABASE_ANON_KEY missing")

print("\n✅ ENV LOADED SUCCESSFULLY")
