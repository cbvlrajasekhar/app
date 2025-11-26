from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class Vitals(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    heart_rate: int
    blood_pressure_systolic: int
    blood_pressure_diastolic: int
    oxygen_saturation: int
    temperature: float
    respiratory_rate: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Patient(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    bed_id: str
    patient_name: str
    age: int
    gender: str
    diagnosis: str
    admission_date: str
    vitals: Vitals

class PatientCreate(BaseModel):
    bed_id: str
    patient_name: str
    age: int
    gender: str
    diagnosis: str
    admission_date: str
    vitals: Vitals

class VitalsUpdate(BaseModel):
    heart_rate: int
    blood_pressure_systolic: int
    blood_pressure_diastolic: int
    oxygen_saturation: int
    temperature: float
    respiratory_rate: int


@api_router.get("/")
async def root():
    return {"message": "EMR Studio API"}


@api_router.post("/patients", response_model=Patient)
async def create_patient(input: PatientCreate):
    # Check if bed is already occupied
    existing = await db.patients.find_one({"bed_id": input.bed_id})
    if existing:
        raise HTTPException(status_code=400, detail="Bed already occupied")
    
    patient_dict = input.model_dump()
    patient_obj = Patient(**patient_dict)
    
    doc = patient_obj.model_dump()
    doc['vitals']['timestamp'] = doc['vitals']['timestamp'].isoformat()
    
    await db.patients.insert_one(doc)
    return patient_obj


@api_router.get("/patients", response_model=List[Patient])
async def get_all_patients():
    patients = await db.patients.find({}, {"_id": 0}).to_list(1000)
    
    for patient in patients:
        if isinstance(patient['vitals']['timestamp'], str):
            patient['vitals']['timestamp'] = datetime.fromisoformat(patient['vitals']['timestamp'])
    
    return patients


@api_router.get("/patients/bed/{bed_id}", response_model=Patient)
async def get_patient_by_bed(bed_id: str):
    patient = await db.patients.find_one({"bed_id": bed_id}, {"_id": 0})
    
    if not patient:
        raise HTTPException(status_code=404, detail="No patient found in this bed")
    
    if isinstance(patient['vitals']['timestamp'], str):
        patient['vitals']['timestamp'] = datetime.fromisoformat(patient['vitals']['timestamp'])
    
    return patient


@api_router.put("/patients/bed/{bed_id}/vitals", response_model=Patient)
async def update_vitals(bed_id: str, vitals: VitalsUpdate):
    patient = await db.patients.find_one({"bed_id": bed_id})
    
    if not patient:
        raise HTTPException(status_code=404, detail="No patient found in this bed")
    
    vitals_dict = vitals.model_dump()
    vitals_dict['timestamp'] = datetime.now(timezone.utc).isoformat()
    
    await db.patients.update_one(
        {"bed_id": bed_id},
        {"$set": {"vitals": vitals_dict}}
    )
    
    updated_patient = await db.patients.find_one({"bed_id": bed_id}, {"_id": 0})
    
    if isinstance(updated_patient['vitals']['timestamp'], str):
        updated_patient['vitals']['timestamp'] = datetime.fromisoformat(updated_patient['vitals']['timestamp'])
    
    return updated_patient


@api_router.delete("/patients/bed/{bed_id}")
async def discharge_patient(bed_id: str):
    result = await db.patients.delete_one({"bed_id": bed_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="No patient found in this bed")
    
    return {"message": "Patient discharged successfully"}


@api_router.get("/beds/occupied")
async def get_occupied_beds():
    patients = await db.patients.find({}, {"_id": 0, "bed_id": 1, "patient_name": 1}).to_list(1000)
    return {"occupied_beds": [p["bed_id"] for p in patients], "patients": patients}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()