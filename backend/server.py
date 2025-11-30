from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 43200  # 30 days

# TMDB API Configuration
TMDB_API_KEY = os.environ.get('TMDB_API_KEY', '')
TMDB_BASE_URL = "https://api.themoviedb.org/3"

# Jikan API Configuration (No key needed)
JIKAN_BASE_URL = "https://api.jikan.moe/v4"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ==================== Models ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    token: str
    user: User

class WatchlistItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    content_id: str
    content_type: str  # 'movie', 'tv', 'anime'
    title: str
    poster_path: Optional[str] = None
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WatchlistItemCreate(BaseModel):
    content_id: str
    content_type: str
    title: str
    poster_path: Optional[str] = None

# ==================== Auth Helpers ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if user_doc is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(email=user_data.email, name=user_data.name)
    user_doc = user.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    user_doc['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(user_doc)
    
    # Create token
    token = create_access_token({"sub": user.id})
    
    return TokenResponse(token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Remove password and _id from response
    user_doc.pop('password')
    user_doc.pop('_id')
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**user_doc)
    token = create_access_token({"sub": user.id})
    
    return TokenResponse(token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ==================== Content Routes ====================

@api_router.get("/movies/trending")
async def get_trending_movies():
    if not TMDB_API_KEY:
        # Return mock data if no API key
        return {"results": []}
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/trending/movie/week",
            params={"api_key": TMDB_API_KEY}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching trending movies: {e}")
        return {"results": []}

@api_router.get("/movies/popular")
async def get_popular_movies():
    if not TMDB_API_KEY:
        return {"results": []}
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/movie/popular",
            params={"api_key": TMDB_API_KEY}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching popular movies: {e}")
        return {"results": []}

@api_router.get("/movies/{movie_id}")
async def get_movie_details(movie_id: str):
    if not TMDB_API_KEY:
        raise HTTPException(status_code=503, detail="TMDB API key not configured")
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/movie/{movie_id}",
            params={"api_key": TMDB_API_KEY, "append_to_response": "videos,credits"}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching movie details: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch movie details")

@api_router.get("/series/trending")
async def get_trending_series():
    if not TMDB_API_KEY:
        return {"results": []}
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/trending/tv/week",
            params={"api_key": TMDB_API_KEY}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching trending series: {e}")
        return {"results": []}

@api_router.get("/series/popular")
async def get_popular_series():
    if not TMDB_API_KEY:
        return {"results": []}
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/tv/popular",
            params={"api_key": TMDB_API_KEY}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching popular series: {e}")
        return {"results": []}

@api_router.get("/series/{series_id}")
async def get_series_details(series_id: str):
    if not TMDB_API_KEY:
        raise HTTPException(status_code=503, detail="TMDB API key not configured")
    
    try:
        response = requests.get(
            f"{TMDB_BASE_URL}/tv/{series_id}",
            params={"api_key": TMDB_API_KEY, "append_to_response": "videos,credits"}
        )
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching series details: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch series details")

@api_router.get("/anime/top")
async def get_top_anime():
    try:
        response = requests.get(f"{JIKAN_BASE_URL}/top/anime")
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching top anime: {e}")
        return {"data": []}

@api_router.get("/anime/seasonal")
async def get_seasonal_anime():
    try:
        response = requests.get(f"{JIKAN_BASE_URL}/seasons/now")
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching seasonal anime: {e}")
        return {"data": []}

@api_router.get("/anime/{anime_id}")
async def get_anime_details(anime_id: str):
    try:
        response = requests.get(f"{JIKAN_BASE_URL}/anime/{anime_id}/full")
        response.raise_for_status()
        return response.json()
    except Exception as e:
        logging.error(f"Error fetching anime details: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch anime details")

@api_router.get("/search")
async def search_content(query: str, type: str = "all"):
    results = {"movies": [], "series": [], "anime": []}
    
    if type in ["all", "movie"] and TMDB_API_KEY:
        try:
            response = requests.get(
                f"{TMDB_BASE_URL}/search/movie",
                params={"api_key": TMDB_API_KEY, "query": query}
            )
            results["movies"] = response.json().get("results", [])
        except Exception as e:
            logging.error(f"Error searching movies: {e}")
    
    if type in ["all", "tv"] and TMDB_API_KEY:
        try:
            response = requests.get(
                f"{TMDB_BASE_URL}/search/tv",
                params={"api_key": TMDB_API_KEY, "query": query}
            )
            results["series"] = response.json().get("results", [])
        except Exception as e:
            logging.error(f"Error searching series: {e}")
    
    if type in ["all", "anime"]:
        try:
            response = requests.get(
                f"{JIKAN_BASE_URL}/anime",
                params={"q": query, "limit": 20}
            )
            results["anime"] = response.json().get("data", [])
        except Exception as e:
            logging.error(f"Error searching anime: {e}")
    
    return results

# ==================== Watchlist Routes ====================

@api_router.post("/watchlist", response_model=WatchlistItem)
async def add_to_watchlist(
    item: WatchlistItemCreate,
    current_user: User = Depends(get_current_user)
):
    # Check if already in watchlist
    existing = await db.watchlist.find_one({
        "user_id": current_user.id,
        "content_id": item.content_id,
        "content_type": item.content_type
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Item already in watchlist")
    
    watchlist_item = WatchlistItem(
        user_id=current_user.id,
        content_id=item.content_id,
        content_type=item.content_type,
        title=item.title,
        poster_path=item.poster_path
    )
    
    doc = watchlist_item.model_dump()
    doc['added_at'] = doc['added_at'].isoformat()
    
    await db.watchlist.insert_one(doc)
    return watchlist_item

@api_router.get("/watchlist", response_model=List[WatchlistItem])
async def get_watchlist(current_user: User = Depends(get_current_user)):
    items = await db.watchlist.find(
        {"user_id": current_user.id},
        {"_id": 0}
    ).sort("added_at", -1).to_list(1000)
    
    for item in items:
        if isinstance(item.get('added_at'), str):
            item['added_at'] = datetime.fromisoformat(item['added_at'])
    
    return items

@api_router.delete("/watchlist/{content_id}")
async def remove_from_watchlist(
    content_id: str,
    content_type: str,
    current_user: User = Depends(get_current_user)
):
    result = await db.watchlist.delete_one({
        "user_id": current_user.id,
        "content_id": content_id,
        "content_type": content_type
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found in watchlist")
    
    return {"message": "Removed from watchlist"}

@api_router.get("/watchlist/check/{content_id}")
async def check_in_watchlist(
    content_id: str,
    content_type: str,
    current_user: User = Depends(get_current_user)
):
    item = await db.watchlist.find_one({
        "user_id": current_user.id,
        "content_id": content_id,
        "content_type": content_type
    })
    
    return {"in_watchlist": item is not None}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()