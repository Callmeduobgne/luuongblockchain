'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Shield, 
  Users, 
  FolderOpen, 
  Network, 
  Code2, 
  Settings,
  Eye,
  FileText,
  CheckCircle,
  XCircle,
  Crown,
  UserCheck,
  Laptop
} from 'lucide-react'

const roleConfig = {
  admin: {
    name: 'System Administrator',
    icon: Crown,
    color: 'text-red-400 bg-red-400/10',
    description: 'Full system access with all administrative privileges'
  },
  leader: {
    name: 'Team Leader',
    icon: UserCheck,
    color: 'text-blue-400 bg-blue-400/10',
    description: 'Team management and project oversight capabilities'
  },
  developer: {
    name: 'Developer',
    icon: Laptop,
    color: 'text-green-400 bg-green-400/10',
    description: 'Development and deployment focused permissions'
  }
}

const permissionCategories = {
  'User Management': {
    icon: Users,
    permissions: [
      {
        key: 'user_management',
        name: 'Manage Users',
        description: 'Create, edit, delete users and assign roles',
        admin: true,
        leader: true,
        developer: false
      },
      {
        key: 'can_view_user_details',
        name: 'View User Details',
        description: 'Access detailed user information and profiles',
        admin: true,
        leader: true,
        developer: false
      }
    ]
  },
  'Project Management': {
    icon: FolderOpen,
    permissions: [
      {
        key: 'project_management',
        name: 'Manage Projects',
        description: 'Create, edit, delete projects and assign members',
        admin: true,
        leader: true,
        developer: false
      },
      {
        key: 'can_join_projects',
        name: 'Join Projects',
        description: 'Participate in assigned projects',
        admin: true,
        leader: true,
        developer: true
      }
    ]
  },
  'Blockchain Network': {
    icon: Network,
    permissions: [
      {
        key: 'channel_management',
        name: 'Manage Channels',
        description: 'Create, configure blockchain channels',
        admin: true,
        leader: true,
        developer: false
      },
      {
        key: 'can_view_channels',
        name: 'View Channels',
        description: 'View blockchain channel information',
        admin: true,
        leader: true,
        developer: true
      }
    ]
  },
  'Chaincode Development': {
    icon: Code2,
    permissions: [
      {
        key: 'chaincode_management',
        name: 'Deploy Chaincodes',
        description: 'Deploy, upgrade, invoke smart contracts',
        admin: true,
        leader: true,
        developer: true
      },
      {
        key: 'can_develop_chaincode',
        name: 'Develop Chaincodes',
        description: 'Write and test smart contracts',
        admin: true,
        leader: true,
        developer: true
      }
    ]
  },
  'System Administration': {
    icon: Settings,
    permissions: [
      {
        key: 'system_admin',
        name: 'System Administration',
        description: 'Full system configuration and maintenance',
        admin: true,
        leader: false,
        developer: false
      },
      {
        key: 'can_manage_security',
        name: 'Security Management',
        description: 'Manage security settings and policies',
        admin: true,
        leader: false,
        developer: false
      },
      {
        key: 'can_view_logs',
        name: 'View System Logs',
        description: 'Access system logs and audit trails',
        admin: true,
        leader: false,
        developer: false
      }
    ]
  },
  'Analytics & Monitoring': {
    icon: Eye,
    permissions: [
      {
        key: 'can_view_analytics',
        name: 'View Analytics',
        description: 'Access system analytics and reports',
        admin: true,
        leader: true,
        developer: false
      },
      {
        key: 'can_export_data',
        name: 'Export Data',
        description: 'Export system data and reports',
        admin: true,
        leader: true,
        developer: false
      }
    ]
  }
}

