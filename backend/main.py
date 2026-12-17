"""SecureAuth REST API."""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from mysql.connector import IntegrityError, Error as MySQLError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
import database
from auth import create_access_token, get_current_username, hash_password, verify_password
from config import settings
from models import UserCreate

@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.validate()
    database.create_tables()
    yield

limiter = Limiter(key_func=get_remote_address, default_limits=[])
app = FastAPI(title="SecureAuth API", version="2.1.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.frontend_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.get("/")
def home():
    return {"message": "SecureAuth API is running", "docs": "/docs"}

@app.get("/health")
def health():
    try:
        with database.database_cursor() as (_, cursor):
            cursor.execute("SELECT 1")
        return {"status": "ok", "database": "connected"}
    except MySQLError as exc:
        raise HTTPException(status_code=503, detail="Database is unavailable.") from exc

@app.post("/register", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, user: UserCreate):
    password_hash = hash_password(user.password)
    try:
        with database.database_cursor() as (_, cursor):
            cursor.execute(
                "INSERT INTO users (username, password) VALUES (%s, %s)",
                (user.username, password_hash),
            )
    except IntegrityError as exc:
        if getattr(exc, "errno", None) == 1062:
            raise HTTPException(status_code=409, detail="That username is already in use.") from exc
        raise HTTPException(status_code=500, detail="Unable to create the account.") from exc
    except MySQLError as exc:
        raise HTTPException(status_code=503, detail="Database is temporarily unavailable.") from exc
    return {"message": "Your account has been created. You can sign in now."}

@app.post("/login")
@limiter.limit("10/minute")
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends()):
    try:
        with database.database_cursor() as (_, cursor):
            cursor.execute(
                "SELECT username, password FROM users WHERE username = %s LIMIT 1",
                (form_data.username.strip(),),
            )
            db_user = cursor.fetchone()
    except MySQLError as exc:
        raise HTTPException(status_code=503, detail="Database is temporarily unavailable.") from exc

    if db_user is None or not verify_password(form_data.password, db_user[1]):
        raise HTTPException(
            status_code=401, detail="Incorrect username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "access_token": create_access_token(db_user[0]),
        "token_type": "bearer",
        "username": db_user[0],
    }

@app.get("/auth/session")
def session(username: str = Depends(get_current_username)):
    return {"authenticated": True, "username": username}

@app.get("/profile")
def profile(username: str = Depends(get_current_username)):
    return {"username": username, "role": "Authenticated user"}
