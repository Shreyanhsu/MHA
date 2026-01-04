from pydantic import BaseModel, EmailStr, Field
from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional


# -------- Signup --------
class SignupRequest(BaseModel):
    email: EmailStr
    password: str

    full_name: str
    date_of_birth: Optional[date] = None
    college_name: Optional[str] = None
    course_name: Optional[str] = None
    course_year: Optional[int] = None



class SignupResponse(BaseModel):
    user_id: str
    email: EmailStr
    message: str


# -------- Login --------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


# -------- Reset Password --------
class ResetPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordResponse(BaseModel):
    message: str = "Password reset email sent"