export default function RolePermissionsMatrix() {
  const [selectedRole, setSelectedRole] = useState('admin')

  const PermissionIcon = ({ hasPermission }) => (
    hasPermission ? (
      <CheckCircle className="w-5 h-5 text-green-400" />
    ) : (
      <XCircle className="w-5 h-5 text-red-400" />
    )
  )

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl font-bold gradient-text mb-2">Role-Based Access Control</h1>
        <p className="text-dark-700">Blockchain network permissions matrix by user roles</p>
      </motion.div>

      {/* Role Selector */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex justify-center space-x-4"
      >
        {Object.entries(roleConfig).map(([role, config]) => {
          const IconComponent = config.icon
          return (
            <motion.button
              key={role}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedRole(role)}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedRole === role
                  ? 'border-gold-400 bg-gold-400/10'
                  : 'border-dark-400 hover:border-gold-400/50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${config.color}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-dark-900">{config.name}</p>
                  <p className="text-xs text-dark-600">{role.toUpperCase()}</p>
                </div>
              </div>
            </motion.button>
          )
        })}
      </motion.div>

      {/* Selected Role Details */}
      <motion.div
        key={selectedRole}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-dark"
      >
        <div className="flex items-center space-x-4 mb-6">
          <div className={`p-3 rounded-lg ${roleConfig[selectedRole].color}`}>
            {React.createElement(roleConfig[selectedRole].icon, { className: "w-6 h-6" })}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-dark-900">
              {roleConfig[selectedRole].name}
            </h2>
            <p className="text-dark-600">{roleConfig[selectedRole].description}</p>
          </div>
        </div>

        {/* Permissions by Category */}
        <div className="space-y-6">
          {Object.entries(permissionCategories).map(([category, categoryData]) => {
            const CategoryIcon = categoryData.icon
            return (
              <div key={category} className="bg-dark-300 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-4">
                  <CategoryIcon className="w-5 h-5 text-gold-400" />
                  <h3 className="font-medium text-dark-900">{category}</h3>
                </div>
                
                <div className="space-y-3">
                  {categoryData.permissions.map((permission) => (
                    <div key={permission.key} className="flex items-center justify-between p-3 bg-dark-200 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <PermissionIcon hasPermission={permission[selectedRole]} />
                          <div>
                            <p className="font-medium text-dark-900">{permission.name}</p>
                            <p className="text-sm text-dark-600">{permission.description}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          permission[selectedRole] 
                            ? 'bg-green-400/10 text-green-400' 
                            : 'bg-red-400/10 text-red-400'
                        }`}>
                          {permission[selectedRole] ? 'ALLOWED' : 'DENIED'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </motion.div>

      {/* Comparison Matrix */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-dark"
      >
        <h2 className="text-xl font-semibold text-dark-900 mb-6">Permissions Comparison Matrix</h2>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-400">
                <th className="text-left py-3 px-4 text-dark-700 font-medium">Permission</th>
                <th className="text-center py-3 px-4 text-dark-700 font-medium">
                  <div className="flex items-center justify-center space-x-2">
                    <Crown className="w-4 h-4 text-red-400" />
                    <span>Admin</span>
                  </div>
                </th>
                <th className="text-center py-3 px-4 text-dark-700 font-medium">
                  <div className="flex items-center justify-center space-x-2">
                    <UserCheck className="w-4 h-4 text-blue-400" />
                    <span>Leader</span>
                  </div>
                </th>
                <th className="text-center py-3 px-4 text-dark-700 font-medium">
                  <div className="flex items-center justify-center space-x-2">
                    <Laptop className="w-4 h-4 text-green-400" />
                    <span>Developer</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(permissionCategories).map(([category, categoryData]) =>
                categoryData.permissions.map((permission) => (
                  <tr key={permission.key} className="border-b border-dark-400/50 hover:bg-dark-300/50">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-dark-900">{permission.name}</p>
                        <p className="text-xs text-dark-600">{category}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <PermissionIcon hasPermission={permission.admin} />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <PermissionIcon hasPermission={permission.leader} />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <PermissionIcon hasPermission={permission.developer} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
