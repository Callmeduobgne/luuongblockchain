'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { usePathname } from 'next/navigation'
import {
  Search,
  User,
  LogOut,
  Menu,
  Sparkles,
  Shield,
  BarChart3,
  Home,
  Users,
  Settings,
  RefreshCw
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { apiClient } from '../services/api'
import dynamic from 'next/dynamic'

// Dynamic import để tránh SSR issues
const NotificationCenter = dynamic(() => import('./NotificationCenter'), {
  ssr: false,
  loading: () => <div className="w-8 h-8 animate-pulse bg-dark-300 rounded"></div>
})

export default function Header() {
  const [mounted, setMounted] = useState(false)
  const [networkStatus, setNetworkStatus] = useState({
    status: 'unknown',
    running: false,
    channels: 0
  })
  const { user, logout } = useAuth()
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
    fetchNetworkStatus()
  }, [])

  const fetchNetworkStatus = async () => {
    try {
      const data = await apiClient.get('/fabric/health')
      setNetworkStatus({
        status: data.overall_status === 'healthy' ? 'healthy' : 'offline',
        running: data.network?.running || false,
        channels: data.chaincodes?.list?.length || 0
      })
    } catch (error) {
      console.error('Failed to fetch network status:', error)
      setNetworkStatus({
        status: 'offline',
        running: false,
        channels: 0
      })
    }
  }

  // Get page info based on pathname
  const getPageInfo = (path) => {
    const pageMap = {
      '/': { title: 'Dashboard', subtitle: 'System overview and key metrics', icon: Home },
      '/analytics': { title: 'Advanced Analytics', subtitle: 'Comprehensive insights and performance metrics', icon: BarChart3 },
      '/admin/users': { title: 'User Management', subtitle: 'Manage system users and permissions', icon: Users },
      '/admin/projects': { title: 'Project Groups', subtitle: 'Organize and manage project groups', icon: Settings },
      '/admin/channels': { title: 'Blockchain Channels', subtitle: 'Configure blockchain network channels', icon: Settings },
      '/admin/chaincode': { title: 'Chaincode Management', subtitle: 'Deploy and manage smart contracts', icon: Settings }
    }
    return pageMap[path] || { title: 'IBN Network', subtitle: 'Blockchain network management', icon: Home }
  }

  const pageInfo = getPageInfo(pathname)
  const PageIcon = pageInfo.icon

  const handleLogout = async () => {
    await logout()
  }

  // Get role color
  const getRoleColor = (role) => {
    switch(role?.toLowerCase()) {
      case 'admin': return 'text-red-400'
      case 'leader': return 'text-blue-400'
      case 'developer': return 'text-green-400'
      default: return 'text-gold-400'
    }
  }

  const getRoleDisplayName = (role) => {
    switch(role?.toLowerCase()) {
      case 'admin': return 'System Administrator'
      case 'leader': return 'Team Leader'
      case 'developer': return 'Developer'
      default: return 'User'
    }
  }

  if (!mounted) {
    return (
      <div className="bg-dark-200 border-b border-dark-400 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-dark-300 rounded-lg animate-pulse"></div>
            <div className="space-y-2">
              <div className="w-32 h-4 bg-dark-300 rounded animate-pulse"></div>
              <div className="w-48 h-3 bg-dark-300 rounded animate-pulse"></div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-dark-300 rounded animate-pulse"></div>
            <div className="w-8 h-8 bg-dark-300 rounded animate-pulse"></div>
            <div className="w-24 h-8 bg-dark-300 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-dark-200 border-b border-dark-400 px-6 py-4"
    >
      <div className="flex items-center justify-between">
        {/* Left Section - Page Title */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-gold-400/10 text-gold-400">
              <PageIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">{pageInfo.title}</h1>
              <p className="text-sm text-dark-600">{pageInfo.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <NotificationCenter />

          {/* User Profile */}
          <div className="flex items-center space-x-3 bg-dark-300 rounded-lg px-4 py-2 border border-dark-400 hover:border-gold-500 transition-colors">
            <div className="relative">
              <div className="w-8 h-8 bg-gradient-gold rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-dark-100" />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 border-2 border-dark-300 rounded-full"></div>
            </div>
            
            <div className="hidden md:block">
              <p className="text-sm font-medium text-dark-900">{user?.name || 'User'}</p>
              <p className={`text-xs ${getRoleColor(user?.role)} flex items-center font-medium`}>
                <Shield className="w-3 h-3 mr-1" />
                {getRoleDisplayName(user?.role)}
              </p>
            </div>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleLogout}
              className="p-1 text-dark-600 hover:text-gold-400 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-4 flex items-center justify-between bg-dark-300 rounded-lg px-4 py-2"
      >
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full animate-pulse ${
              networkStatus.running ? 'bg-green-400' : 'bg-red-400'
            }`}></div>
            <span className="text-sm text-dark-700">
              Network Status: {networkStatus.running ? 'Healthy' : 'Offline'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Sparkles className={`w-4 h-4 ${
              networkStatus.channels > 0 ? 'text-gold-400' : 'text-gray-400'
            }`} />
            <span className="text-sm text-dark-700">
              {networkStatus.channels} Active Channel{networkStatus.channels !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchNetworkStatus}
            className="flex items-center space-x-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-dark-700">Last Block:</span>
            <span className="text-sm font-mono text-gold-400">#1,234,567</span>
          </div>
        </div>
      </motion.div>
    </motion.header>
  )
}
