// MongoDB initialization script
db = db.getSiblingDB('ibn');

// Create collections
db.createCollection('users');
db.createCollection('projects');
db.createCollection('channels');
db.createCollection('chaincodes');
db.createCollection('activities');
db.createCollection('deployments');

// Create indexes for better performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "role": 1 });
db.users.createIndex({ "organization": 1 });

db.projects.createIndex({ "name": 1 }, { unique: true });
db.projects.createIndex({ "owner": 1 });
db.projects.createIndex({ "status": 1 });

db.channels.createIndex({ "name": 1 }, { unique: true });
db.channels.createIndex({ "project_id": 1 });

db.chaincodes.createIndex({ "name": 1 }, { unique: true });
db.chaincodes.createIndex({ "version": 1 });
db.chaincodes.createIndex({ "project_id": 1 });

db.activities.createIndex({ "user_id": 1 });
db.activities.createIndex({ "timestamp": -1 });
db.activities.createIndex({ "type": 1 });

db.deployments.createIndex({ "chaincode_id": 1 });
db.deployments.createIndex({ "channel_id": 1 });
db.deployments.createIndex({ "status": 1 });

print('✅ MongoDB initialization completed');
print('📊 Collections created: users, projects, channels, chaincodes, activities, deployments');
print('🔍 Indexes created for better performance');
