// Mock data service để thay thế backend thật
// Tạo dữ liệu giả lập cho demo frontend theo đúng kiến trúc

// Mock Authentication
export const mockAuth = {
  currentUser: {
    id: 1,
    name: 'Admin User',
    email: 'admin@ibn.com',
    role: 'admin',
    avatar: 'AU',
    lastLogin: '2 hours ago',
    permissions: {
      can_view_analytics: true,
      can_create_channel: true,
      can_deploy_chaincode: true,
      can_manage_users: true,
      can_manage_projects: true
    }
  },
  isAuthenticated: true
}

// Mock Users Data
export const mockUsers = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john.doe@company.com',
    role: 'Developer',
    status: 'Active',
    lastLogin: '2 hours ago',
    avatar: 'JD',
    projects: ['Supply Chain', 'Asset Transfer']
  },
  {
    id: 2,
    name: 'Alice Smith',
    email: 'alice.smith@company.com',
    role: 'Leader',
    status: 'Active',
    lastLogin: '5 minutes ago',
    avatar: 'AS',
    projects: ['Supply Chain', 'Voting System']
  },
  {
    id: 3,
    name: 'Bob Johnson',
    email: 'bob.johnson@company.com',
    role: 'Developer',
    status: 'Inactive',
    lastLogin: '2 days ago',
    avatar: 'BJ',
    projects: ['Healthcare Records']
  },
  {
    id: 4,
    name: 'Carol Williams',
    email: 'carol.williams@company.com',
    role: 'Admin',
    status: 'Active',
    lastLogin: '1 hour ago',
    avatar: 'CW',
    projects: ['Healthcare Records', 'Digital Asset']
  },
  {
    id: 5,
    name: 'David Chen',
    email: 'david.chen@company.com',
    role: 'Developer',
    status: 'Active',
    lastLogin: '30 minutes ago',
    avatar: 'DC',
    projects: ['Supply Chain']
  }
]

// Mock Project Groups Data
export const mockProjects = [
  {
    id: 1,
    name: 'Supply Chain Management',
    description: 'Blockchain solution for supply chain tracking and transparency',
    members: 12,
    channels: 3,
    chaincodes: 5,
    status: 'Active',
    createdAt: '2024-01-15',
    leader: 'Alice Smith',
    lastActivity: '2 hours ago',
    organizations: ['Manufacturer', 'Distributor', 'Retailer'],
    progress: 85
  },
  {
    id: 2,
    name: 'Digital Asset Transfer',
    description: 'Platform for secure digital asset management and transfer',
    members: 8,
    channels: 2,
    chaincodes: 3,
    status: 'Active',
    createdAt: '2024-01-12',
    leader: 'John Doe',
    lastActivity: '1 day ago',
    organizations: ['Bank A', 'Bank B'],
    progress: 70
  },
  {
    id: 3,
    name: 'Voting System',
    description: 'Decentralized voting platform with privacy features',
    members: 6,
    channels: 1,
    chaincodes: 2,
    status: 'Development',
    createdAt: '2024-01-10',
    leader: 'Bob Johnson',
    lastActivity: '3 hours ago',
    organizations: ['Government', 'Electoral Commission'],
    progress: 45
  },
  {
    id: 4,
    name: 'Healthcare Records',
    description: 'Secure patient data management system',
    members: 15,
    channels: 4,
    chaincodes: 7,
    status: 'Testing',
    createdAt: '2024-01-08',
    leader: 'Carol Williams',
    lastActivity: '30 minutes ago',
    organizations: ['Hospital A', 'Hospital B', 'Insurance Co'],
    progress: 92
  }
]

// Mock Blockchain Channels Data
export const mockChannels = [
  {
    id: 1,
    name: 'ibnchannel',
    description: 'Main channel for IBN network operations',
    organizations: ['IbnMSP', 'Partner1MSP', 'Partner2MSP'],
    peers: 3,
    chaincodes: 1,
    status: 'Active',
    blockHeight: 15432,
    transactions: 2847,
    createdAt: '2024-01-15',
    lastBlock: '2 minutes ago',
    privacy: 'Private',
    consensus: 'Raft'
  },
  {
    id: 2,
    name: 'asset-transfer-channel',
    description: 'Channel for digital asset transfer and management',
    organizations: ['IbnMSP', 'Partner1MSP'],
    peers: 2,
    chaincodes: 1,
    status: 'Active',
    blockHeight: 8765,
    transactions: 1523,
    createdAt: '2024-01-12',
    lastBlock: '5 minutes ago',
    privacy: 'Private',
    consensus: 'Raft'
  },
  {
    id: 3,
    name: 'voting-channel',
    description: 'Secure voting channel with privacy features',
    organizations: ['Partner1MSP', 'Partner2MSP'],
    peers: 2,
    chaincodes: 1,
    status: 'Maintenance',
    blockHeight: 3421,
    transactions: 756,
    createdAt: '2024-01-10',
    lastBlock: '1 hour ago',
    privacy: 'Private',
    consensus: 'Solo'
  },
  {
    id: 4,
    name: 'healthcare-channel',
    description: 'Private channel for healthcare data management',
    organizations: ['IbnMSP', 'Partner2MSP'],
    peers: 2,
    chaincodes: 1,
    status: 'Active',
    blockHeight: 12098,
    transactions: 3456,
    createdAt: '2024-01-08',
    lastBlock: '30 seconds ago',
    privacy: 'Private',
    consensus: 'Raft'
  }
]

