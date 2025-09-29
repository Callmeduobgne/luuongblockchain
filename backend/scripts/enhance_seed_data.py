#!/usr/bin/env python3
"""
Enhanced database seeding script
Tạo dữ liệu phong phú hơn cho demo IBN Blockchain Network
"""

import os
import sys
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash
import random

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pymongo import MongoClient

def connect_to_database():
    """Kết nối đến MongoDB database"""
    mongodb_uri = "mongodb://localhost:27017/ibn_dev"
    try:
        client = MongoClient(mongodb_uri, serverSelectionTimeoutMS=5000)
        db = client.ibn_dev
        # Test connection
        client.admin.command('ping')
        print(f"✅ Connected to MongoDB: {mongodb_uri}")
        return db
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        return None

def get_permissions_by_role(role):
    """Get permissions based on user role"""
    if role == "admin":
        return {
            "user_management": True,
            "project_management": True,
            "channel_management": True,
            "chaincode_management": True,
            "system_admin": True
        }
    elif role == "leader":
        return {
            "user_management": True,
            "project_management": True,
            "channel_management": True,
            "chaincode_management": True,
            "system_admin": False
        }
    else:  # developer
        return {
            "user_management": False,
            "project_management": True,
            "channel_management": False,
            "chaincode_management": True,
            "system_admin": False
        }

def create_enhanced_users(db):
    """Tạo 20+ users đa dạng với roles khác nhau"""
    print("🌱 Creating enhanced users...")
    
    users_collection = db.users
    
    # Danh sách users mở rộng
    enhanced_users = [
        # Admins
        {"name": "Sarah Wilson", "email": "sarah.wilson@ibn.com", "role": "admin"},
        {"name": "Michael Chen", "email": "michael.chen@ibn.com", "role": "admin"},
        
        # Leaders  
        {"name": "David Rodriguez", "email": "david.rodriguez@ibn.com", "role": "leader"},
        {"name": "Emma Thompson", "email": "emma.thompson@ibn.com", "role": "leader"},
        {"name": "James Park", "email": "james.park@ibn.com", "role": "leader"},
        {"name": "Lisa Anderson", "email": "lisa.anderson@ibn.com", "role": "leader"},
        
        # Developers
        {"name": "Alex Kumar", "email": "alex.kumar@ibn.com", "role": "developer"},
        {"name": "Maria Garcia", "email": "maria.garcia@ibn.com", "role": "developer"},
        {"name": "Ryan O'Connor", "email": "ryan.oconnor@ibn.com", "role": "developer"},
        {"name": "Sophie Zhang", "email": "sophie.zhang@ibn.com", "role": "developer"},
        {"name": "Carlos Silva", "email": "carlos.silva@ibn.com", "role": "developer"},
        {"name": "Nina Patel", "email": "nina.patel@ibn.com", "role": "developer"},
        {"name": "Tom Bradley", "email": "tom.bradley@ibn.com", "role": "developer"},
        {"name": "Anna Kowalski", "email": "anna.kowalski@ibn.com", "role": "developer"},
        {"name": "Hassan Ali", "email": "hassan.ali@ibn.com", "role": "developer"},
        {"name": "Grace Kim", "email": "grace.kim@ibn.com", "role": "developer"},
        {"name": "Marco Rossi", "email": "marco.rossi@ibn.com", "role": "developer"},
        {"name": "Priya Sharma", "email": "priya.sharma@ibn.com", "role": "developer"},
        {"name": "Lucas Brown", "email": "lucas.brown@ibn.com", "role": "developer"},
        {"name": "Yuki Tanaka", "email": "yuki.tanaka@ibn.com", "role": "developer"},
    ]
    
    created_count = 0
    for user_data in enhanced_users:
        user = {
            "email": user_data["email"],
            "name": user_data["name"],
            "role": user_data["role"],
            "password_hash": generate_password_hash("password123"),
            "avatar": "".join([n[0] for n in user_data["name"].split()]),
            "status": random.choice(["Active", "Active", "Active", "Inactive"]),  # 75% active
            "permissions": get_permissions_by_role(user_data["role"]),
            "fabric_identity": {
                "msp_id": "IbnMSP",
                "cert_path": f"/crypto/users/{user_data['name'].lower().replace(' ', '')}/msp/signcerts/cert.pem",
                "key_path": f"/crypto/users/{user_data['name'].lower().replace(' ', '')}/msp/keystore/key.pem"
            },
            "created_at": datetime.utcnow() - timedelta(days=random.randint(1, 90)),
            "updated_at": datetime.utcnow() - timedelta(hours=random.randint(1, 48)),
            "last_login": datetime.utcnow() - timedelta(minutes=random.randint(5, 1440))
        }
        
        try:
            users_collection.insert_one(user)
            print(f"   ✅ Created user: {user['name']} ({user['role']})")
            created_count += 1
        except Exception as e:
            if "duplicate key" in str(e).lower():
                print(f"   ⚠️  User {user['email']} already exists")
            else:
                print(f"   ❌ Error creating user {user['email']}: {e}")
    
    print(f"   📊 Total new users created: {created_count}")

