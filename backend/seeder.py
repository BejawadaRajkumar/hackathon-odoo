import datetime
import random
from sqlalchemy.orm import Session
import models, database
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

# Realistic Indian city pairs for routes
ROUTES = [
    ("Mumbai", "Pune"), ("Delhi", "Jaipur"), ("Bangalore", "Chennai"),
    ("Hyderabad", "Vijayawada"), ("Ahmedabad", "Surat"), ("Kolkata", "Patna"),
    ("Lucknow", "Kanpur"), ("Indore", "Bhopal"), ("Nagpur", "Aurangabad"),
    ("Kochi", "Coimbatore"), ("Vizag", "Rajahmundry"), ("Goa", "Hubli"),
    ("Mysore", "Mangalore"), ("Raipur", "Bilaspur"), ("Dehradun", "Haridwar"),
    ("Jaipur", "Udaipur"), ("Gandhinagar", "Rajkot"), ("Nashik", "Shirdi"),
    ("Ranchi", "Jamshedpur"), ("Bhubaneswar", "Cuttack"),
]

def seed():
    print("Dropping and recreating all tables...")
    models.Base.metadata.drop_all(bind=database.engine)
    models.Base.metadata.create_all(bind=database.engine)

    db = database.SessionLocal()

    try:
        # ============ CORE ADMIN USERS ============
        hashed = get_password_hash("password")
        fm = models.User(username="admin", full_name="Rajesh Sharma", hashed_password=hashed, role=models.UserRole.FLEET_MANAGER, status=models.UserStatus.APPROVED)
        so = models.User(username="safety", full_name="Priya Menon", hashed_password=hashed, role=models.UserRole.SAFETY_OFFICER, status=models.UserStatus.APPROVED)
        fa = models.User(username="finance", full_name="Amit Verma", hashed_password=hashed, role=models.UserRole.FINANCIAL_ANALYST, status=models.UserStatus.APPROVED)
        db.add_all([fm, so, fa])
        db.commit()

        # ============ 30 DRIVERS ============
        first_names = ["Vikram", "Suresh", "Manoj", "Kiran", "Deepak", "Rahul", "Sanjay", "Arun", "Naveen", "Ganesh",
                       "Ravi", "Mohan", "Ajay", "Prasad", "Venkat", "Harish", "Ramesh", "Gopal", "Anand", "Dinesh",
                       "Satish", "Yogesh", "Ashok", "Balaji", "Chandra", "Girish", "Hari", "Jayant", "Kamal", "Lakshman"]
        last_names = ["Kumar", "Singh", "Reddy", "Patel", "Yadav", "Gupta", "Sharma", "Nair", "Rao", "Mishra",
                      "Joshi", "Tiwari", "Chauhan", "Pillai", "Iyer", "Das", "Bhat", "Pandey", "Mehta", "Shah"]
        
        driver_profiles = []
        for i in range(1, 31):
            name = f"{first_names[i-1]} {random.choice(last_names)}"
            status = random.choices([models.UserStatus.APPROVED, models.UserStatus.PENDING, models.UserStatus.REJECTED], weights=[80, 15, 5])[0]
            
            d = models.User(username=f"driver{i}", full_name=name, hashed_password=hashed, role=models.UserRole.DRIVER, status=status)
            db.add(d)
            db.commit()
            db.refresh(d)
            
            is_expired = random.random() < 0.08
            exp_year = random.randint(2023, 2024) if is_expired else random.randint(2026, 2030)
            op_status = random.choices([models.DriverStatus.AVAILABLE, models.DriverStatus.OFF_DUTY, models.DriverStatus.ON_TRIP], weights=[60, 25, 15])[0]
            
            dp = models.DriverProfile(
                user_id=d.id,
                license_number=f"DL-{random.choice(['MH','DL','KA','TN','GJ','AP','TS','RJ'])}-{random.randint(2015,2024)}-{100000 + i}",
                license_category=random.choice(["LMV", "HMV", "MCWG", "HTV"]),
                license_expiry_date=datetime.date(exp_year, random.randint(1, 12), random.randint(1, 28)),
                contact_number=f"+91 {random.randint(70000, 99999)} {random.randint(10000, 99999)}",
                safety_score=random.randint(55, 100),
                operational_status=op_status
            )
            db.add(dp)
            db.commit()
            db.refresh(dp)
            driver_profiles.append(dp)
        
        # ============ 30 VEHICLES ============
        vehicle_data = [
            ("Ford Transit 350", "Van"), ("Tata Ace Gold", "Mini"), ("Volvo FH 460", "Truck"),
            ("Mercedes Sprinter", "Van"), ("Scania R450", "Truck"), ("Isuzu N-Series", "Mini"),
            ("Hino 500 FC", "Truck"), ("MAN TGX 18.500", "Truck"), ("DAF XF 530", "Truck"),
            ("Kenworth T680", "Truck"), ("Tata 407 Gold", "Mini"), ("Ashok Leyland Boss", "Truck"),
            ("Eicher Pro 3019", "Truck"), ("BharatBenz 1617", "Truck"), ("Mahindra Bolero Pickup", "Mini"),
            ("Force Traveller", "Van"), ("Toyota Dyna", "Mini"), ("Mitsubishi Canter", "Mini"),
            ("Tata Ultra 1918", "Truck"), ("Volvo FM 380", "Truck"), ("Piaggio Ape", "Mini"),
            ("Ford E-Transit", "Van"), ("Tata Intra V30", "Mini"), ("Eicher Pro 2059", "Truck"),
            ("Ashok Leyland Dost", "Mini"), ("Mercedes Actros", "Truck"), ("Scania P410", "Truck"),
            ("Tata Signa 4825", "Truck"), ("BharatBenz 3523", "Truck"), ("Isuzu D-Max", "Van"),
        ]
        
        state_codes = ["MH", "DL", "KA", "TN", "GJ", "AP", "TS", "RJ", "UP", "MP"]
        vehicles = []
        for i in range(30):
            brand, vtype = vehicle_data[i]
            v_status = random.choices([models.VehicleStatus.AVAILABLE, models.VehicleStatus.ON_TRIP, models.VehicleStatus.IN_SHOP, models.VehicleStatus.RETIRED], weights=[60, 20, 15, 5])[0]
            
            v = models.Vehicle(
                registration_number=f"{random.choice(state_codes)}-{random.randint(1,30):02d}-{chr(random.randint(65,90))}{chr(random.randint(65,90))}-{random.randint(1000,9999)}",
                name_model=brand,
                type=vtype,
                max_load_capacity=random.choice([500, 750, 1000, 1500, 2000, 3000, 5000, 8000, 10000, 15000]),
                odometer=random.randint(5000, 250000),
                acquisition_cost=random.randint(300000, 5000000),
                status=v_status
            )
            db.add(v)
            db.commit()
            db.refresh(v)
            vehicles.append(v)
        
        # ============ 40 TRIPS (mix of completed, dispatched, draft, cancelled) ============
        available_drivers = [dp for dp in driver_profiles if dp.operational_status == models.DriverStatus.AVAILABLE]
        available_vehicles = [v for v in vehicles if v.status == models.VehicleStatus.AVAILABLE]
        
        for i in range(40):
            route = random.choice(ROUTES)
            src, dst = route if random.random() > 0.5 else (route[1], route[0])
            
            vid = random.choice(vehicles).id
            did = random.choice(driver_profiles).id
            veh = db.query(models.Vehicle).filter(models.Vehicle.id == vid).first()
            cargo = round(random.uniform(100, veh.max_load_capacity * 0.9), 1)
            planned_dist = random.randint(80, 1200)
            
            # Decide trip status
            trip_status = random.choices(
                [models.TripStatus.COMPLETED, models.TripStatus.DISPATCHED, models.TripStatus.DRAFT, models.TripStatus.CANCELLED],
                weights=[50, 15, 20, 15]
            )[0]
            
            actual_dist = None
            fuel_liters = None
            if trip_status == models.TripStatus.COMPLETED:
                actual_dist = round(planned_dist * random.uniform(0.95, 1.1), 1)
                fuel_liters = round(actual_dist / random.uniform(4, 10), 2)  # 4-10 km/l efficiency
            
            created = datetime.datetime(2026, random.randint(1, 7), random.randint(1, 28), random.randint(6, 20), random.randint(0, 59))
            
            trip = models.Trip(
                source=src,
                destination=dst,
                vehicle_id=vid,
                driver_id=did,
                cargo_weight=cargo,
                planned_distance=planned_dist,
                status=trip_status,
                actual_distance=actual_dist,
                fuel_consumed_liters=fuel_liters,
                created_at=created
            )
            db.add(trip)
            db.commit()
            db.refresh(trip)
            
            # If completed, generate Fuel expense
            if trip_status == models.TripStatus.COMPLETED and fuel_liters:
                fuel_cost = round(fuel_liters * random.uniform(95, 110), 2)  # Rs 95-110 per litre
                fuel_exp = models.Expense(
                    trip_id=trip.id,
                    vehicle_id=vid,
                    fuel_liters=fuel_liters,
                    cost=fuel_cost,
                    type="Fuel",
                    date=created.date()
                )
                db.add(fuel_exp)
                
                # 30% chance of toll expense on completed trip
                if random.random() < 0.3:
                    toll_exp = models.Expense(
                        trip_id=trip.id,
                        vehicle_id=vid,
                        cost=round(random.uniform(200, 2500), 2),
                        type="Toll",
                        date=created.date()
                    )
                    db.add(toll_exp)
        
        db.commit()
        
        # ============ 10 MAINTENANCE LOGS ============
        services = ["Oil Change", "Brake Pad Replacement", "Tyre Rotation", "Engine Tune-Up",
                     "Clutch Repair", "Battery Replacement", "AC Servicing", "Suspension Check",
                     "Wheel Alignment", "Full Service"]
        
        for i in range(10):
            v = random.choice(vehicles)
            maint_status = random.choice(["Active", "Completed"])
            cost = round(random.uniform(2000, 50000), 2)
            maint_date = datetime.date(2026, random.randint(1, 7), random.randint(1, 28))
            
            log = models.MaintenanceLog(
                vehicle_id=v.id,
                service=random.choice(services),
                cost=cost,
                date=maint_date,
                status=maint_status
            )
            db.add(log)
            
            # Also log as maintenance expense
            maint_exp = models.Expense(
                vehicle_id=v.id,
                cost=cost,
                type="Maintenance",
                date=maint_date
            )
            db.add(maint_exp)
        
        db.commit()
        
        total_expenses = db.query(models.Expense).count()
        total_trips = db.query(models.Trip).count()
        total_maint = db.query(models.MaintenanceLog).count()
        
        print(f"\n{'='*50}")
        print(f"Database seeded successfully!")
        print(f"{'='*50}")
        print(f"  Users:        3 admins + 30 drivers = 33")
        print(f"  Vehicles:     30")
        print(f"  Trips:        {total_trips}")
        print(f"  Expenses:     {total_expenses}")
        print(f"  Maintenance:  {total_maint}")
        print(f"{'='*50}")
        print(f"  Fleet Manager:     admin / password")
        print(f"  Safety Officer:    safety / password")
        print(f"  Financial Analyst: finance / password")
        print(f"  Drivers:           driver1-driver30 / password")
        print(f"{'='*50}\n")

    except Exception as e:
        print(f"Error seeding database: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed()