// Mock Chaincode Data
export const mockChaincodes = [
  {
    id: 1,
    name: 'asset-transfer',
    version: '1.0.0',
    status: 'Deployed',
    channel: 'ibnchannel',
    deployedAt: '2024-01-15 10:30:00',
    language: 'Go',
    description: 'Basic asset transfer chaincode for managing digital assets',
    functions: ['CreateAsset', 'ReadAsset', 'UpdateAsset', 'DeleteAsset'],
    lastInvocation: '5 minutes ago',
    totalInvocations: 1247
  },
  {
    id: 2,
    name: 'supply-chain',
    version: '2.1.0',
    status: 'Running',
    channel: 'ibnchannel',
    deployedAt: '2024-01-14 14:45:00',
    language: 'JavaScript',
    description: 'Supply chain management with tracking capabilities',
    functions: ['TrackProduct', 'VerifyOrigin', 'TransferOwnership'],
    lastInvocation: '2 minutes ago',
    totalInvocations: 3521
  },
  {
    id: 3,
    name: 'voting-system',
    version: '1.2.0',
    status: 'Stopped',
    channel: 'voting-channel',
    deployedAt: '2024-01-13 09:15:00',
    language: 'Java',
    description: 'Secure voting system with privacy features',
    functions: ['CastVote', 'TallyVotes', 'GetResults'],
    lastInvocation: '2 hours ago',
    totalInvocations: 892
  },
  {
    id: 4,
    name: 'patient-records',
    version: '1.0.5',
    status: 'Deployed',
    channel: 'healthcare-channel',
    deployedAt: '2024-01-12 16:20:00',
    language: 'Python',
    description: 'Secure patient data management and sharing',
    functions: ['CreateRecord', 'UpdateRecord', 'ShareRecord'],
    lastInvocation: '1 minute ago',
    totalInvocations: 2156
  }
]

// Mock Network Status Data
export const mockNetworkStatus = {
  orderer: {
    status: 'connected',
    endpoint: 'orderer.ictu.edu.vn:7050',
    type: 'Solo Consensus',
    uptime: '99.9%'
  },
  peers: [
    {
      id: 'peer0.ibn',
      status: 'connected',
      endpoint: 'peer0.ibn.ictu.edu.vn:7051',
      ledgerHeight: 15432,
      organization: 'IbnOrg'
    },
    {
      id: 'peer0.partner1',
      status: 'connected',
      endpoint: 'peer0.partner1.ibn.ictu:8051', 
      ledgerHeight: 15432,
      organization: 'Partner1'
    },
    {
      id: 'peer0.partner2',
      status: 'connected',
      endpoint: 'peer0.partner2.ibn.ictu:9051',
      ledgerHeight: 15432,
      organization: 'Partner2'
    }
  ],
  ca: {
    status: 'connected',
    endpoint: 'ca.ibn.ictu.edu.vn:7054',
    activeCertificates: 24
  },
  fabricSDK: {
    status: 'active',
    version: '2.2.0',
    gateway: 'enabled'
  }
}

// Mock Dashboard Statistics
export const mockDashboardStats = {
  totalUsers: mockUsers.length,
  activeChannels: mockChannels.filter(c => c.status === 'Active').length,
  deployedChaincodes: mockChaincodes.length,
  transactionsPerHour: 45200,
  networkUptime: '99.9%',
  totalTransactions: 156789,
  avgBlockTime: '2.3s',
  networkThroughput: '45.2 TPS'
}

// Mock Recent Activities
export const mockRecentActivities = [
  {
    id: 1,
    type: 'chaincode',
    message: 'New chaincode "patient-records" deployed to healthcare-channel',
    time: '2 minutes ago',
    user: 'Carol Williams',
    status: 'success'
  },
  {
    id: 2,
    type: 'user',
    message: 'New user "david.chen@company.com" added to Supply Chain project',
    time: '15 minutes ago',
    user: 'Admin',
    status: 'success'
  },
  {
    id: 3,
    type: 'channel',
    message: 'Channel "healthcare-channel" configuration updated',
    time: '1 hour ago',
    user: 'Alice Smith',
    status: 'success'
  },
  {
    id: 4,
    type: 'transaction',
    message: '2,500 transactions processed in the last hour',
    time: '2 hours ago',
    user: 'System',
    status: 'info'
  },
  {
    id: 5,
    type: 'chaincode',
    message: 'Chaincode "supply-chain" upgraded to version 2.1.0',
    time: '3 hours ago',
    user: 'John Doe',
    status: 'success'
  }
]

