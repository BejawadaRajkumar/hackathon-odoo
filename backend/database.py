from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Make sure to create a database named 'transitops' in your MySQL server.
# You may need to change the password and username based on your local setup.
SQLALCHEMY_DATABASE_URL = "mysql+pymysql://root:sunny123@localhost/transitops"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
