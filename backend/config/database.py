from pymongo import MongoClient
from flask import current_app

class Database:
    client = None
    db = None
    
    @staticmethod
    def initialize():
        try:
            mongodb_uri = current_app.config['MONGODB_URI']
            use_real_db = current_app.config.get('USE_REAL_DATABASE', 'false').lower() == 'true'

            print(f"Connecting to MongoDB: {mongodb_uri}")
            print(f"Use real database: {use_real_db}")

            Database.client = MongoClient(mongodb_uri, serverSelectionTimeoutMS=5000)
            # Extract database name from URI
            if '/' in mongodb_uri:
                db_name = mongodb_uri.split('/')[-1]
                if '?' in db_name:
                    db_name = db_name.split('?')[0]
            else:
                db_name = 'ibn'  # fallback
            Database.db = Database.client[db_name]

            # Test connection
            Database.client.admin.command('ping')
            print("✅ MongoDB connection successful")

            # Create indexes for better performance
            Database.create_indexes()

        except Exception as e:
            print(f"❌ MongoDB connection failed: {e}")
            use_real_db = current_app.config.get('USE_REAL_DATABASE', 'false').lower() == 'true'

            if use_real_db:
                print("Real database required but connection failed. Exiting.")
                raise e
            else:
                print("Running in mock mode without database")
                Database.client = None
                Database.db = None
    
    @staticmethod
    def create_indexes():
        if Database.client is None or Database.db is None:
            print("Skipping index creation - no database connection")
            return

        try:
            # Test database connection first
            Database.client.admin.command('ping')
            print("Database connection successful")

            # User indexes
            Database.db.users.create_index("email", unique=True)
            Database.db.users.create_index("role")

            # Project indexes
            Database.db.projects.create_index("name")
            Database.db.projects.create_index("status")
            Database.db.projects.create_index("created_by")

            # Channel indexes
            Database.db.channels.create_index("name", unique=True)
            Database.db.channels.create_index("status")

            # Chaincode indexes
            Database.db.chaincodes.create_index("name")
            Database.db.chaincodes.create_index("channel_id")
            Database.db.chaincodes.create_index("deployment_status")

            # Activity indexes
            Database.db.activities.create_index("timestamp")
            Database.db.activities.create_index("user_id")
            Database.db.activities.create_index("type")

            print("Database indexes created successfully")
        except Exception as e:
            print(f"Error creating indexes: {e}")
            # Don't fail startup if indexes can't be created
            pass
    
    @staticmethod
    def get_collection(name):
        if Database.db is None:
            print(f"Warning: No database connection, returning None for collection {name}")
            return None
        return Database.db[name]
