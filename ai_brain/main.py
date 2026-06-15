'''from fastapi import FastAPI
from routes.chat import router as chat_router
from routes.calls import router as calls_router

app = FastAPI(title="AI Brain Service")

app.include_router(chat_router, prefix="/chat", tags=["Chat"])
app.include_router(calls_router, prefix="/calls", tags=["Calls"])


@app.get("/")
def home():
    return {
        "status": "running",
        "service": "AI Brain"
    }
'''

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.chat import router as chat_router
from routes.calls import router as calls_router

app = FastAPI(title="AI Brain Service")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(chat_router, prefix="/chat", tags=["Chat"])
app.include_router(calls_router, prefix="/calls", tags=["Calls"])


@app.get("/")
def home():
    return {
        "status": "running",
        "service": "AI Brain"
    }