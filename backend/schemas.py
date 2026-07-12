from pydantic import BaseModel, Field
from models import UserRole, UserStatus, DriverStatus, VehicleStatus, TripStatus
from typing import Optional, List
from datetime import date, datetime

# User Schemas
class UserCreate(BaseModel):
    username: str
    full_name: str
    password: str
    role: UserRole
    # Driver specific optional fields
    license_number: Optional[str] = None
    license_category: Optional[str] = None
    license_expiry_date: Optional[date] = None
    contact_number: Optional[str] = None

class DriverProfileBase(BaseModel):
    license_number: Optional[str] = None
    license_category: Optional[str] = None
    license_expiry_date: Optional[date] = None
    contact_number: Optional[str] = None
    safety_score: int
    operational_status: DriverStatus

class DriverProfileResponse(DriverProfileBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

class UserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    role: UserRole
    status: UserStatus
    driver_profile: Optional[DriverProfileResponse] = None

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None

# Vehicle Schemas
class VehicleBase(BaseModel):
    registration_number: str
    name_model: str
    type: str
    max_load_capacity: float
    odometer: float
    acquisition_cost: float
    status: VehicleStatus

class VehicleResponse(VehicleBase):
    id: int

    class Config:
        from_attributes = True

# Trip Schemas
class TripBase(BaseModel):
    source: str
    destination: str
    vehicle_id: int
    driver_id: Optional[int] = None
    cargo_weight: float
    planned_distance: float

class TripResponse(TripBase):
    id: int
    status: TripStatus
    actual_distance: Optional[float] = None
    fuel_consumed_liters: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True

class TripComplete(BaseModel):
    final_odometer: float
    fuel_consumed_liters: float
    fuel_cost: float
