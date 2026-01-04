# backend/tests/test_auth_login.py

import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_ANON_KEY")
)

EMAIL = "testuser+mha@gmail.com"
PASSWORD = "TestPassword@123"

print("🧪 Attempting login...")

try:
    res = client.auth.sign_in_with_password({
        "email": EMAIL,
        "password": PASSWORD,
    })

    print("\n✅ LOGIN RESPONSE")
    print(res)

    if not res.session:
        print("\n⚠️ NO SESSION RETURNED (email not confirmed?)")

except Exception as e:
    print("\n❌ LOGIN FAILED")
    print(e)
