#!/usr/bin/env python3
"""
Database Setup Script for IBN Network
Sets up MongoDB connection and seeds initial data
"""

import os
import sys
import subprocess
import time
from datetime import datetime, timezone

# Add the parent directory to the path so we can import our modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def check_mongodb_running():
    """Check if MongoDB is running"""
    try:
        from pymongo import MongoClient
        client = MongoClient('mongodb://localhost:27017/', serverSelectionTimeoutMS=2000)
        client.admin.command('ping')
        print("✅ MongoDB is running")
        return True
    except Exception as e:
        print(f"❌ MongoDB is not running: {e}")
        return False

def start_mongodb():
    """Start MongoDB if not running"""
    if check_mongodb_running():
        return True
    
    print("🚀 Starting MongoDB...")
    
    try:
        # Try to start MongoDB using different methods
        commands = [
            ['brew', 'services', 'start', 'mongodb-community'],  # macOS with Homebrew
            ['sudo', 'systemctl', 'start', 'mongod'],            # Linux systemd
            ['sudo', 'service', 'mongod', 'start'],              # Linux service
            ['mongod', '--dbpath', '/tmp/mongodb']               # Direct start with temp path
        ]
        
        for cmd in commands:
            try:
                print(f"Trying: {' '.join(cmd)}")
                result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
                if result.returncode == 0:
                    print(f"✅ MongoDB started with: {' '.join(cmd)}")
                    time.sleep(3)  # Wait for MongoDB to fully start
                    if check_mongodb_running():
                        return True
            except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.CalledProcessError) as e:
                print(f"❌ Failed with {' '.join(cmd)}: {e}")
                continue
        
        print("❌ Could not start MongoDB automatically")
        print("Please start MongoDB manually:")
        print("  - macOS: brew services start mongodb-community")
        print("  - Linux: sudo systemctl start mongod")
        print("  - Windows: net start MongoDB")
        return False
        
    except Exception as e:
        print(f"❌ Error starting MongoDB: {e}")
        return False

def setup_database():
    """Setup database with initial data"""
    try:
        # Load environment variables
        from dotenv import load_dotenv
        load_dotenv('.env')
        if os.path.exists('.env.local'):
            load_dotenv('.env.local', override=True)
        
        # Initialize Flask app context
        from flask import Flask
        app = Flask(__name__)
        
        # Configure app
        app.config['MONGODB_URI'] = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/ibn_network_dev')
        app.config['USE_REAL_DATABASE'] = 'true'
        
        with app.app_context():
            # Initialize database
            from config.database import Database
            Database.initialize()
            
            if Database.db is None:
                print("❌ Database connection failed")
                return False
            
            print("✅ Database connected successfully")
            
            # Check if data already exists
            users_collection = Database.get_collection('users')
            if users_collection is not None and users_collection.count_documents({}) > 0:
                print("📊 Database already has data")
                choice = input("Do you want to reset and reseed the database? (y/N): ").lower()
                if choice == 'y':
                    print("🗑️ Clearing existing data...")
                    # Clear collections
                    for collection_name in ['users', 'activities', 'projects', 'channels']:
                        collection = Database.get_collection(collection_name)
                        if collection is not None:
                            collection.delete_many({})
                            print(f"  Cleared {collection_name}")
                else:
                    print("Keeping existing data")
                    return True
            
            # Seed initial data
            print("🌱 Seeding initial data...")
            seed_success = seed_initial_data()
            
            if seed_success:
                print("🎉 Database setup completed successfully!")
                return True
            else:
                print("❌ Database seeding failed")
                return False
                
    except Exception as e:
        print(f"❌ Database setup failed: {e}")
        return False

def seed_initial_data():
    """Seed the database with initial data"""
    try:
        from models.user import User
        from models.activity import Activity
        
        # Create admin user
        user_model = User()
        admin_result = user_model.create_user({
            'name': 'Admin User',
            'email': 'admin@ibn.com',
            'password': 'admin123',
            'role': 'admin'
        })
        
        if admin_result['success']:
            print("✅ Created admin user (admin@ibn.com / admin123)")
            admin_user = admin_result['user']
            
            # Log admin creation activity
            activity_model = Activity()
            activity_model.log_activity({
                'user_id': admin_user['id'],
                'user_name': admin_user['name'],
                'type': 'user_created',
                'description': 'Admin user account created',
                'status': 'success'
            })
        else:
            print(f"❌ Failed to create admin user: {admin_result['message']}")
        
        # Create sample developer user
        dev_result = user_model.create_user({
            'name': 'Developer User',
            'email': 'dev@ibn.com',
            'password': 'dev123',
            'role': 'developer'
        })
        
        if dev_result['success']:
            print("✅ Created developer user (dev@ibn.com / dev123)")
            dev_user = dev_result['user']
            
            # Log developer creation activity
            activity_model.log_activity({
                'user_id': dev_user['id'],
                'user_name': dev_user['name'],
                'type': 'user_created',
                'description': 'Developer user account created',
                'status': 'success'
            })
        else:
            print(f"❌ Failed to create developer user: {dev_result['message']}")
        
        # Create sample leader user
        leader_result = user_model.create_user({
            'name': 'Leader User',
            'email': 'leader@ibn.com',
            'password': 'leader123',
            'role': 'leader'
        })
        
        if leader_result['success']:
            print("✅ Created leader user (leader@ibn.com / leader123)")
            leader_user = leader_result['user']
            
            # Log leader creation activity
            activity_model.log_activity({
                'user_id': leader_user['id'],
                'user_name': leader_user['name'],
                'type': 'user_created',
                'description': 'Leader user account created',
                'status': 'success'
            })
        else:
            print(f"❌ Failed to create leader user: {leader_result['message']}")
        
        # Create some sample activities
        sample_activities = [
            {
                'user_id': admin_user['id'] if admin_result['success'] else 'admin',
                'user_name': 'Admin User',
                'type': 'system_setup',
                'description': 'Initial system setup completed',
                'status': 'success'
            },
            {
                'user_id': dev_user['id'] if dev_result['success'] else 'dev',
                'user_name': 'Developer User',
                'type': 'login',
                'description': 'First login to the system',
                'status': 'success'
            }
        ]
        
        for activity_data in sample_activities:
            result = activity_model.log_activity(activity_data)
            if result['success']:
                print(f"✅ Created activity: {activity_data['description']}")
        
        return True
        
    except Exception as e:
        print(f"❌ Error seeding data: {e}")
        return False

def main():
    """Main setup function"""
    print("🚀 IBN Network Database Setup")
    print("=" * 40)
    
    # Check if MongoDB is running, start if needed
    if not start_mongodb():
        print("❌ Cannot proceed without MongoDB")
        return False
    
    # Setup database and seed data
    if setup_database():
        print("\n🎉 Setup completed successfully!")
        print("\nYou can now:")
        print("  1. Start the backend server: python app.py")
        print("  2. Login with:")
        print("     - Admin: admin@ibn.com / admin123")
        print("     - Developer: dev@ibn.com / dev123")
        print("     - Leader: leader@ibn.com / leader123")
        return True
    else:
        print("\n❌ Setup failed")
        return False

if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
