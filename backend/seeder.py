import datetime
from sqlalchemy.orm import Session
import models, database
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

def seed():
    print("Dropping and recreating all tables...")
    models.Base.metadata.drop_all(bind=database.engine)
    models.Base.metadata.create_all(bind=database.engine)

    db = database.SessionLocal()

    try:
        # Create Fleet Manager
        fm = models.User(
            username="admin",
            full_name="Alice Admin",
            hashed_password=get_password_hash("password"),
            role=models.UserRole.FLEET_MANAGER,
            status=models.UserStatus.APPROVED
        )
        db.add(fm)

        # Create Drivers
        d1 = models.User(
            username="driver1",
            full_name="Bob Driver",
            hashed_password=get_password_hash("password"),
            role=models.UserRole.DRIVER,
            status=models.UserStatus.APPROVED
        )
        db.add(d1)
        db.commit()
        db.refresh(d1)
        
        dp1 = models.DriverProfile(
            user_id=d1.id,
            license_number="DL-123456",
            license_category="HMV",
            license_expiry_date=datetime.date(2028, 12, 31),
            contact_number="1234567890",
            safety_score=95,
            operational_status=models.DriverStatus.AVAILABLE
        )
        db.add(dp1)

        d2 = models.User(
            username="driver2",
            full_name="Charlie Driver",
            hashed_password=get_password_hash("password"),
            role=models.UserRole.DRIVER,
            status=models.UserStatus.PENDING
        )
        db.add(d2)
        db.commit()
        db.refresh(d2)
        
        dp2 = models.DriverProfile(
            user_id=d2.id,
            license_number="DL-654321",
            license_category="LMV",
            license_expiry_date=datetime.date(2025, 5, 20),
            contact_number="0987654321",
            safety_score=88,
            operational_status=models.DriverStatus.OFF_DUTY
        )
        db.add(dp2)

        # Create Vehicles
        v1 = models.Vehicle(
            registration_number="VAN-05",
            name_model="Ford Transit",
            type="Van",
            max_load_capacity=500.0,
            odometer=14000,
            acquisition_cost=620000,
            status=models.VehicleStatus.AVAILABLE
        )
        v2 = models.Vehicle(
            registration_number="TRUCK-11",
            name_model="Volvo FH",
            type="Truck",
            max_load_capacity=5000.0,
            odometer=182000,
            acquisition_cost=2450000,
            status=models.VehicleStatus.ON_TRIP
        )
        v3 = models.Vehicle(
            registration_number="MINI-03",
            name_model="Tata Ace",
            type="Mini",
            max_load_capacity=1000.0,
            odometer=66000,
            acquisition_cost=410000,
            status=models.VehicleStatus.IN_SHOP
        )
        db.add_all([v1, v2, v3])

        db.commit()
        print("Database seeded successfully with dummy users, drivers, and vehicles!")
        print("- Fleet Manager: admin / password")
        print("- Driver (Approved): driver1 / password")
        print("- Driver (Pending): driver2 / password")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed()
