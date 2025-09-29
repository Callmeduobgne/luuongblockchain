#!/usr/bin/env python3
"""
Script to create admin user in MongoDB
"""
import os
import sys
from datetime import datetime
from pymongo import MongoClient
from werkzeug.security import generate_password_hash

# MongoDB connection
MONGODB_URI = "mongodb://ibn_admin:YZIxjwUt5d8UAXXTa9zSpSare@mongodb:27017/ibn?authSource=admin"

def create_admin_user():
    try:
        # Connect to MongoDB
        client = MongoClient(MONGODB_URI)
        db = client.ibn
        
        # Check if admin user already exists
        existing_user = db.users.find_one({"email": "admin@ibn.com"})
        if existing_user:
            print("Admin user already exists. Updating password...")
            # Update password
            password_hash = generate_password_hash("admin123")
            db.users.update_one(
                {"email": "admin@ibn.com"},
                {"$set": {
                    "password_hash": password_hash,
                    "updated_at": datetime.utcnow()
                }}
            )
            print("Admin password updated successfully!")
        else:
            print("Creating new admin user...")
            # Create new admin user
            password_hash = generate_password_hash("admin123")
            
            admin_user = {
                "email": "admin@ibn.com",
                "name": "System Administrator",
                "role": "admin",
                "password_hash": password_hash,
                "avatar": "SA",
                "status": "Active",
                "fabric_identity": {
                    "msp_id": "IbnMSP",
                    "certificate": None,
                    "private_key": None,
                    "enrolled": False
                },
                "projects": [],
                "permissions": {
                    "can_create_channel": True,
                    "can_deploy_chaincode": True,
                    "can_manage_users": True,
                    "can_manage_projects": True,
                    "can_view_analytics": True,
                    "can_manage_security": True,
                    "can_view_logs": True
                },
                "failed_login_attempts": 0,
                "last_login": None,
                "login_history": [],
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "created_by": "system"
            }
            
            result = db.users.insert_one(admin_user)
            print(f"Admin user created successfully with ID: {result.inserted_id}")
        
        # Verify user creation
        user = db.users.find_one({"email": "admin@ibn.com"}, {"email": 1, "name": 1, "role": 1})
        print(f"Verification - User found: {user}")
        
        client.close()
        return True
        
    except Exception as e:
        print(f"Error creating admin user: {str(e)}")
        return False

if __name__ == "__main__":
    success = create_admin_user()
    sys.exit(0 if success else 1)
