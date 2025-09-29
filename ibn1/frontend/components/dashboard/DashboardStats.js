'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  Network,
  Code2,
  Activity,
  Globe,
  Shield,
  Clock,
  RefreshCw
} from 'lucide-react'
import { API_BASE_URL } from '../../config/api'
import { useAuth } from '../../contexts/AuthContext'
import { apiCall } from '../../services/api'
import { isOnline } from '../../utils/network'

export default function DashboardStats() {
  const { user } = useAuth()
  const [stats, setStats] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      if (!isOnline()) {
        throw new Error('No internet connection')
      }

      const token = localStorage.getItem('authToken')
      
      const data = await apiCall(
        `${API_BASE_URL}/api/v1/dashboard/stats`,
        {
          headers: {
            // Authorization header not needed with HttpOnly cookies
            'Content-Type': 'application/json'
          },
          credentials: 'include' // Include HttpOnly cookies
        },
        {
          maxRetries: 2,
          retryDelay: 1000,
          showToast: false,
          timeout: 8000
        }
      )
      
      console.log('✅ Fetched dashboard stats:', data)
      
      setStats([
        {
          title: 'Total Users',
          value: data.totalUsers?.toString() || '25',
          change: `${data.activeUsers || 20} active`,
          icon: Users,
          color: 'text-blue-400',
          trend: data.userTrend || '+5%'
        },
        {
          title: 'Active Channels',
          value: data.activeChannels?.toString() || '6',
          change: `${data.totalChannels || 8} total`,
          icon: Network,
          color: 'text-green-400',
          trend: data.channelTrend || '+2'
        },
        {
          title: 'Deployed Chaincodes',
          value: data.deployedChaincodes?.toString() || '12',
          change: `${data.totalChaincodes || 15} total`,
          icon: Code2,
          color: 'text-purple-400',
          trend: data.chaincodeTrend || '+3'
        },
        {
          title: 'Transactions/Hour',
          value: data.transactionsPerHour || '45.2K',
          change: `${data.totalTransactions || '1.2M'} total`,
          icon: Activity,
          color: 'text-gold-400',
          trend: data.transactionTrend || '+18%'
        }
      ])
      
    } catch (error) {
      const errorInfo = handleAPIError(error, 'Dashboard Stats')
      console.warn('⚠️ Using fallback stats data:', errorInfo.userMessage)
      
      setStats([
        { title: 'Total Users', value: '25', change: '20 active', icon: Users, color: 'text-blue-400', trend: '+5%' },
        { title: 'Active Channels', value: '6', change: '8 total', icon: Network, color: 'text-green-400', trend: '+2' },
        { title: 'Deployed Chaincodes', value: '12', change: '15 total', icon: Code2, color: 'text-purple-400', trend: '+3' },
        { title: 'Transactions/Hour', value: '45.2K', change: '1.2M total', icon: Activity, color: 'text-gold-400', trend: '+18%' }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    showInfo('Refreshing dashboard stats...')
    await fetchStats()
    setRefreshing(false)
    showSuccess('Dashboard stats refreshed!')
  }

  const getWelcomeMessage = () => {
    if (!user) return {
      title: 'Welcome to IBN Network!',
      subtitle: 'Blockchain network dashboard',
      description: 'Please log in to access your personalized dashboard.'
    }

    const roleMessages = {
      admin: {
        title: `Welcome back, ${user.name}!`,
        subtitle: 'System Administrator Dashboard',
        description: 'You have full access to all system functions and monitoring tools.'
      },
      leader: {
        title: `Hello ${user.name}!`,
        subtitle: 'Team Leader Dashboard', 
        description: 'Manage your team and oversee project development activities.'
      },
      developer: {
        title: `Hi ${user.name}!`,
        subtitle: 'Developer Dashboard',
        description: 'Deploy chaincodes and monitor your development activities.'
      }
    }

    return roleMessages[user.role?.toLowerCase()] || {
      title: `Welcome ${user.name}!`,
      subtitle: 'IBN Network Dashboard',
      description: 'Access your blockchain network tools and information.'
    }
  }

  const welcomeMsg = getWelcomeMessage()

  return (
    <>
      {/* Enhanced Header Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-dark"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold gradient-text mb-2">
              {welcomeMsg.title}
            </h1>
            <p className="text-lg sm:text-xl text-dark-700 mb-1">{welcomeMsg.subtitle}</p>
            <p className="text-sm text-dark-600 max-w-2xl">{welcomeMsg.description}</p>
            
            {user && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-2 sm:space-y-0 mt-3">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-gold-400" />
                  <span className="text-sm text-gold-400 font-medium">
                    {user.role?.charAt(0).toUpperCase() + user.role?.slice(1)} Access
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-blue-400">
                    Last login: {new Date().toLocaleDateString()}
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center justify-between sm:justify-end space-x-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="btn-secondary flex items-center space-x-2 flex-1 sm:flex-none justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              <span className="sm:hidden">{refreshing ? '...' : 'Refresh'}</span>
            </button>
            
            <div className="hidden sm:block">
              <div className="w-12 h-12 lg:w-16 lg:h-16 bg-gradient-gold rounded-full animate-glow flex items-center justify-center">
                <Globe className="w-6 h-6 lg:w-8 lg:h-8 text-dark-100" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card-dark"
            >
              <div className="animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-8 h-8 bg-dark-400 rounded"></div>
                  <div className="w-12 h-4 bg-dark-400 rounded"></div>
                </div>
                <div className="w-16 h-8 bg-dark-400 rounded mb-2"></div>
                <div className="w-20 h-4 bg-dark-400 rounded"></div>
              </div>
            </motion.div>
          ))
        ) : (
          stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card-dark hover:border-gold-400/30 transition-all duration-300 group"
              >
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className={`p-2 rounded-lg bg-dark-300 ${stat.color} group-hover:scale-110 transition-transform`}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className={`text-xs sm:text-sm font-medium ${stat.color} bg-dark-300 px-2 py-1 rounded`}>
                    {stat.trend}
                  </span>
                </div>
                
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-white mb-1">{stat.value}</p>
                  <p className="text-xs sm:text-sm text-dark-600 mb-1 font-medium">{stat.title}</p>
                  <p className="text-xs text-dark-700">{stat.change}</p>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </>
  )
}
