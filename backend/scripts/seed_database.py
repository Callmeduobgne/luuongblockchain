#!/usr/bin/env python3
"""
Database seeding script for IBN Blockchain Network
Tạo initial data cho development và testing
"""

import os
import sys
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

# Add parent directory to path to import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pymongo import MongoClient
from config.database import Database
from config import config

def connect_to_database():
    """Connect to MongoDB database"""
    try:
        # Use same MongoDB as backend - port 27017
        mongodb_uri = "mongodb://localhost:27017/ibn_dev"
        client = MongoClient(mongodb_uri)
        db = client.ibn_dev

        # Test connection
        client.admin.command('ping')
        print(f"✅ Connected to MongoDB: {mongodb_uri}")
        return db
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        return None

def seed_users(db):
    """Seed initial users"""
    print("🌱 Seeding users...")
    
    users_collection = db.users
    
    # Clear existing users
    users_collection.delete_many({})
    
    # Create admin user
    admin_user = {
        "email": "admin@ibn.com",
        "name": "System Administrator",
        "role": "admin",
        "password_hash": generate_password_hash("admin123"),
        "avatar": "SA",
        "status": "Active",
        "permissions": {
            "user_management": True,
            "project_management": True,
            "channel_management": True,
            "chaincode_management": True,
            "system_admin": True
        },
        "fabric_identity": {
            "msp_id": "IbnMSP",
            "cert_path": "/crypto/users/admin/msp/signcerts/cert.pem",
            "key_path": "/crypto/users/admin/msp/keystore/key.pem"
        },
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "last_login": datetime.utcnow() - timedelta(hours=1)
    }
    
    # Create developer users
    developers = [
        {
            "email": "john.doe@ibn.com",
            "name": "John Doe",
            "role": "developer",
            "password_hash": generate_password_hash("developer123"),
            "avatar": "JD",
            "status": "Active",
            "permissions": {
                "user_management": False,
                "project_management": True,
                "channel_management": True,
                "chaincode_management": True,
                "system_admin": False
            },
            "fabric_identity": {
                "msp_id": "IbnMSP",
                "cert_path": "/crypto/users/john/msp/signcerts/cert.pem",
                "key_path": "/crypto/users/john/msp/keystore/key.pem"
            },
            "created_at": datetime.utcnow() - timedelta(days=5),
            "updated_at": datetime.utcnow() - timedelta(days=1),
            "last_login": datetime.utcnow() - timedelta(minutes=30)
        },
        {
            "email": "alice.smith@ibn.com",
            "name": "Alice Smith",
            "role": "leader",
            "password_hash": generate_password_hash("leader123"),
            "avatar": "AS",
            "status": "Active",
            "permissions": {
                "user_management": True,
                "project_management": True,
                "channel_management": True,
                "chaincode_management": True,
                "system_admin": False
            },
            "fabric_identity": {
                "msp_id": "IbnMSP",
                "cert_path": "/crypto/users/alice/msp/signcerts/cert.pem",
                "key_path": "/crypto/users/alice/msp/keystore/key.pem"
            },
            "created_at": datetime.utcnow() - timedelta(days=10),
            "updated_at": datetime.utcnow() - timedelta(hours=2),
            "last_login": datetime.utcnow() - timedelta(minutes=5)
        },
        {
            "email": "bob.johnson@ibn.com",
            "name": "Bob Johnson",
            "role": "developer",
            "password_hash": generate_password_hash("developer123"),
            "avatar": "BJ",
            "status": "Inactive",
            "permissions": {
                "user_management": False,
                "project_management": True,
                "channel_management": False,
                "chaincode_management": True,
                "system_admin": False
            },
            "fabric_identity": {
                "msp_id": "IbnMSP",
                "cert_path": "/crypto/users/bob/msp/signcerts/cert.pem",
                "key_path": "/crypto/users/bob/msp/keystore/key.pem"
            },
            "created_at": datetime.utcnow() - timedelta(days=15),
            "updated_at": datetime.utcnow() - timedelta(days=3),
            "last_login": datetime.utcnow() - timedelta(days=2)
        }
    ]
    
    # Insert users
    result = users_collection.insert_one(admin_user)
    print(f"   ✅ Created admin user: {admin_user['email']}")
    
    for dev in developers:
        result = users_collection.insert_one(dev)
        print(f"   ✅ Created user: {dev['email']} ({dev['role']})")
    
    print(f"   📊 Total users created: {len(developers) + 1}")