def create_enhanced_projects(db):
    """Tạo projects đa dạng cho các industry khác nhau"""
    print("🌱 Creating enhanced projects...")
    
    projects_collection = db.projects
    
    enhanced_projects = [
        {
            "name": "Global Supply Chain",
            "description": "End-to-end supply chain tracking for international trade",
            "status": "Active",
            "created_by": "sarah.wilson@ibn.com",
            "members": ["sarah.wilson@ibn.com", "david.rodriguez@ibn.com", "alex.kumar@ibn.com", "maria.garcia@ibn.com"],
            "channels": ["global-supply-channel"],
            "chaincodes": ["supply-tracking-cc", "origin-verification-cc"],
            "created_at": datetime.utcnow() - timedelta(days=45),
            "updated_at": datetime.utcnow() - timedelta(hours=2)
        },
        {
            "name": "Digital Banking Platform",
            "description": "Secure digital banking with blockchain-based transactions",
            "status": "Active", 
            "created_by": "michael.chen@ibn.com",
            "members": ["michael.chen@ibn.com", "emma.thompson@ibn.com", "ryan.oconnor@ibn.com"],
            "channels": ["banking-channel"],
            "chaincodes": ["payment-cc", "loan-cc", "kyc-cc"],
            "created_at": datetime.utcnow() - timedelta(days=60),
            "updated_at": datetime.utcnow() - timedelta(hours=6)
        },
        {
            "name": "Healthcare Records System",
            "description": "Secure patient data management and sharing platform",
            "status": "Development",
            "created_by": "james.park@ibn.com", 
            "members": ["james.park@ibn.com", "sophie.zhang@ibn.com", "nina.patel@ibn.com"],
            "channels": ["healthcare-channel"],
            "chaincodes": ["patient-records-cc", "consent-management-cc"],
            "created_at": datetime.utcnow() - timedelta(days=30),
            "updated_at": datetime.utcnow() - timedelta(hours=12)
        },
        {
            "name": "Smart Energy Grid",
            "description": "Decentralized energy trading and grid management",
            "status": "Active",
            "created_by": "lisa.anderson@ibn.com",
            "members": ["lisa.anderson@ibn.com", "carlos.silva@ibn.com", "tom.bradley@ibn.com"],
            "channels": ["energy-channel"],
            "chaincodes": ["energy-trading-cc", "grid-management-cc"],
            "created_at": datetime.utcnow() - timedelta(days=25),
            "updated_at": datetime.utcnow() - timedelta(hours=4)
        },
        {
            "name": "Digital Identity Verification",
            "description": "Blockchain-based identity verification and management",
            "status": "Active",
            "created_by": "david.rodriguez@ibn.com",
            "members": ["david.rodriguez@ibn.com", "anna.kowalski@ibn.com", "hassan.ali@ibn.com"],
            "channels": ["identity-channel"],
            "chaincodes": ["identity-verification-cc", "credential-management-cc"],
            "created_at": datetime.utcnow() - timedelta(days=40),
            "updated_at": datetime.utcnow() - timedelta(hours=8)
        },
        {
            "name": "Food Safety Tracking",
            "description": "Farm-to-table food safety and quality tracking",
            "status": "Active",
            "created_by": "james.park@ibn.com",
            "members": ["james.park@ibn.com", "priya.sharma@ibn.com", "lucas.brown@ibn.com"],
            "channels": ["food-safety-channel"],
            "chaincodes": ["food-tracking-cc", "quality-assurance-cc"],
            "created_at": datetime.utcnow() - timedelta(days=35),
            "updated_at": datetime.utcnow() - timedelta(hours=3)
        }
    ]
    
    created_count = 0
    for project in enhanced_projects:
        try:
            projects_collection.insert_one(project)
            print(f"   ✅ Created project: {project['name']}")
            created_count += 1
        except Exception as e:
            print(f"   ⚠️  Project {project['name']} may already exist: {e}")
    
    print(f"   📊 Total new projects created: {created_count}")

