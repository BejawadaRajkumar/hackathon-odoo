from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel

import models, schemas, database

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="TransitOps API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = "super-secret-key-for-hackathon"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 300

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception
    return user

@app.post("/register", response_model=schemas.UserResponse)
def register(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    is_first_user = db.query(models.User).count() == 0
    
    if is_first_user:
        role = models.UserRole.FLEET_MANAGER
        user_status = models.UserStatus.APPROVED
    else:
        if user.role == models.UserRole.FLEET_MANAGER:
            raise HTTPException(status_code=400, detail="Cannot register as Fleet Manager")
        role = user.role
        user_status = models.UserStatus.PENDING

    hashed_password = get_password_hash(user.password)
    new_user = models.User(
        username=user.username,
        full_name=user.full_name,
        hashed_password=hashed_password,
        role=role,
        status=user_status
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    if role == models.UserRole.DRIVER:
        driver_profile = models.DriverProfile(
            user_id=new_user.id,
            license_number=user.license_number,
            license_category=user.license_category,
            license_expiry_date=user.license_expiry_date,
            contact_number=user.contact_number,
            safety_score=100,
            operational_status=models.DriverStatus.AVAILABLE
        )
        db.add(driver_profile)
        db.commit()

    db.refresh(new_user)
    return new_user

@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role, "status": user.status}, 
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

# ================= FLEET MANAGER / SHARED ENDPOINTS =================

@app.get("/users", response_model=list[schemas.UserResponse])
def get_users(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.User).options(joinedload(models.User.driver_profile)).all()

class UserStatusUpdate(BaseModel):
    status: models.UserStatus

@app.put("/users/{user_id}/status")
def update_user_status(user_id: int, status_update: UserStatusUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.FLEET_MANAGER:
        raise HTTPException(status_code=403, detail="Not authorized")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.status = status_update.status
    db.commit()
    return {"message": "Status updated successfully"}

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.FLEET_MANAGER:
        raise HTTPException(status_code=403, detail="Not authorized")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.driver_profile:
        db.delete(user.driver_profile)
    db.delete(user)
    db.commit()
    return {"message": "User deleted successfully"}

@app.get("/analytics/kpis")
def get_kpis(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    active_vehicles = db.query(models.Vehicle).filter(models.Vehicle.status != models.VehicleStatus.RETIRED).count()
    available_vehicles = db.query(models.Vehicle).filter(models.Vehicle.status == models.VehicleStatus.AVAILABLE).count()
    in_maintenance = db.query(models.Vehicle).filter(models.Vehicle.status == models.VehicleStatus.IN_SHOP).count()
    
    active_trips = db.query(models.Trip).filter(models.Trip.status == models.TripStatus.DISPATCHED).count()
    pending_trips = db.query(models.Trip).filter(models.Trip.status == models.TripStatus.DRAFT).count()
    
    drivers_on_duty = db.query(models.DriverProfile).filter(models.DriverProfile.operational_status != models.DriverStatus.OFF_DUTY).count()
    pending_users = db.query(models.User).filter(models.User.status == models.UserStatus.PENDING).count()

    utilization = 0
    if active_vehicles > 0:
        utilization = round(((active_vehicles - available_vehicles) / active_vehicles) * 100, 1)

    return {
        "active_vehicles": active_vehicles,
        "available_vehicles": available_vehicles,
        "in_maintenance": in_maintenance,
        "active_trips": active_trips,
        "pending_trips": pending_trips,
        "drivers_on_duty": drivers_on_duty,
        "pending_users": pending_users,
        "fleet_utilization": utilization
    }

# ================= VEHICLE ENDPOINTS =================

@app.get("/vehicles", response_model=list[schemas.VehicleResponse])
def get_vehicles(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Vehicle).all()

@app.post("/vehicles", response_model=schemas.VehicleResponse)
def create_vehicle(vehicle: schemas.VehicleBase, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.FLEET_MANAGER:
        raise HTTPException(status_code=403, detail="Not authorized")
    new_vehicle = models.Vehicle(**vehicle.dict())
    db.add(new_vehicle)
    db.commit()
    db.refresh(new_vehicle)
    return new_vehicle

@app.put("/vehicles/{vehicle_id}", response_model=schemas.VehicleResponse)
def update_vehicle(vehicle_id: int, vehicle: schemas.VehicleBase, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.FLEET_MANAGER:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not db_vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    for key, value in vehicle.dict().items():
        setattr(db_vehicle, key, value)
    
    db.commit()
    db.refresh(db_vehicle)
    return db_vehicle

@app.delete("/vehicles/{vehicle_id}")
def delete_vehicle(vehicle_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.FLEET_MANAGER:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not db_vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    db.delete(db_vehicle)
    db.commit()
    return {"message": "Vehicle deleted"}

@app.get("/vehicles/available", response_model=list[schemas.VehicleResponse])
def get_available_vehicles(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Vehicle).filter(models.Vehicle.status == models.VehicleStatus.AVAILABLE).all()

# ================= TRIP ENDPOINTS =================

@app.get("/trips", response_model=list[schemas.TripResponse])
def get_trips(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role == models.UserRole.DRIVER:
        return db.query(models.Trip).filter(models.Trip.driver_id == current_user.driver_profile.id).all()
    return db.query(models.Trip).all()

@app.post("/trips", response_model=schemas.TripResponse)
def create_trip(trip: schemas.TripBase, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.DRIVER:
        raise HTTPException(status_code=403, detail="Only drivers can create trips")
    
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == trip.vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if vehicle.status != models.VehicleStatus.AVAILABLE:
        raise HTTPException(status_code=400, detail="Vehicle is not available")
    
    if trip.cargo_weight > vehicle.max_load_capacity:
        raise HTTPException(status_code=400, detail=f"Cargo weight ({trip.cargo_weight}kg) exceeds vehicle capacity ({vehicle.max_load_capacity}kg)")
    
    new_trip = models.Trip(
        source=trip.source,
        destination=trip.destination,
        vehicle_id=trip.vehicle_id,
        driver_id=current_user.driver_profile.id,
        cargo_weight=trip.cargo_weight,
        planned_distance=trip.planned_distance,
        status=models.TripStatus.DRAFT
    )
    db.add(new_trip)
    db.commit()
    db.refresh(new_trip)
    return new_trip

@app.put("/trips/{trip_id}/dispatch")
def dispatch_trip(trip_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    
    if current_user.role == models.UserRole.DRIVER and trip.driver_id != current_user.driver_profile.id:
        raise HTTPException(status_code=403, detail="Not your trip")
    
    if trip.status != models.TripStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Only DRAFT trips can be dispatched")
    
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == trip.vehicle_id).first()
    driver = db.query(models.DriverProfile).filter(models.DriverProfile.id == trip.driver_id).first()
    user = db.query(models.User).filter(models.User.id == driver.user_id).first()

    # STRICT VALIDATIONS
    if user.status != models.UserStatus.APPROVED:
        raise HTTPException(status_code=400, detail="Driver is not approved")
    if driver.license_expiry_date and driver.license_expiry_date < datetime.now().date():
        raise HTTPException(status_code=400, detail="Driver license is expired")
    if vehicle.status != models.VehicleStatus.AVAILABLE:
        raise HTTPException(status_code=400, detail="Vehicle is not available")

    trip.status = models.TripStatus.DISPATCHED
    vehicle.status = models.VehicleStatus.ON_TRIP
    driver.operational_status = models.DriverStatus.ON_TRIP
    
    db.commit()
    return {"message": "Trip Dispatched Successfully"}

@app.put("/trips/{trip_id}/complete")
def complete_trip(trip_id: int, trip_data: schemas.TripComplete, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    
    if trip.status != models.TripStatus.DISPATCHED:
        raise HTTPException(status_code=400, detail="Only DISPATCHED trips can be completed")

    trip.status = models.TripStatus.COMPLETED
    
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == trip.vehicle_id).first()
    driver = db.query(models.DriverProfile).filter(models.DriverProfile.id == trip.driver_id).first()
    
    # Validation: Odometer must be greater
    if trip_data.final_odometer < vehicle.odometer:
        raise HTTPException(status_code=400, detail="Final odometer cannot be less than current odometer")
    
    actual_dist = trip_data.final_odometer - vehicle.odometer
    trip.actual_distance = actual_dist
    trip.fuel_consumed_liters = trip_data.fuel_consumed_liters
        
    vehicle.odometer = trip_data.final_odometer
    vehicle.status = models.VehicleStatus.AVAILABLE
    driver.operational_status = models.DriverStatus.AVAILABLE
    
    # Log Fuel Expense
    if trip_data.fuel_consumed_liters > 0 and trip_data.fuel_cost > 0:
        fuel_expense = models.Expense(
            trip_id=trip.id,
            vehicle_id=vehicle.id,
            fuel_liters=trip_data.fuel_consumed_liters,
            cost=trip_data.fuel_cost,
            type="Fuel"
        )
        db.add(fuel_expense)
    
    db.commit()
    return {"message": "Trip Completed Successfully"}

@app.put("/trips/{trip_id}/cancel")
def cancel_trip(trip_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    trip = db.query(models.Trip).filter(models.Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    
    if trip.status not in [models.TripStatus.DRAFT, models.TripStatus.DISPATCHED]:
        raise HTTPException(status_code=400, detail="Only DRAFT or DISPATCHED trips can be cancelled")

    trip.status = models.TripStatus.CANCELLED
    
    # Restore statuses if it was dispatched
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == trip.vehicle_id).first()
    driver = db.query(models.DriverProfile).filter(models.DriverProfile.id == trip.driver_id).first()
    
    if vehicle.status == models.VehicleStatus.ON_TRIP:
        vehicle.status = models.VehicleStatus.AVAILABLE
    if driver.operational_status == models.DriverStatus.ON_TRIP:
        driver.operational_status = models.DriverStatus.AVAILABLE
        
    db.commit()
    return {"message": "Trip Cancelled Successfully"}

# ================= MAINTENANCE & EXPENSE ENDPOINTS =================

class MaintenanceCreate(BaseModel):
    vehicle_id: int
    service: str
    cost: float

@app.post("/maintenance")
def create_maintenance(m: MaintenanceCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [models.UserRole.FLEET_MANAGER, models.UserRole.SAFETY_OFFICER]:
        raise HTTPException(status_code=403, detail="Not authorized to log maintenance")
    
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == m.vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if vehicle.status == models.VehicleStatus.ON_TRIP:
        raise HTTPException(status_code=400, detail="Cannot send a vehicle to maintenance while on trip")

    # Change status to IN SHOP
    vehicle.status = models.VehicleStatus.IN_SHOP

    log = models.MaintenanceLog(
        vehicle_id=m.vehicle_id,
        service=m.service,
        cost=m.cost,
        status="Active"
    )
    db.add(log)
    
    # Also log as an expense
    expense = models.Expense(
        vehicle_id=m.vehicle_id,
        cost=m.cost,
        type="Maintenance"
    )
    db.add(expense)

    db.commit()
    return {"message": "Maintenance logged and Vehicle is now In Shop"}

@app.put("/maintenance/{log_id}/close")
def close_maintenance(log_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    log = db.query(models.MaintenanceLog).filter(models.MaintenanceLog.id == log_id).first()
    if not log or log.status == "Completed":
        raise HTTPException(status_code=404, detail="Maintenance log not active or not found")
    
    log.status = "Completed"
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == log.vehicle_id).first()
    vehicle.status = models.VehicleStatus.AVAILABLE
    db.commit()
    return {"message": "Maintenance completed, vehicle is available"}

@app.get("/expenses")
def get_expenses(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.Expense).all()

@app.get("/maintenance")
def get_maintenance(db: Session = Depends(database.get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.MaintenanceLog).all()
