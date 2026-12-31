from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.auth import router as auth_router
from routes.conversations import router as conversations_router
from routes.chat import router as chat_router
from routes.documents import router as documents_router
from routes.health import router as health_router

# Create FastAPI application
app = FastAPI(
    title="Trove - AI Research Assistant API"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:3000",
    "https://trove-assist.netlify.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(auth_router)
app.include_router(conversations_router)
app.include_router(chat_router)
app.include_router(documents_router)
app.include_router(health_router)
