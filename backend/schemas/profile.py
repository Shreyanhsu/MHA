# backend/schemas/profile.py

from pydantic import BaseModel
from datetime import date
from typing import Optional


class ProfileResponse(BaseModel):
    id: str
    email: str
    full_name: str
    date_of_birth: Optional[date]
    college_name: Optional[str]
    course_name: Optional[str]
    course_year: Optional[int]
    created_at: str


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    college_name: Optional[str] = None
    course_name: Optional[str] = None
    course_year: Optional[int] = None
