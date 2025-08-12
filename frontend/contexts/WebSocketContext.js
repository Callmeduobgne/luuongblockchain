'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import websocketService from '../services/websocket'
import { useAuth } from './AuthContext'
import { showSuccess, showError } from '../utils/toast'

const WebSocketContext = createContext()

export const useWebSocket = () => {
  const context = useContext(WebSocketContext)
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider')
  }
  return context
}

export const WebSocketProvider = ({ children }) => {
  const [mounted, setMounted] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState('disconnected')
  const [notifications, setNotifications] = useState([])
  const [activities, setActivities] = useState([])
  const [onlineUsers, setOnlineUsers] = useState([])
  const { user, isAuthenticated } = useAuth()

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Connect/disconnect based on authentication
  useEffect(() => {
    if (!mounted) return

    if (isAuthenticated && user) {
      const token = localStorage.getItem('authToken')
      websocketService.setCurrentUser(user.id)
      websocketService.connect(token)
    } else {
      websocketService.disconnect()
    }

    return () => {
      websocketService.disconnect()
    }
  }, [isAuthenticated, user])

  // Set up event listeners
  useEffect(() => {
    // Connection status listeners
    const handleConnected = () => {
      setConnectionStatus('connected')
      showSuccess('Connected to real-time updates')
    }

    const handleDisconnected = () => {
      setConnectionStatus('disconnected')
    }

    const handleError = (error) => {
      setConnectionStatus('error')
      showError('Connection error occurred')
    }

    // Data listeners
    const handleNotification = (notification) => {
      setNotifications(prev => [notification, ...prev].slice(0, 50)) // Keep last 50
      
      // Show toast for important notifications
      if (notification.priority === 'high') {
        showSuccess(notification.message)
      }
    }

    const handleActivity = (activity) => {
      setActivities(prev => [activity, ...prev].slice(0, 100)) // Keep last 100
    }

    const handleUserCreated = (userData) => {
      showSuccess(`New user ${userData.name} has been created`)
      // Emit custom event for components to listen
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('userListChanged', { detail: { type: 'created', user: userData } }))
      }
    }

    const handleUserUpdated = (userData) => {
      showSuccess(`User ${userData.name} has been updated`)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('userListChanged', { detail: { type: 'updated', user: userData } }))
      }
    }

    const handleUserDeleted = (userData) => {
      showSuccess(`User ${userData.name} has been deleted`)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('userListChanged', { detail: { type: 'deleted', user: userData } }))
      }
    }

    const handleSystemStatus = (status) => {
      if (status.onlineUsers) {
        setOnlineUsers(status.onlineUsers)
      }
    }

    // Register listeners
    websocketService.on('connected', handleConnected)
    websocketService.on('disconnected', handleDisconnected)
    websocketService.on('error', handleError)
    websocketService.on('notification', handleNotification)
    websocketService.on('activity', handleActivity)
    websocketService.on('userCreated', handleUserCreated)
    websocketService.on('userUpdated', handleUserUpdated)
    websocketService.on('userDeleted', handleUserDeleted)
    websocketService.on('systemStatus', handleSystemStatus)

    // Cleanup listeners
    return () => {
      websocketService.off('connected', handleConnected)
      websocketService.off('disconnected', handleDisconnected)
      websocketService.off('error', handleError)
      websocketService.off('notification', handleNotification)
      websocketService.off('activity', handleActivity)
      websocketService.off('userCreated', handleUserCreated)
      websocketService.off('userUpdated', handleUserUpdated)
      websocketService.off('userDeleted', handleUserDeleted)
      websocketService.off('systemStatus', handleSystemStatus)
    }
  }, [mounted, isAuthenticated, user])

  // Send notification
  const sendNotification = useCallback((message, type = 'info', priority = 'normal') => {
    const notification = {
      id: Date.now().toString(),
      message,
      type,
      priority,
      timestamp: new Date().toISOString(),
      userId: user?.id
    }
    websocketService.sendNotification(notification)
  }, [user])

  // Send activity
  const sendActivity = useCallback((action, details = {}) => {
    const activity = {
      id: Date.now().toString(),
      action,
      details,
      userId: user?.id,
      userName: user?.name,
      timestamp: new Date().toISOString()
    }
    websocketService.sendActivity(activity)
  }, [user])

  // Subscribe to specific events
  const subscribeToUserEvents = useCallback((callback) => {
    websocketService.subscribeToUserEvents(callback)
    return () => {
      websocketService.off('userCreated', callback)
      websocketService.off('userUpdated', callback)
      websocketService.off('userDeleted', callback)
    }
  }, [])

  const subscribeToProjectEvents = useCallback((callback) => {
    websocketService.subscribeToProjectEvents(callback)
    return () => {
      websocketService.off('projectCreated', callback)
      websocketService.off('projectUpdated', callback)
    }
  }, [])

  // Clear notifications
  const clearNotifications = useCallback(() => {
    setNotifications([])
  }, [])

  // Clear activities
  const clearActivities = useCallback(() => {
    setActivities([])
  }, [])

  // Get unread notification count
  const getUnreadNotificationCount = useCallback(() => {
    return notifications.filter(n => !n.read).length
  }, [notifications])

  // Mark notification as read
  const markNotificationAsRead = useCallback((notificationId) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    )
  }, [])

  const value = {
    // Connection status
    connectionStatus,
    isConnected: connectionStatus === 'connected',
    
    // Data
    notifications,
    activities,
    onlineUsers,
    
    // Actions
    sendNotification,
    sendActivity,
    clearNotifications,
    clearActivities,
    markNotificationAsRead,
    
    // Subscriptions
    subscribeToUserEvents,
    subscribeToProjectEvents,
    
    // Utilities
    getUnreadNotificationCount,
    
    // Direct access to service
    websocketService
  }

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  )
}
