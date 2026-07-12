from sqlalchemy import Column, Integer, String, Boolean, Enum, ForeignKey, Float, Date, DateTime
from sqlalchemy.orm import relationship
from database import Base
import enum
import datetime

class UserRole(str, enum.Enum):
    FLEET_MANAGER = "Fleet Manager"
    DRIVER = "Driver"
    SAFETY_OFFICER = "Safety Officer"
    FINANCIAL_ANALYST = "Financial Analyst"

class UserStatus(str, enum.Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    SUSPENDED = "Suspended"
    REJECTED = "Rejected"

class DriverStatus(str, enum.Enum):
    AVAILABLE = "Available"
    ON_TRIP = "On Trip"
    OFF_DUTY = "Off Duty"

class VehicleStatus(str, enum.Enum):
    AVAILABLE = "Available"
    ON_TRIP = "On Trip"
    IN_SHOP = "In Shop"
    RETIRED = "Retired"

class TripStatus(str, enum.Enum):
    DRAFT = "Draft"
    DISPATCHED = "Dispatched"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.DRIVER)
    status = Column(Enum(UserStatus), nullable=False, default=UserStatus.PENDING)

    driver_profile = relationship("DriverProfile", back_populates="user", uselist=False)

class DriverProfile(Base):
    __tablename__ = "driver_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    license_number = Column(String(50), nullable=True)
    license_category = Column(String(20), nullable=True)
    license_expiry_date = Column(Date, nullable=True)
    contact_number = Column(String(20), nullable=True)
    safety_score = Column(Integer, default=100)
    operational_status = Column(Enum(DriverStatus), default=DriverStatus.OFF_DUTY)

    user = relationship("User", back_populates="driver_profile")
    trips = relationship("Trip", back_populates="driver")

class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    registration_number = Column(String(50), unique=True, index=True, nullable=False)
    name_model = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False)
    max_load_capacity = Column(Float, nullable=False) # in kg
    odometer = Column(Float, default=0.0)
    acquisition_cost = Column(Float, nullable=False)
    status = Column(Enum(VehicleStatus), default=VehicleStatus.AVAILABLE)

    trips = relationship("Trip", back_populates="vehicle")
    maintenance_logs = relationship("MaintenanceLog", back_populates="vehicle")
    expenses = relationship("Expense", back_populates="vehicle")

class Trip(Base):
    __tablename__ = "trips"

    id = Column(Integer, primary_key=True, index=True)
    source = Column(String(255), nullable=False)
    destination = Column(String(255), nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    driver_id = Column(Integer, ForeignKey("driver_profiles.id"), nullable=False)
    cargo_weight = Column(Float, nullable=False)
    planned_distance = Column(Float, nullable=False)
    status = Column(Enum(TripStatus), default=TripStatus.DRAFT)
    actual_distance = Column(Float, nullable=True)
    fuel_consumed_liters = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    vehicle = relationship("Vehicle", back_populates="trips")
    driver = relationship("DriverProfile", back_populates="trips")
    expenses = relationship("Expense", back_populates="trip")

class MaintenanceLog(Base):
    __tablename__ = "maintenance_logs"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    service = Column(String(255), nullable=False)
    cost = Column(Float, nullable=False)
    date = Column(Date, default=datetime.date.today)
    status = Column(String(50), default="Active") # Active or Completed

    vehicle = relationship("Vehicle", back_populates="maintenance_logs")

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(Integer, ForeignKey("trips.id"), nullable=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    fuel_liters = Column(Float, nullable=True)
    cost = Column(Float, nullable=False)
    type = Column(String(50), nullable=False) # Fuel, Toll, Maintenance
    date = Column(Date, default=datetime.date.today)

    vehicle = relationship("Vehicle", back_populates="expenses")
    trip = relationship("Trip", back_populates="expenses")
