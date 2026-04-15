from fastapi import APIRouter
from routers.auth import router as auth_router
from routers.emotion import router as emotion_router
from routers.user import router as user_router

router = APIRouter(prefix="/api/v1")

# ONLY routes that should be versioned
router.include_router(auth_router)
router.include_router(emotion_router)
router.include_router(user_router)
