"""SecureAuth REST API."""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Request, Response, Cookie, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from mysql.connector import IntegrityError, Error as MySQLError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

import database
from auth import (
    create_access_token,
    create_csrf_token,
    get_current_username,
    hash_password,
    verify_csrf,
    verify_password,
)
from config import settings
from models import UserCreate


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.validate()
    database.create_tables()
    yield


limiter = Limiter(key_func=get_remote_address, default_limits=[])
app = FastAPI(title="SecureAuth API", version="2.0.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.frontend_origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
)

COOKIE_COMMON = {"httponly": True, "secure": settings.cookie_secure, "samesite": "lax", "path": "/"}


@app.get("/")
def home():
    return {"message": "SecureAuth API is running", "docs": "/docs"}


@app.get("/auth/csrf")
def csrf_bootstrap(response: Response, csrf_cookie: str | None = Cookie(default=None, alias="csrf_token")):
    """Issue a readable CSRF token before the browser submits any form."""
    # The value is intentionally readable by the frontend and is not an authentication credential.
    token = csrf_cookie
    if not token:
        token = create_csrf_token()
        response.set_cookie(
            key="csrf_token", value=token, max_age=settings.access_token_minutes * 60,
            httponly=False, secure=settings.cookie_secure, samesite="lax", path="/",
        )
    return {"ready": True, "csrf_token": token}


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
def register(request: Request, user: UserCreate, _: None = Depends(verify_csrf)):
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
def login(request: Request, response: Response, form_data: OAuth2PasswordRequestForm = Depends(), _: None = Depends(verify_csrf)):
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
        raise HTTPException(status_code=401, detail="Incorrect username or password.", headers={"WWW-Authenticate": "Bearer"})

    token = create_access_token(db_user[0])
    csrf_token = create_csrf_token()
    response.set_cookie(key="access_token", value=token, max_age=settings.access_token_minutes * 60, **COOKIE_COMMON)
    response.set_cookie(
        key="csrf_token", value=csrf_token, max_age=settings.access_token_minutes * 60,
        httponly=False, secure=settings.cookie_secure, samesite="lax", path="/",
    )
    return {"message": "Signed in successfully", "username": db_user[0], "csrf_token": csrf_token}


@app.get("/auth/session")
def session(username: str = Depends(get_current_username)):
    return {"authenticated": True, "username": username}


@app.get("/profile")
def profile(username: str = Depends(get_current_username)):
    return {"username": username, "role": "Authenticated user"}


@app.post("/logout")
def logout(response: Response, __: None = Depends(verify_csrf)):
    response.delete_cookie("access_token", path="/", secure=settings.cookie_secure, httponly=True, samesite="lax")
    response.delete_cookie("csrf_token", path="/", secure=settings.cookie_secure, httponly=False, samesite="lax")
    return {"message": "You have been signed out."}