def seed_projects(db):
    """Seed initial projects"""
    print("🌱 Seeding projects...")
    
    projects_collection = db.projects
    
    # Clear existing projects
    projects_collection.delete_many({})
    
    projects = [
        {
            "name": "Supply Chain Management",
            "description": "Blockchain-based supply chain tracking and verification system",
            "status": "Active",
            "created_by": "admin@ibn.com",
            "members": ["admin@ibn.com", "john.doe@ibn.com", "alice.smith@ibn.com"],
            "channels": ["supply-chain-channel"],
            "chaincodes": ["supply-chain-cc"],
            "created_at": datetime.utcnow() - timedelta(days=30),
            "updated_at": datetime.utcnow() - timedelta(days=1)
        },
        {
            "name": "Financial Services",
            "description": "Digital payment and lending platform on blockchain",
            "status": "Active",
            "created_by": "alice.smith@ibn.com",
            "members": ["alice.smith@ibn.com", "bob.johnson@ibn.com"],
            "channels": ["finance-channel"],
            "chaincodes": ["payment-cc", "lending-cc"],
            "created_at": datetime.utcnow() - timedelta(days=20),
            "updated_at": datetime.utcnow() - timedelta(hours=6)
        },
        {
            "name": "Healthcare Records",
            "description": "Secure patient data management and sharing",
            "status": "Development",
            "created_by": "john.doe@ibn.com",
            "members": ["john.doe@ibn.com"],
            "channels": ["healthcare-channel"],
            "chaincodes": ["patient-records-cc"],
            "created_at": datetime.utcnow() - timedelta(days=10),
            "updated_at": datetime.utcnow() - timedelta(hours=12)
        }
    ]
    
    for project in projects:
        result = projects_collection.insert_one(project)
        print(f"   ✅ Created project: {project['name']}")
    
    print(f"   📊 Total projects created: {len(projects)}")

def seed_channels(db):
    """Seed initial channels"""
    print("🌱 Seeding channels...")
    
    channels_collection = db.channels
    
    # Clear existing channels
    channels_collection.delete_many({})
    
    channels = [
        {
            "name": "supply-chain-channel",
            "description": "Channel for supply chain management",
            "organizations": ["IbnMSP", "SupplierMSP", "ManufacturerMSP"],
            "peers": ["peer0.ibn.com", "peer1.ibn.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": 1250,
            "transaction_count": 5420,
            "created_at": datetime.utcnow() - timedelta(days=25),
            "updated_at": datetime.utcnow() - timedelta(minutes=30)
        },
        {
            "name": "finance-channel",
            "description": "Channel for financial services",
            "organizations": ["IbnMSP", "BankMSP"],
            "peers": ["peer0.ibn.com", "peer0.bank.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": 890,
            "transaction_count": 3210,
            "created_at": datetime.utcnow() - timedelta(days=18),
            "updated_at": datetime.utcnow() - timedelta(hours=2)
        },
        {
            "name": "healthcare-channel",
            "description": "Channel for healthcare records",
            "organizations": ["IbnMSP", "HospitalMSP"],
            "peers": ["peer0.ibn.com", "peer0.hospital.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Development",
            "block_height": 45,
            "transaction_count": 120,
            "created_at": datetime.utcnow() - timedelta(days=8),
            "updated_at": datetime.utcnow() - timedelta(hours=6)
        }
    ]
    
    for channel in channels:
        result = channels_collection.insert_one(channel)
        print(f"   ✅ Created channel: {channel['name']}")
    
    print(f"   📊 Total channels created: {len(channels)}")

def create_indexes(db):
    """Create database indexes for better performance"""
    print("🔍 Creating database indexes...")
    
    # Users indexes
    db.users.create_index("email", unique=True)
    db.users.create_index("role")
    db.users.create_index("status")
    print("   ✅ Created users indexes")
    
    # Projects indexes
    db.projects.create_index("name")
    db.projects.create_index("status")
    db.projects.create_index("created_by")
    print("   ✅ Created projects indexes")
    
    # Channels indexes
    db.channels.create_index("name", unique=True)
    db.channels.create_index("status")
    print("   ✅ Created channels indexes")

def main():
    """Main seeding function"""
    print("🚀 Starting database seeding...")
    
    # Connect to database
    db = connect_to_database()
    if db is None:
        print("❌ Failed to connect to database. Exiting.")
        return
    
    try:
        # Seed data
        seed_users(db)
        seed_projects(db)
        seed_channels(db)
        
        # Create indexes
        create_indexes(db)
        
        print("\n🎉 Database seeding completed successfully!")
        print("\n📋 Summary:")
        print(f"   👥 Users: {db.users.count_documents({})}")
        print(f"   📁 Projects: {db.projects.count_documents({})}")
        print(f"   🔗 Channels: {db.channels.count_documents({})}")
        
        print("\n🔑 Login credentials:")
        print("   Admin: admin@ibn.com / admin123")
        print("   Developer: john.doe@ibn.com / developer123")
        print("   Leader: alice.smith@ibn.com / leader123")
        
    except Exception as e:
        print(f"❌ Error during seeding: {e}")

if __name__ == "__main__":
    main()
