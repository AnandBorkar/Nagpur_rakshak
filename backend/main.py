from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime, timezone
import os
import uuid

load_dotenv()

app = FastAPI(title="Nagpur Rakshak API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB configuration with a safe local fallback for demo mode
MONGODB_URL = os.getenv("MONGODB_URL") or "mongodb://localhost:27017"
DATABASE_NAME = os.getenv("DATABASE_NAME", "nagpur_rakshak")

memory_reports = []

try:
    client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=2000)
    client.admin.command("ping")
    db = client[DATABASE_NAME]
    reports_collection = db["reports"]
    mongo_available = True
except Exception:
    client = None
    db = None
    reports_collection = None
    mongo_available = False


class Report(BaseModel):
    name: str
    issue_type: str
    priority: str
    description: str
    location: str


@app.get("/")
def home():
    return {
        "message": "Nagpur Rakshak Backend is Running 🚀"
    }


@app.get("/health")
def health():
    if mongo_available:
        return {
            "status": "healthy",
            "mongodb": "connected"
        }

    return {
        "status": "degraded",
        "mongodb": "not connected",
        "detail": "MongoDB is unavailable; demo in-memory storage is active."
    }


# CREATE REPORT
@app.post("/reports")
def create_report(report: Report):
    report_data = {
        "report_id": "NR-" + str(uuid.uuid4())[:8].upper(),
        "name": report.name,
        "issue_type": report.issue_type,
        "priority": report.priority,
        "description": report.description,
        "location": report.location,
        "status": "Pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    if mongo_available and reports_collection is not None:
        try:
            result = reports_collection.insert_one(report_data)
            return {
                "success": True,
                "message": "Report submitted successfully 🚨",
                "report_id": report_data["report_id"],
                "database_id": str(result.inserted_id)
            }
        except Exception:
            pass

    memory_reports.insert(0, report_data)
    return {
        "success": True,
        "message": "Report submitted successfully 🚨 (demo storage active)",
        "report_id": report_data["report_id"],
        "database_id": "memory-fallback"
    }


# GET ALL REPORTS
@app.get("/reports")
def get_reports():
    if mongo_available and reports_collection is not None:
        try:
            reports = list(
                reports_collection.find(
                    {},
                    {"_id": 0}
                ).sort("created_at", -1)
            )
            return {
                "success": True,
                "count": len(reports),
                "reports": reports
            }
        except Exception:
            pass

    return {
        "success": True,
        "count": len(memory_reports),
        "reports": memory_reports
    }