'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  BarChart3,
  Users,
  FolderOpen,
  Network,
  Code2,
  Upload,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LogOut,
  Shield
} from 'lucide-react'
import { showSuccess } from '../utils/toast'
import { useAuth } from '../contexts/AuthContext'
import { useUnifiedToast } from '../components/UnifiedToastProvider'
import { hasPermission, canAccess, PERMISSIONS } from '../utils/permissions'

const sidebarItems = [
  {
    icon: LayoutDashboard,
    label: 'Dashboard',
    href: '/',
    permission: null // Always visible
  },
  {
    icon: BarChart3,
    label: 'Analytics',
    href: '/analytics',
    permission: PERMISSIONS.VIEW_ANALYTICS
  },
  {
    icon: Users,
    label: 'User Management',
    href: '/admin/users',
    permission: PERMISSIONS.MANAGE_USERS
  },
  {
    icon: FolderOpen,
    label: 'Project Groups',
    href: '/admin/projects',
    permission: PERMISSIONS.MANAGE_PROJECTS
  },
  {
    icon: Network,
    label: 'Blockchain Channels',
    href: '/admin/channels',
    permission: PERMISSIONS.VIEW_CHANNELS
  },
  {
    icon: Code2,
    label: 'Chaincode Management',
    href: '/admin/chaincode',
    permission: PERMISSIONS.DEPLOY_CHAINCODE
  },
  {
    icon: Upload,
    label: 'Deploy Chaincode',
    href: '/admin/deploy-chaincode',
    permission: PERMISSIONS.DEPLOY_CHAINCODE
  },
  {
    icon: Shield,
    label: 'Role Permissions',
    href: '/admin/permissions',
    permission: PERMISSIONS.VIEW_USER_DETAILS // Admin and Leader can view
  },
  {
    icon: Sparkles,
    label: 'Chain-Bridge',
    href: '/bridge',
    permission: PERMISSIONS.DEVELOP_CHAINCODE // Developers can access
  },
  {
    icon: Settings,
    label: 'Settings',
    href: '/settings',
    permission: PERMISSIONS.SYSTEM_ADMIN
  },
]

export default function Sidebar({ activeItem, setActiveItem }) {
  // Sidebar is always pinned open
  const isOpen = true
  const { user, logout } = useAuth()
  const { showInfo } = useUnifiedToast()
  const router = useRouter()
  const pathname = usePathname()

  // Update active item based on current pathname
  useEffect(() => {
    const currentItem = sidebarItems.find(item => item.href === pathname)
    if (currentItem && setActiveItem) {
      setActiveItem(currentItem.label)
    }
  }, [pathname, setActiveItem])

  const handleLogout = async () => {
    showInfo('Đang đăng xuất...', 2000)

    // Logout immediately without delay
    await logout()
  }

  const handleNavigation = (item) => {
    // Update active item
    setActiveItem(item.label)

    // Navigate to the URL
    if (item.href) {
      router.push(item.href)
    }
  }

  // Filter sidebar items based on user permissions
  const getVisibleSidebarItems = () => {
    if (!user) return sidebarItems.filter(item => !item.permission) // Only show items without permission requirements

    return sidebarItems.filter(item => {
      // Always show items without permission requirements (like Dashboard)
      if (!item.permission) return true

      // Check if user has the required permission
      return hasPermission(user, item.permission)
    })
  }

  const visibleSidebarItems = getVisibleSidebarItems()

  return (
    <motion.div
      initial={{ x: -250 }}
      animate={{ x: 0 }}
      className="fixed left-0 top-0 h-full w-64 bg-dark-200 border-r border-dark-400 z-50"
    >
      {/* Header - Always visible */}
      <div className="flex items-center justify-center p-4 border-b border-dark-400">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center space-x-2"
        >
          <Sparkles className="w-8 h-8 text-gold-400 animate-pulse" />
          <h1 className="text-xl font-bold gradient-text">IBN Network</h1>
        </motion.div>
      </div>

      {/* Navigation */}
      <nav className="mt-6 px-3">
        {visibleSidebarItems.map((item, index) => {
          const Icon = item.icon
          const isActive = activeItem === item.label
          
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`sidebar-item mb-2 ${isActive ? 'active' : ''}`}
              onClick={() => handleNavigation(item)}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-gold-400' : 'text-dark-600'} group-hover:text-gold-400 transition-colors`} />
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="ml-3 text-sm font-medium"
              >
                {item.label}
              </motion.span>
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute right-0 w-1 h-full bg-gold-400 rounded-l"
                />
              )}
            </motion.div>
          )
        })}
      </nav>

      {/* Logout Button */}
      <div className="absolute bottom-20 left-0 right-0 px-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLogout}
          className={`w-full flex items-center space-x-3 p-3 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors ${
            !isOpen && 'justify-center'
          }`}
        >
          <LogOut className="w-5 h-5" />
          {isOpen && <span className="font-medium">Logout</span>}
        </motion.button>
      </div>

      {/* Footer */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-4 left-4 right-4"
        >
          <div className="card-dark p-4 text-center">
            <div className="w-12 h-12 bg-gradient-gold rounded-full mx-auto mb-2 animate-glow"></div>
            <p className="text-sm text-dark-700">Blockchain Network</p>
            <p className="text-xs text-gold-400">v1.0.0</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
