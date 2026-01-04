# backend/tests/test_auth_reset_password.py

import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_ANON_KEY")
)

EMAIL = "testuser+mha@gmail.com"

print("📧 Sending password reset...")

try:
    res = client.auth.reset_password_for_email(EMAIL)
    print("\n✅ RESET RESPONSE")
    print(res)

except Exception as e:
    print("\n❌ RESET FAILED")
    print(e)
