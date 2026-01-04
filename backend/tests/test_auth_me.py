# backend/tests/test_auth_me.py

import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

ACCESS_TOKEN = input("Paste ACCESS TOKEN: ").strip()

client = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_ANON_KEY")
)

print("\n🔍 Validating token...")

try:
    res = client.auth.get_user(ACCESS_TOKEN)
    print("\n✅ USER INFO")
    print(res)

except Exception as e:
    print("\n❌ TOKEN INVALID")
    print(e)
