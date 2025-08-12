'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Shield, 
  Crown, 
  CheckCircle, 
  XCircle, 
  User,
  Mail,
  Calendar,
  Activity
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function CurrentUserPermissions() {
  const { user, isAuthenticated } = useAuth()
  const [userPermissions, setUserPermissions] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && isAuthenticated) {
      // In real app, this would fetch from API
      // For now, we'll use the permissions from user object
      setUserPermissions(user.permissions || {})
      setLoading(false)
    }
  }, [user, isAuthenticated])

  if (!isAuthenticated || !user) {
    return (
      <div className="card-dark">
        <div className="text-center py-8">
          <Shield className="w-12 h-12 text-dark-500 mx-auto mb-4" />
          <p className="text-dark-600">Please log in to view permissions</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="card-dark">
        <div className="text-center py-8">
          <div className="animate-spin w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-dark-600">Loading permissions...</p>
        </div>
      </div>
    )
  }

  const roleConfig = {
    admin: {
      name: 'System Administrator',
      icon: Crown,
      color: 'text-red-400 bg-red-400/10 border-red-400/20',
      description: 'Full system access with all administrative privileges'
    },
    leader: {
      name: 'Team Leader',
      icon: Shield,
      color: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
      description: 'Team management and project oversight capabilities'
    },
    developer: {
      name: 'Developer',
      icon: User,
      color: 'text-green-400 bg-green-400/10 border-green-400/20',
      description: 'Development and deployment focused permissions'
    }
  }

  const currentRoleConfig = roleConfig[user.role?.toLowerCase()] || roleConfig.developer
  const RoleIcon = currentRoleConfig.icon

  const permissionsList = [
    { key: 'user_management', name: 'User Management', description: 'Create, edit, delete users' },
    { key: 'project_management', name: 'Project Management', description: 'Manage projects and teams' },
    { key: 'channel_management', name: 'Channel Management', description: 'Manage blockchain channels' },
    { key: 'chaincode_management', name: 'Chaincode Management', description: 'Deploy and manage smart contracts' },
    { key: 'system_admin', name: 'System Administration', description: 'Full system configuration' },
    { key: 'can_view_analytics', name: 'View Analytics', description: 'Access system analytics' },
    { key: 'can_view_logs', name: 'View System Logs', description: 'Access audit trails' },
    { key: 'can_manage_security', name: 'Security Management', description: 'Manage security policies' }
  ]

  const hasPermission = (key) => {
    return userPermissions && userPermissions[key] === true
  }

  const permissionCount = permissionsList.filter(p => hasPermission(p.key)).length

  return (
    <div className="space-y-6">
      {/* User Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-dark"
      >
        <div className="flex items-center space-x-4">
          <div className={`p-3 rounded-lg border ${currentRoleConfig.color}`}>
            <RoleIcon className="w-8 h-8" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-dark-900">{user.name}</h2>
            <p className="text-dark-600 flex items-center space-x-2">
              <Mail className="w-4 h-4" />
              <span>{user.email}</span>
            </p>
            <div className="flex items-center space-x-4 mt-2 text-sm text-dark-600">
              <div className="flex items-center space-x-1">
                <Shield className="w-4 h-4" />
                <span>{currentRoleConfig.name}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Activity className="w-4 h-4" />
                <span>{permissionCount}/{permissionsList.length} Permissions</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 p-3 bg-dark-300 rounded-lg">
          <p className="text-sm text-dark-600">{currentRoleConfig.description}</p>
        </div>
      </motion.div>

      {/* Permissions List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-dark"
      >
        <h3 className="text-lg font-semibold text-dark-900 mb-4">Your Permissions</h3>
        
        <div className="space-y-3">
          {permissionsList.map((permission, index) => (
            <motion.div
              key={permission.key}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              className="flex items-center justify-between p-3 bg-dark-300 rounded-lg"
            >
              <div className="flex items-center space-x-3">
                {hasPermission(permission.key) ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400" />
                )}
                <div>
                  <p className="font-medium text-dark-900">{permission.name}</p>
                  <p className="text-sm text-dark-600">{permission.description}</p>
                </div>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                hasPermission(permission.key)
                  ? 'bg-green-400/10 text-green-400'
                  : 'bg-red-400/10 text-red-400'
              }`}>
                {hasPermission(permission.key) ? 'GRANTED' : 'DENIED'}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 p-4 bg-gradient-to-r from-gold-400/10 to-gold-600/10 border border-gold-400/20 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-dark-900">Permission Summary</p>
              <p className="text-sm text-dark-600">
                You have {permissionCount} out of {permissionsList.length} available permissions
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gold-400">
                {Math.round((permissionCount / permissionsList.length) * 100)}%
              </div>
              <div className="text-xs text-dark-600">Access Level</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
