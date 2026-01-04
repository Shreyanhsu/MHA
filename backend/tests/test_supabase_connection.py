"""
Supabase connection & auth sanity test.

Purpose:
- Verify env variables load correctly
- Validate anon vs service role keys
- Confirm Supabase SDK connectivity
- Confirm admin privileges using service role key
- Detect SDK response shape safely (no assumptions)

Run:
    python backend/tests/test_supabase_connection.py
"""

import os
from dotenv import load_dotenv
from supabase import create_client
from pathlib import Path


# -------------------------------------------------
# Load environment variables
# -------------------------------------------------
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"

print("🔍 Loading env from:", ENV_PATH)

if not ENV_PATH.exists():
    raise RuntimeError("❌ .env file NOT FOUND")

load_dotenv(ENV_PATH)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# -------------------------------------------------
# Validate env vars
# -------------------------------------------------
def mask(key: str | None) -> str | None:
    if not key:
        return None
    return key[:6] + "..." + key[-4:]

print("\n🔐 ENV VALUES")
print("SUPABASE_URL:", SUPABASE_URL)
print("SUPABASE_ANON_KEY:", mask(SUPABASE_ANON_KEY))
print("SUPABASE_SERVICE_ROLE_KEY:", mask(SUPABASE_SERVICE_ROLE_KEY))

if not SUPABASE_URL:
    raise RuntimeError("❌ SUPABASE_URL missing")

if not SUPABASE_ANON_KEY:
    raise RuntimeError("❌ SUPABASE_ANON_KEY missing")

if not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("❌ SUPABASE_SERVICE_ROLE_KEY missing")

if SUPABASE_ANON_KEY == SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("❌ Anon key and Service Role key are IDENTICAL")

print("\n✅ ENV VALIDATION PASSED")


# -------------------------------------------------
# Create clients
# -------------------------------------------------
print("\n🔌 Creating ANON client...")
anon_client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

print("🔌 Creating SERVICE ROLE client...")
admin_client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


# -------------------------------------------------
# Test anon auth session (expected: None)
# -------------------------------------------------
print("\n🔍 Testing anon auth session...")
try:
    anon_session = anon_client.auth.get_session()
    print("Anon session:", anon_session)
    print("Type:", type(anon_session))
except Exception as e:
    raise RuntimeError(f"❌ Anon auth session failed: {e}")


# -------------------------------------------------
# Test admin list_users (service role only)
# -------------------------------------------------
print("\n🔍 Testing admin list_users (service role)...")

try:
    users = admin_client.auth.admin.list_users()

    print("\n✅ RAW admin list_users response:")
    print(users)
    print("Response type:", type(users))

    if isinstance(users, list):
        print(f"\n✅ Admin users count: {len(users)}")
    else:
        print("\n⚠️ Unexpected response structure")
        print("Inspect above output carefully")

except Exception as e:
    raise RuntimeError(f"❌ Admin list_users failed: {e}")


print("\n🎉 SUPABASE CONNECTION TEST COMPLETED SUCCESSFULLY")