// Mock SDK Activity Log
export const mockSDKActivity = [
  {
    time: '14:32:15',
    action: 'Chaincode invocation',
    status: 'success',
    details: 'asset-transfer.CreateAsset executed successfully',
    transactionId: '0x7a8b9c2d1e3f4a5b'
  },
  {
    time: '14:31:42',
    action: 'Query transaction',
    status: 'success',
    details: 'Retrieved transaction 0x7a8b9c2d...',
    transactionId: '0x7a8b9c2d1e3f4a5b'
  },
  {
    time: '14:30:18',
    action: 'Channel join',
    status: 'success',
    details: 'peer0.partner1.ibn.ictu joined ibnchannel',
    transactionId: null
  },
  {
    time: '14:29:55',
    action: 'Certificate renewal',
    status: 'info',
    details: 'CA certificate updated for IbnMSP',
    transactionId: null
  },
  {
    time: '14:28:33',
    action: 'Block commitment',
    status: 'success',
    details: 'Block #15432 committed to ledger',
    transactionId: null
  }
]

// Mock API functions (để thay thế real API calls)
export const mockAPI = {
  // User Management
  getUsers: () => Promise.resolve(mockUsers),
  createUser: (userData) => {
    const newUser = {
      id: mockUsers.length + 1,
      ...userData,
      avatar: userData.name.split(' ').map(n => n[0]).join(''),
      status: 'Active',
      lastLogin: 'Just now',
      projects: []
    }
    mockUsers.push(newUser)
    return Promise.resolve(newUser)
  },
  updateUser: (userId, userData) => {
    const index = mockUsers.findIndex(u => u.id === userId)
    if (index !== -1) {
      mockUsers[index] = { ...mockUsers[index], ...userData }
      return Promise.resolve(mockUsers[index])
    }
    return Promise.reject('User not found')
  },
  deleteUser: (userId) => {
    const index = mockUsers.findIndex(u => u.id === userId)
    if (index !== -1) {
      mockUsers.splice(index, 1)
      return Promise.resolve()
    }
    return Promise.reject('User not found')
  },

  // Project Management
  getProjects: () => Promise.resolve(mockProjects),
  createProject: (projectData) => {
    const newProject = {
      id: mockProjects.length + 1,
      ...projectData,
      createdAt: new Date().toISOString().split('T')[0],
      lastActivity: 'Just now',
      members: 1,
      channels: 0,
      chaincodes: 0,
      progress: 0
    }
    mockProjects.push(newProject)
    return Promise.resolve(newProject)
  },

  // Channel Management
  getChannels: () => Promise.resolve(mockChannels),
  createChannel: (channelData) => {
    const newChannel = {
      id: mockChannels.length + 1,
      ...channelData,
      createdAt: new Date().toISOString().split('T')[0],
      lastBlock: 'Just now',
      blockHeight: 0,
      transactions: 0,
      peers: channelData.organizations ? channelData.organizations.length * 2 : 2
    }
    mockChannels.push(newChannel)
    return Promise.resolve(newChannel)
  },

  // Chaincode Management
  getChaincodes: () => Promise.resolve(mockChaincodes),
  deployChaincode: (chaincodeData) => {
    const newChaincode = {
      id: mockChaincodes.length + 1,
      ...chaincodeData,
      deployedAt: new Date().toLocaleString(),
      status: 'Deployed',
      lastInvocation: 'Never',
      totalInvocations: 0,
      functions: ['InitLedger', 'CreateAsset', 'ReadAsset']
    }
    mockChaincodes.push(newChaincode)
    return Promise.resolve(newChaincode)
  },
  invokeChaincode: (chaincodeId, invocationData) => {
    const chaincode = mockChaincodes.find(c => c.id === chaincodeId)
    if (chaincode) {
      chaincode.lastInvocation = 'Just now'
      chaincode.totalInvocations += 1
      return Promise.resolve({
        success: true,
        transactionId: '0x' + Math.random().toString(16).substr(2, 8),
        result: 'Function executed successfully'
      })
    }
    return Promise.reject('Chaincode not found')
  },

  // Network Status
  getNetworkStatus: () => Promise.resolve(mockNetworkStatus),
  getDashboardStats: () => Promise.resolve(mockDashboardStats),
  getRecentActivities: () => Promise.resolve(mockRecentActivities),
  getSDKActivity: () => Promise.resolve(mockSDKActivity)
}

export default mockAPI
