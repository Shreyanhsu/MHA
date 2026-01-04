# backend/tests/test_auth_signup.py

import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

url = os.getenv("SUPABASE_URL")
anon_key = os.getenv("SUPABASE_ANON_KEY")

client = create_client(url, anon_key)

EMAIL = "testuser+mha@gmail.com"
PASSWORD = "TestPassword@123"

print("🧪 Attempting signup...")

try:
    res = client.auth.sign_up({
        "email": EMAIL,
        "password": PASSWORD,
    })

    print("\n✅ SIGNUP RESPONSE")
    print(res)

    if res.user and not res.session:
        print("\n⚠️ EMAIL CONFIRMATION REQUIRED")
    if res.session:
        print("\n✅ USER SIGNED IN IMMEDIATELY")

except Exception as e:
    print("\n❌ SIGNUP FAILED")
    print(e)
