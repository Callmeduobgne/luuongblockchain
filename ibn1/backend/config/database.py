from pymongo import MongoClient
from flask import current_app
import time

class Database:
    client = None
    db = None
    
    @staticmethod
    def initialize():
        max_retries = 3
        retry_delay = 2
        
        for attempt in range(max_retries):
            try:
                mongodb_uri = current_app.config['MONGODB_URI']
                use_real_db = current_app.config.get('USE_REAL_DATABASE', 'false').lower() == 'true'

                print(f"🔄 Connecting to MongoDB (attempt {attempt + 1}/{max_retries}): {mongodb_uri}")
                print(f"Use real database: {use_real_db}")

                Database.client = MongoClient(
                    mongodb_uri, 
                    serverSelectionTimeoutMS=5000,
                    maxPoolSize=10,  # Maximum number of connections
                    minPoolSize=1,   # Minimum number of connections
                    maxIdleTimeMS=30000,  # Close connections after 30 seconds of inactivity
                    connectTimeoutMS=10000,  # Connection timeout
                    socketTimeoutMS=20000,   # Socket timeout
                    retryWrites=True,       # Retry failed writes
                    retryReads=True         # Retry failed reads
                )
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
                return

            except Exception as e:
                print(f"❌ MongoDB connection failed (attempt {attempt + 1}/{max_retries}): {e}")
                
                if attempt == max_retries - 1:  # Last attempt
                    use_real_db = current_app.config.get('USE_REAL_DATABASE', 'false').lower() == 'true'
                    
                    if use_real_db:
                        print("Real database required but connection failed. Exiting.")
                        raise e
                    else:
                        print("⚠️ Running in mock mode without database")
                        Database.client = None
                        Database.db = None
                        return
                else:
                    print(f"⏳ Retrying in {retry_delay} seconds...")
                    time.sleep(retry_delay)
    
    @staticmethod
    def create_indexes():
        if Database.client is None or Database.db is None:
            print("Skipping index creation - no database connection")
            return

        try:
            # Test database connection first
            Database.client.admin.command('ping')
            print("Database connection successful")

            def ensure_ttl_index(collection, field, seconds, name):
                try:
                    coll = Database.db[collection]
                    existing = list(coll.list_indexes())
                    
                    # Check for existing index with same name
                    for idx in existing:
                        if idx.get('name') == name:
                            if idx.get('expireAfterSeconds') != seconds:
                                coll.drop_index(name)
                                break
                            else:
                                return  # Index already correct
                    
                    # Check for conflicting indexes on same field
                    for idx in existing:
                        key_pattern = idx.get('key')
                        if key_pattern and list(key_pattern.items()) == [(field, 1)] and idx.get('name') != name:
                            if idx.get('expireAfterSeconds') != seconds:
                                coll.drop_index(idx['name'])
                                break
                    
                    # Create the TTL index
                    coll.create_index(
                        [(field, 1)],
                        expireAfterSeconds=seconds,
                        name=name
                    )
                except Exception as e:
                    print(f"Error creating TTL index for {collection}.{field}: {e}")
                    pass

            # User indexes (idempotent)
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
            # Optional TTL for activities (e.g., 180 days) if configured
            try:
                import os
                ttl_days = int(os.getenv('ACTIVITY_TTL_DAYS', '0'))
                if ttl_days > 0:
                    ensure_ttl_index('activities', 'timestamp', ttl_days * 24 * 3600, 'activities_ttl')
            except Exception:
                pass

            # Security logs TTL (e.g., 365 days) if configured
            try:
                import os
                ttl_days = int(os.getenv('SECURITY_LOG_TTL_DAYS', '0'))
                if ttl_days > 0:
                    ensure_ttl_index('security_logs', 'timestamp', ttl_days * 24 * 3600, 'security_logs_ttl')
            except Exception:
                pass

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
