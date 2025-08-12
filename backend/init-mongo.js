// MongoDB initialization script
db = db.getSiblingDB('ibn');

// Create collections
db.createCollection('users');
db.createCollection('projects');
db.createCollection('channels');
db.createCollection('chaincodes');
db.createCollection('activities');

// Create indexes
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "role": 1 });
db.projects.createIndex({ "name": 1 });
db.projects.createIndex({ "created_by": 1 });
db.channels.createIndex({ "fabric_channel_id": 1 }, { unique: true });
db.channels.createIndex({ "project_id": 1 });
db.chaincodes.createIndex({ "name": 1 });
db.chaincodes.createIndex({ "channel_id": 1 });
db.activities.createIndex({ "timestamp": -1 });
db.activities.createIndex({ "user_id": 1 });

// Insert default admin user
db.users.insertOne({
  email: "admin@ibn.com",
  name: "Admin User",
  role: "admin",
  password_hash: "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.G", // admin123
  avatar: "AU",
  status: "Active",
  fabric_identity: {
    msp_id: "IbnMSP",
    certificate: null,
    private_key: null,
    enrolled: false
  },
  projects: [],
  permissions: {
    can_create_channel: true,
    can_deploy_chaincode: true,
    can_manage_users: true,
    can_manage_projects: true,
    can_view_analytics: true
  },
  last_login: null,
  login_history: [],
  created_at: new Date(),
  updated_at: new Date()
});

print('Database initialized successfully with default admin user');
print('Admin credentials: admin@ibn.com / admin123');
