// Mock WebSocket service for real-time updates
// Temporary implementation until backend WebSocket is ready

class WebSocketService {
  constructor() {
    this.listeners = new Map()
    this.isConnecting = false
    this.isAuthenticated = false
    this.currentUserId = null
  }

  // Mock connect method
  connect(token = null) {
    console.log('WebSocket: Using mock connection (backend WebSocket not implemented)')

    // Simulate successful connection
    setTimeout(() => {
      this.isConnecting = false
      this.isAuthenticated = !!token
      this.emit('connected')

      // Simulate some mock activities
      this.simulateMockData()
    }, 100)

    return Promise.resolve()
  }

  // Disconnect from WebSocket
  disconnect() {
    console.log('WebSocket: Mock disconnect')
    this.isAuthenticated = false
    this.emit('disconnected')
  }

  // Send message to server (mock)
  send(type, data = {}) {
    console.log('WebSocket: Mock send', type, data)
    return true
  }

  // Handle incoming messages
  handleMessage(message) {
    const { type, data } = message

    switch (type) {
      case 'pong':
        this.handlePong()
        break
      case 'user_created':
        this.emit('userCreated', data)
        break
      case 'user_updated':
        this.emit('userUpdated', data)
        break
      case 'user_deleted':
        this.emit('userDeleted', data)
        break
      case 'project_created':
        this.emit('projectCreated', data)
        break
      case 'project_updated':
        this.emit('projectUpdated', data)
        break
      case 'notification':
        this.emit('notification', data)
        break
      case 'activity':
        this.emit('activity', data)
        break
      case 'system_status':
        this.emit('systemStatus', data)
        break
      default:
        this.emit(type, data)
    }
  }

  // Event listener management
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback)
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data)
        } catch (error) {
          console.error(`Error in WebSocket event listener for ${event}:`, error)
        }
      })
    }
  }

  // Heartbeat mechanism
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.send('ping')
        
        // Set timeout for pong response
        this.heartbeatTimeout = setTimeout(() => {
          console.warn('Heartbeat timeout, closing connection')
          this.ws.close()
        }, 5000)
      }
    }, 30000) // Send ping every 30 seconds
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout)
      this.heartbeatTimeout = null
    }
  }

  handlePong() {
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout)
      this.heartbeatTimeout = null
    }
  }

  // Auto-reconnect logic
  scheduleReconnect() {
    this.reconnectAttempts++
    const delay = Math.min(this.reconnectInterval * Math.pow(2, this.reconnectAttempts), 30000)
    
    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`)
    
    setTimeout(() => {
      if (this.reconnectAttempts <= this.maxReconnectAttempts) {
        console.log(`Reconnect attempt ${this.reconnectAttempts}`)
        this.connect()
      }
    }, delay)
  }

  // Get connection status
  getStatus() {
    if (!this.ws) return 'disconnected'
    
    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return 'connecting'
      case WebSocket.OPEN:
        return 'connected'
      case WebSocket.CLOSING:
        return 'closing'
      case WebSocket.CLOSED:
        return 'disconnected'
      default:
        return 'unknown'
    }
  }

  // Check if connected
  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN
  }

  // Subscribe to specific events
  subscribeToUserEvents(callback) {
    this.on('userCreated', callback)
    this.on('userUpdated', callback)
    this.on('userDeleted', callback)
  }

  subscribeToProjectEvents(callback) {
    this.on('projectCreated', callback)
    this.on('projectUpdated', callback)
  }

  subscribeToNotifications(callback) {
    this.on('notification', callback)
  }

  subscribeToActivity(callback) {
    this.on('activity', callback)
  }

  // Send user activity
  sendActivity(activity) {
    this.send('activity', {
      ...activity,
      userId: this.currentUserId,
      timestamp: new Date().toISOString()
    })
  }

  // Send notification
  sendNotification(notification) {
    this.send('notification', notification)
  }

  // Set current user for activity tracking
  setCurrentUser(userId) {
    this.currentUserId = userId
  }

  // Simulate mock data for demo purposes
  simulateMockData() {
    // Simulate some activities
    const mockActivities = [
      {
        id: Date.now() + 1,
        user: 'admin@ibn.com',
        action: 'user_login',
        message: 'logged into the system',
        timestamp: new Date().toISOString(),
        type: 'user'
      },
      {
        id: Date.now() + 2,
        user: 'sarah.wilson@ibn.com',
        action: 'project_viewed',
        message: 'viewed project Smart Energy Grid',
        timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
        type: 'project'
      }
    ]

    // Emit mock activities
    setTimeout(() => {
      this.emit('activity', mockActivities[0])
    }, 2000)

    setTimeout(() => {
      this.emit('activity', mockActivities[1])
    }, 5000)

    // Simulate online users
    setTimeout(() => {
      this.emit('user_status', {
        type: 'user_online',
        userId: 'admin',
        username: 'Admin User'
      })
    }, 1000)
  }
}

// Create singleton instance
const websocketService = new WebSocketService()

export default websocketService