def create_enhanced_channels(db):
    """Tạo channels đa dạng cho các industry khác nhau"""
    print("🌱 Creating enhanced channels...")

    channels_collection = db.channels

    enhanced_channels = [
        {
            "name": "global-supply-channel",
            "description": "Global supply chain management channel",
            "organizations": ["IbnMSP", "ManufacturerMSP", "DistributorMSP", "RetailerMSP"],
            "peers": ["peer0.ibn.com", "peer1.ibn.com", "peer0.manufacturer.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": random.randint(2000, 5000),
            "transaction_count": random.randint(8000, 15000),
            "created_at": datetime.utcnow() - timedelta(days=45),
            "updated_at": datetime.utcnow() - timedelta(minutes=random.randint(5, 120))
        },
        {
            "name": "banking-channel",
            "description": "Digital banking and financial services channel",
            "organizations": ["IbnMSP", "BankMSP", "FinanceMSP"],
            "peers": ["peer0.ibn.com", "peer0.bank.com", "peer0.finance.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": random.randint(1500, 3000),
            "transaction_count": random.randint(5000, 12000),
            "created_at": datetime.utcnow() - timedelta(days=60),
            "updated_at": datetime.utcnow() - timedelta(minutes=random.randint(10, 180))
        },
        {
            "name": "energy-channel",
            "description": "Smart energy grid and trading channel",
            "organizations": ["IbnMSP", "EnergyMSP", "UtilityMSP"],
            "peers": ["peer0.ibn.com", "peer0.energy.com", "peer0.utility.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": random.randint(800, 2000),
            "transaction_count": random.randint(3000, 8000),
            "created_at": datetime.utcnow() - timedelta(days=25),
            "updated_at": datetime.utcnow() - timedelta(minutes=random.randint(15, 90))
        },
        {
            "name": "identity-channel",
            "description": "Digital identity verification channel",
            "organizations": ["IbnMSP", "GovMSP", "IdentityMSP"],
            "peers": ["peer0.ibn.com", "peer0.gov.com", "peer0.identity.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": random.randint(1000, 2500),
            "transaction_count": random.randint(4000, 9000),
            "created_at": datetime.utcnow() - timedelta(days=40),
            "updated_at": datetime.utcnow() - timedelta(minutes=random.randint(20, 150))
        },
        {
            "name": "food-safety-channel",
            "description": "Food safety and traceability channel",
            "organizations": ["IbnMSP", "FarmMSP", "FoodMSP", "RetailMSP"],
            "peers": ["peer0.ibn.com", "peer0.farm.com", "peer0.food.com"],
            "orderers": ["orderer.ibn.com"],
            "status": "Active",
            "block_height": random.randint(1200, 2800),
            "transaction_count": random.randint(3500, 7500),
            "created_at": datetime.utcnow() - timedelta(days=35),
            "updated_at": datetime.utcnow() - timedelta(minutes=random.randint(10, 120))
        }
    ]

    created_count = 0
    for channel in enhanced_channels:
        try:
            channels_collection.insert_one(channel)
            print(f"   ✅ Created channel: {channel['name']}")
            created_count += 1
        except Exception as e:
            if "duplicate key" in str(e).lower():
                print(f"   ⚠️  Channel {channel['name']} already exists")
            else:
                print(f"   ❌ Error creating channel {channel['name']}: {e}")

    print(f"   📊 Total new channels created: {created_count}")

def create_activities(db):
    """Tạo 100+ activities realistic"""
    print("🌱 Creating user activities...")

    activities_collection = db.activities

    # Clear existing activities
    activities_collection.delete_many({})

    activity_types = [
        "user_login", "user_logout", "user_created", "user_updated",
        "project_created", "project_updated", "project_viewed",
        "channel_created", "channel_viewed", "channel_updated",
        "chaincode_deployed", "chaincode_invoked", "chaincode_viewed",
        "dashboard_viewed", "analytics_viewed", "settings_updated"
    ]

    users = ["admin@ibn.com", "sarah.wilson@ibn.com", "michael.chen@ibn.com",
             "david.rodriguez@ibn.com", "emma.thompson@ibn.com", "james.park@ibn.com",
             "alex.kumar@ibn.com", "maria.garcia@ibn.com", "ryan.oconnor@ibn.com"]

    created_count = 0
    for i in range(100):  # Create 100 activities
        action = random.choice(activity_types)
        user_email = random.choice(users)

        activity = {
            "user_email": user_email,
            "action": action,
            "details": {
                "message": f"performed {action.replace('_', ' ')}",
                "ip_address": f"192.168.1.{random.randint(1, 254)}",
                "user_agent": "Mozilla/5.0 (compatible)"
            },
            "timestamp": datetime.utcnow() - timedelta(
                days=random.randint(0, 30),
                hours=random.randint(0, 23),
                minutes=random.randint(0, 59)
            ),
            "created_at": datetime.utcnow() - timedelta(days=random.randint(0, 30))
        }

        try:
            activities_collection.insert_one(activity)
            created_count += 1
        except Exception as e:
            print(f"   ❌ Error creating activity: {e}")

    print(f"   ✅ Created {created_count} user activities")

def main():
    """Main enhancement function"""
    print("🚀 Starting enhanced database seeding...")
    
    db = connect_to_database()
    if db is None:
        print("❌ Failed to connect to database. Exiting.")
        return
    
    try:
        create_enhanced_users(db)
        create_enhanced_projects(db)
        create_enhanced_channels(db)
        create_activities(db)

        print("\n🎉 Enhanced database seeding completed!")
        print("\n📋 Summary:")
        print(f"   👥 Users: {db.users.count_documents({})}")
        print(f"   📁 Projects: {db.projects.count_documents({})}")
        print(f"   🔗 Channels: {db.channels.count_documents({})}")
        print(f"   📊 Activities: {db.activities.count_documents({})}")

        print("\n🔑 Login credentials:")
        print("   Admin: admin@ibn.com / admin123")
        print("   New Admin: sarah.wilson@ibn.com / password123")
        print("   Leader: david.rodriguez@ibn.com / password123")
        print("   Developer: alex.kumar@ibn.com / password123")
        
    except Exception as e:
        print(f"❌ Error during enhancement: {e}")

if __name__ == "__main__":
    main()
