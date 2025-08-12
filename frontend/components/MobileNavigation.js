'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Menu, 
  X, 
  Home, 
  Users, 
  Network, 
  Code2, 
  BarChart3,
  Settings,
  LogOut,
  User
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useRouter } from 'next/navigation'

export default function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { user, logout } = useAuth()
  const router = useRouter()

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Close menu when route changes
  useEffect(() => {
    setIsOpen(false)
  }, [router])

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (!mounted) return

    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, mounted])

  const navigationItems = [
    { name: 'Dashboard', href: '/', icon: Home },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Channels', href: '/admin/channels', icon: Network },
    { name: 'Chaincodes', href: '/admin/chaincodes', icon: Code2 },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ]

  const handleNavigation = (href) => {
    router.push(href)
    setIsOpen(false)
  }

  const handleLogout = async () => {
    await logout()
    setIsOpen(false)
    router.push('/login')
  }

  return (
    <>
      {/* Mobile Menu Button - Only visible on mobile */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-3 bg-dark-300 rounded-lg border border-gold-400/30 hover:bg-dark-200 transition-colors"
          aria-label="Toggle mobile menu"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-gold-400" />
          ) : (
            <Menu className="w-6 h-6 text-gold-400" />
          )}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
              onClick={() => setIsOpen(false)}
            />

            {/* Mobile Menu */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed left-0 top-0 h-full w-80 max-w-[85vw] bg-dark-200 border-r border-gold-400/30 z-50 mobile-safe-area"
            >
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="p-6 border-b border-dark-400">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-gold rounded-full flex items-center justify-center">
                      <span className="text-dark-100 font-bold text-lg">IBN</span>
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">IBN Network</h2>
                      <p className="text-sm text-dark-600">Blockchain Platform</p>
                    </div>
                  </div>
                </div>

                {/* User Info */}
                {user && (
                  <div className="p-4 border-b border-dark-400">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-dark-300 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-gold-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {user.name || user.email}
                        </p>
                        <p className="text-xs text-gold-400 capitalize">
                          {user.role || 'User'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Items */}
                <nav className="flex-1 p-4 space-y-2">
                  {navigationItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <button
                        key={item.name}
                        onClick={() => handleNavigation(item.href)}
                        className="w-full flex items-center space-x-3 p-3 rounded-lg text-left hover:bg-dark-300 transition-colors group"
                      >
                        <Icon className="w-5 h-5 text-dark-600 group-hover:text-gold-400 transition-colors" />
                        <span className="text-dark-700 group-hover:text-white transition-colors">
                          {item.name}
                        </span>
                      </button>
                    )
                  })}
                </nav>

                {/* Footer Actions */}
                <div className="p-4 border-t border-dark-400 space-y-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg text-left hover:bg-red-500/10 transition-colors group"
                  >
                    <LogOut className="w-5 h-5 text-red-400" />
                    <span className="text-red-400 group-hover:text-red-300 transition-colors">
                      Logout
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

// Mobile-friendly breadcrumb component
export function MobileBreadcrumb({ items = [] }) {
  if (items.length === 0) return null

  return (
    <div className="lg:hidden mb-4">
      <div className="flex items-center space-x-2 text-sm">
        {items.map((item, index) => (
          <div key={index} className="flex items-center space-x-2">
            {index > 0 && <span className="text-dark-600">/</span>}
            <span className={index === items.length - 1 ? 'text-gold-400 font-medium' : 'text-dark-600'}>
              {item}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Mobile-friendly page header
export function MobilePageHeader({ title, subtitle, actions = [] }) {
  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold gradient-text">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm sm:text-base text-dark-600 mt-1">
              {subtitle}
            </p>
          )}
        </div>
        
        {actions.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            {actions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={`${action.variant || 'btn-secondary'} flex items-center justify-center space-x-2 text-sm`}
              >
                {action.icon && <action.icon className="w-4 h-4" />}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
