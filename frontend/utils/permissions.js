// Permission utility functions for role-based access control

export const ROLES = {
  ADMIN: 'admin',
  LEADER: 'leader', 
  DEVELOPER: 'developer'
}

export const PERMISSIONS = {
  // User Management
  MANAGE_USERS: 'user_management',
  VIEW_USER_DETAILS: 'can_view_user_details',
  
  // Project Management
  MANAGE_PROJECTS: 'project_management',
  JOIN_PROJECTS: 'can_join_projects',
  
  // Blockchain Network
  MANAGE_CHANNELS: 'channel_management',
  VIEW_CHANNELS: 'can_view_channels',
  
  // Chaincode Development
  DEPLOY_CHAINCODE: 'chaincode_management',
  DEVELOP_CHAINCODE: 'can_develop_chaincode',
  
  // System Administration
  SYSTEM_ADMIN: 'system_admin',
  MANAGE_SECURITY: 'can_manage_security',
  VIEW_LOGS: 'can_view_logs',
  
  // Analytics & Monitoring
  VIEW_ANALYTICS: 'can_view_analytics',
  EXPORT_DATA: 'can_export_data'
}

// Role-based permissions matrix
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: {
    [PERMISSIONS.MANAGE_USERS]: true,
    [PERMISSIONS.VIEW_USER_DETAILS]: true,
    [PERMISSIONS.MANAGE_PROJECTS]: true,
    [PERMISSIONS.JOIN_PROJECTS]: true,
    [PERMISSIONS.MANAGE_CHANNELS]: true,
    [PERMISSIONS.VIEW_CHANNELS]: true,
    [PERMISSIONS.DEPLOY_CHAINCODE]: true,
    [PERMISSIONS.DEVELOP_CHAINCODE]: true,
    [PERMISSIONS.SYSTEM_ADMIN]: true,
    [PERMISSIONS.MANAGE_SECURITY]: true,
    [PERMISSIONS.VIEW_LOGS]: true,
    [PERMISSIONS.VIEW_ANALYTICS]: true,
    [PERMISSIONS.EXPORT_DATA]: true
  },
  [ROLES.LEADER]: {
    [PERMISSIONS.MANAGE_USERS]: true,
    [PERMISSIONS.VIEW_USER_DETAILS]: true,
    [PERMISSIONS.MANAGE_PROJECTS]: true,
    [PERMISSIONS.JOIN_PROJECTS]: true,
    [PERMISSIONS.MANAGE_CHANNELS]: true,
    [PERMISSIONS.VIEW_CHANNELS]: true,
    [PERMISSIONS.DEPLOY_CHAINCODE]: true,
    [PERMISSIONS.DEVELOP_CHAINCODE]: true,
    [PERMISSIONS.SYSTEM_ADMIN]: false,
    [PERMISSIONS.MANAGE_SECURITY]: false,
    [PERMISSIONS.VIEW_LOGS]: false,
    [PERMISSIONS.VIEW_ANALYTICS]: true,
    [PERMISSIONS.EXPORT_DATA]: true
  },
  [ROLES.DEVELOPER]: {
    [PERMISSIONS.MANAGE_USERS]: false,
    [PERMISSIONS.VIEW_USER_DETAILS]: false,
    [PERMISSIONS.MANAGE_PROJECTS]: false,
    [PERMISSIONS.JOIN_PROJECTS]: true,
    [PERMISSIONS.MANAGE_CHANNELS]: false,
    [PERMISSIONS.VIEW_CHANNELS]: true,
    [PERMISSIONS.DEPLOY_CHAINCODE]: true,
    [PERMISSIONS.DEVELOP_CHAINCODE]: true,
    [PERMISSIONS.SYSTEM_ADMIN]: false,
    [PERMISSIONS.MANAGE_SECURITY]: false,
    [PERMISSIONS.VIEW_LOGS]: false,
    [PERMISSIONS.VIEW_ANALYTICS]: false,
    [PERMISSIONS.EXPORT_DATA]: false
  }
}

/**
 * Check if user has specific permission
 * @param {Object} user - User object with role
 * @param {string} permission - Permission to check
 * @returns {boolean}
 */
export const hasPermission = (user, permission) => {
  if (!user || !user.role) return false

  // Admin has all permissions
  if (user.role === ROLES.ADMIN) return true

  // Check role-based permissions
  const rolePermissions = ROLE_PERMISSIONS[user.role] || {}
  return rolePermissions[permission] || false
}

/**
 * Check if user has specific role
 * @param {Object} user - User object with role
 * @param {string} role - Role to check
 * @returns {boolean}
 */
export const hasRole = (user, role) => {
  return user && user.role === role
}

/**
 * Check if user has any of the specified roles
 * @param {Object} user - User object with role
 * @param {Array} roles - Array of roles to check
 * @returns {boolean}
 */
export const hasAnyRole = (user, roles) => {
  return user && roles.includes(user.role)
}

/**
 * Get all permissions for a specific role
 * @param {string} role - Role to get permissions for
 * @returns {Object}
 */
export const getRolePermissions = (role) => {
  return ROLE_PERMISSIONS[role] || {}
}

/**
 * Get user's current permissions
 * @param {Object} user - User object with role
 * @returns {Object}
 */
export const getUserPermissions = (user) => {
  if (!user || !user.role) return {}
  return getRolePermissions(user.role)
}

/**
 * Check if user can access a specific route/feature
 * @param {Object} user - User object with role
 * @param {string} feature - Feature/route to check
 * @returns {boolean}
 */
export const canAccess = (user, feature) => {
  const featurePermissions = {
    'user-management': PERMISSIONS.MANAGE_USERS,
    'project-management': PERMISSIONS.MANAGE_PROJECTS,
    'channel-management': PERMISSIONS.MANAGE_CHANNELS,
    'chaincode-management': PERMISSIONS.DEPLOY_CHAINCODE,
    'analytics': PERMISSIONS.VIEW_ANALYTICS,
    'system-settings': PERMISSIONS.SYSTEM_ADMIN,
    'security-settings': PERMISSIONS.MANAGE_SECURITY,
    'system-logs': PERMISSIONS.VIEW_LOGS
  }
  
  const requiredPermission = featurePermissions[feature]
  return requiredPermission ? hasPermission(user, requiredPermission) : false
}

/**
 * Get role display information
 * @param {string} role - Role to get info for
 * @returns {Object}
 */
export const getRoleInfo = (role) => {
  const roleInfo = {
    [ROLES.ADMIN]: {
      name: 'System Administrator',
      description: 'Full system access with all administrative privileges',
      color: 'text-red-400',
      bgColor: 'bg-red-400/10'
    },
    [ROLES.LEADER]: {
      name: 'Team Leader',
      description: 'Team management and project oversight capabilities',
      color: 'text-blue-400',
      bgColor: 'bg-blue-400/10'
    },
    [ROLES.DEVELOPER]: {
      name: 'Developer',
      description: 'Development and deployment focused permissions',
      color: 'text-green-400',
      bgColor: 'bg-green-400/10'
    }
  }
  
  return roleInfo[role] || {
    name: 'Unknown Role',
    description: 'No description available',
    color: 'text-gray-400',
    bgColor: 'bg-gray-400/10'
  }
}
