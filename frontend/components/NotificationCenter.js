'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Bell, 
  X, 
  Check, 
  Info, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Clock,
  Users,
  Activity
} from 'lucide-react'
import { useWebSocket } from '../contexts/WebSocketContext'

export function ActivityFeed() {
  const { activities, connectionStatus } = useWebSocket()

  const getActivityIcon = (action) => {
    switch (action) {
      case 'user_login':
        return <Users className="w-4 h-4 text-green-400" />
      case 'user_logout':
        return <Users className="w-4 h-4 text-gray-400" />
      case 'user_created':
        return <Users className="w-4 h-4 text-blue-400" />
      case 'project_created':
        return <Activity className="w-4 h-4 text-purple-400" />
      default:
        return <Activity className="w-4 h-4 text-dark-600" />
    }
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="card-dark">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-dark-900">Recent Activity</h3>
        <div className="flex items-center space-x-1 text-xs text-dark-600">
          <div className={`w-2 h-2 rounded-full ${
            connectionStatus === 'connected' ? 'bg-green-400' : 'bg-red-400'
          }`} />
          <span>Live</span>
        </div>
      </div>

      <div className="space-y-3 max-h-64 overflow-y-auto">
        {activities.length === 0 ? (
          <div className="text-center py-8 text-dark-600">
            <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No recent activity</p>
          </div>
        ) : (
          activities.slice(0, 10).map((activity) => (
            <div key={activity.id} className="flex items-start space-x-3">
              <div className="flex-shrink-0 mt-1">
                {getActivityIcon(activity.action)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-dark-700">
                  <span className="font-medium">{activity.userName}</span>{' '}
                  {activity.details?.message || activity.action.replace('_', ' ')}
                </p>
                <p className="text-xs text-dark-600 mt-1">
                  {formatTime(activity.timestamp)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false)
  const { 
    notifications, 
    getUnreadNotificationCount, 
    markNotificationAsRead, 
    clearNotifications,
    connectionStatus 
  } = useWebSocket()

  const unreadCount = getUnreadNotificationCount()

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-400" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />
      case 'info':
      default:
        return <Info className="w-5 h-5 text-blue-400" />
    }
  }

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
      case 'connecting':
        return <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
      case 'disconnected':
      case 'error':
        return <div className="w-2 h-2 bg-red-400 rounded-full" />
      default:
        return <div className="w-2 h-2 bg-gray-400 rounded-full" />
    }
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) { // Less than 1 minute
      return 'Just now'
    } else if (diff < 3600000) { // Less than 1 hour
      return `${Math.floor(diff / 60000)}m ago`
    } else if (diff < 86400000) { // Less than 1 day
      return `${Math.floor(diff / 3600000)}h ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markNotificationAsRead(notification.id)
    }
  }

  const handleClearAll = () => {
    clearNotifications()
  }

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-300 rounded-lg transition-colors"
      >
        <Bell className="w-6 h-6" />
        
        {/* Unread Count Badge */}
        {unreadCount > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </motion.div>
        )}

        {/* Connection Status Indicator */}
        <div className="absolute -bottom-1 -right-1">
          {getConnectionStatusIcon()}
        </div>
      </motion.button>

      {/* Notification Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Panel */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              className="absolute right-0 top-full mt-2 w-96 bg-dark-200 border border-dark-400 rounded-xl shadow-2xl z-50"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-dark-400">
                <div className="flex items-center space-x-2">
                  <Bell className="w-5 h-5 text-gold-400" />
                  <h3 className="font-semibold text-dark-900">Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-2">
                  {/* Connection Status */}
                  <div className="flex items-center space-x-1 text-xs text-dark-600">
                    {getConnectionStatusIcon()}
                    <span className="capitalize">{connectionStatus}</span>
                  </div>
                  
                  {/* Clear All Button */}
                  {notifications.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="text-xs text-dark-600 hover:text-dark-800 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              {/* Notifications List */}
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-dark-600">
                    <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">No notifications yet</p>
                    <p className="text-xs mt-1">You'll see real-time updates here</p>
                  </div>
                ) : (
                  <div className="divide-y divide-dark-400">
                    {notifications.map((notification) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`p-4 hover:bg-dark-300 transition-colors cursor-pointer ${
                          !notification.read ? 'bg-dark-250' : ''
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start space-x-3">
                          {/* Icon */}
                          <div className="flex-shrink-0 mt-0.5">
                            {getNotificationIcon(notification.type)}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${
                              !notification.read ? 'font-medium text-dark-900' : 'text-dark-700'
                            }`}>
                              {notification.message}
                            </p>
                            
                            {notification.details && (
                              <p className="text-xs text-dark-600 mt-1">
                                {notification.details}
                              </p>
                            )}

                            <div className="flex items-center space-x-2 mt-2 text-xs text-dark-600">
                              <Clock className="w-3 h-3" />
                              <span>{formatTime(notification.timestamp)}</span>
                              
                              {notification.priority === 'high' && (
                                <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded text-xs">
                                  High Priority
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Unread Indicator */}
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0 mt-2" />
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="p-3 border-t border-dark-400 bg-dark-250">
                  <div className="flex items-center justify-between text-xs text-dark-600">
                    <span>{notifications.length} total notifications</span>
                    <div className="flex items-center space-x-1">
                      <Activity className="w-3 h-3" />
                      <span>Real-time updates active</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
