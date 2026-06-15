from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# MySQL Connection URL
DATABASE_URL = "mysql+pymysql://root:password@localhost/ai_calling"

# Create Engine
engine = create_engine(
    DATABASE_URL,
    echo=True
)

# Session Factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


class Database:

    def connect(self):

        try:

            db = SessionLocal()

            return {
                "status": "database_connected"
            }

        except Exception as e:

            return {
                "status": "connection_failed",
                "error": str(e)
            }