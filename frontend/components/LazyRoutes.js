'use client'

import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

// Lazy load page components
const Dashboard = lazy(() => import('./Dashboard'))
// Note: Only import components that exist
// const UserManagement = lazy(() => import('./admin/UserManagement'))
// const ChannelManagement = lazy(() => import('./admin/ChannelManagement'))
// const ChaincodeManagement = lazy(() => import('./admin/ChaincodeManagement'))
// const Analytics = lazy(() => import('./Analytics'))
// const Settings = lazy(() => import('./Settings'))
// const Profile = lazy(() => import('./Profile'))

// Loading component with skeleton
const PageLoadingSkeleton = ({ title = 'Loading...' }) => (
  <div className="p-4 sm:p-6 space-y-6">
    {/* Header skeleton */}
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark"
    >
      <div className="animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="w-64 h-8 bg-dark-400 rounded mb-2"></div>
            <div className="w-48 h-5 bg-dark-400 rounded mb-1"></div>
            <div className="w-96 h-4 bg-dark-400 rounded"></div>
          </div>
          <div className="w-16 h-16 bg-dark-400 rounded-full"></div>
        </div>
      </div>
    </motion.div>

    {/* Content skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: 4 }).map((_, index) => (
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
            <div className="w-20 h-4 bg-dark-400 rounded mb-1"></div>
            <div className="w-16 h-3 bg-dark-400 rounded"></div>
          </div>
        </motion.div>
      ))}
    </div>

    {/* Loading indicator */}
    <div className="flex items-center justify-center py-12">
      <div className="flex items-center space-x-3">
        <Loader2 className="w-6 h-6 text-gold-400 animate-spin" />
        <span className="text-dark-600">{title}</span>
      </div>
    </div>
  </div>
)

// Error boundary for lazy components
const LazyComponentErrorBoundary = ({ children, fallback, componentName }) => {
  return (
    <Suspense 
      fallback={fallback || <PageLoadingSkeleton title={`Loading ${componentName}...`} />}
    >
      {children}
    </Suspense>
  )
}

// Lazy route components
export const LazyDashboard = (props) => (
  <LazyComponentErrorBoundary 
    componentName="Dashboard"
    fallback={<PageLoadingSkeleton title="Loading Dashboard..." />}
  >
    <Dashboard {...props} />
  </LazyComponentErrorBoundary>
)

// Placeholder components for routes that don't exist yet
const PlaceholderComponent = ({ title }) => (
  <div className="p-6 text-center">
    <h2 className="text-2xl font-bold gradient-text mb-4">{title}</h2>
    <p className="text-dark-600">This component is coming soon!</p>
  </div>
)

export const LazyUserManagement = (props) => (
  <LazyComponentErrorBoundary
    componentName="User Management"
    fallback={<PageLoadingSkeleton title="Loading User Management..." />}
  >
    <PlaceholderComponent title="User Management" {...props} />
  </LazyComponentErrorBoundary>
)

export const LazyChannelManagement = (props) => (
  <LazyComponentErrorBoundary
    componentName="Channel Management"
    fallback={<PageLoadingSkeleton title="Loading Channel Management..." />}
  >
    <PlaceholderComponent title="Channel Management" {...props} />
  </LazyComponentErrorBoundary>
)

export const LazyChaincodeManagement = (props) => (
  <LazyComponentErrorBoundary
    componentName="Chaincode Management"
    fallback={<PageLoadingSkeleton title="Loading Chaincode Management..." />}
  >
    <PlaceholderComponent title="Chaincode Management" {...props} />
  </LazyComponentErrorBoundary>
)

export const LazyAnalytics = (props) => (
  <LazyComponentErrorBoundary
    componentName="Analytics"
    fallback={<PageLoadingSkeleton title="Loading Analytics..." />}
  >
    <PlaceholderComponent title="Analytics" {...props} />
  </LazyComponentErrorBoundary>
)

export const LazySettings = (props) => (
  <LazyComponentErrorBoundary
    componentName="Settings"
    fallback={<PageLoadingSkeleton title="Loading Settings..." />}
  >
    <PlaceholderComponent title="Settings" {...props} />
  </LazyComponentErrorBoundary>
)

export const LazyProfile = (props) => (
  <LazyComponentErrorBoundary
    componentName="Profile"
    fallback={<PageLoadingSkeleton title="Loading Profile..." />}
  >
    <PlaceholderComponent title="Profile" {...props} />
  </LazyComponentErrorBoundary>
)

// Route preloader utility
export const preloadRoute = (routeName) => {
  const routes = {
    dashboard: () => import('./Dashboard')
    // Add other routes when components are created
    // users: () => import('./admin/UserManagement'),
    // channels: () => import('./admin/ChannelManagement'),
    // chaincodes: () => import('./admin/ChaincodeManagement'),
    // analytics: () => import('./Analytics'),
    // settings: () => import('./Settings'),
    // profile: () => import('./Profile')
  }

  const loader = routes[routeName]
  if (loader) {
    loader().catch(error => {
      console.warn(`Failed to preload ${routeName} route:`, error)
    })
  }
}

// Preload critical routes on app start
export const preloadCriticalRoutes = () => {
  // Preload dashboard and user management as they're most commonly accessed
  preloadRoute('dashboard')
  preloadRoute('users')
}

// Route-based code splitting with priority
export const RouteManager = {
  // High priority routes (preload immediately)
  highPriority: ['dashboard', 'users'],
  
  // Medium priority routes (preload on user interaction)
  mediumPriority: ['channels', 'chaincodes'],
  
  // Low priority routes (load on demand)
  lowPriority: ['analytics', 'settings', 'profile'],

  // Preload routes based on priority
  preloadByPriority: (priority = 'high') => {
    let routesToPreload = []
    
    switch (priority) {
      case 'high':
        routesToPreload = RouteManager.highPriority
        break
      case 'medium':
        routesToPreload = [...RouteManager.highPriority, ...RouteManager.mediumPriority]
        break
      case 'all':
        routesToPreload = [...RouteManager.highPriority, ...RouteManager.mediumPriority, ...RouteManager.lowPriority]
        break
    }

    routesToPreload.forEach(route => {
      setTimeout(() => preloadRoute(route), Math.random() * 1000) // Stagger preloading
    })
  },

  // Preload route on hover (for navigation links)
  preloadOnHover: (routeName) => {
    return {
      onMouseEnter: () => preloadRoute(routeName),
      onFocus: () => preloadRoute(routeName)
    }
  }
}

export default {
  LazyDashboard,
  LazyUserManagement,
  LazyChannelManagement,
  LazyChaincodeManagement,
  LazyAnalytics,
  LazySettings,
  LazyProfile,
  preloadRoute,
  preloadCriticalRoutes,
  RouteManager
}
