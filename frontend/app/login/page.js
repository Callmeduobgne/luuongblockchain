'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Shield,
  LogIn,
  Network
} from 'lucide-react'
import { showSuccess, showError } from '../../utils/toast'
import { useAuth } from '../../contexts/AuthContext'
import Link from 'next/link'

export default function LoginPage() {
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [mounted, setMounted] = useState(false)
  const router = useRouter()
  const { login } = useAuth()

  // Handle mounting to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Check if user is already authenticated
  useEffect(() => {
    if (!mounted) return

    const token = localStorage.getItem('authToken')
    const user = localStorage.getItem('user')

    if (token && user) {
      // User is already logged in, redirect to dashboard
      router.push('/')
    }
  }, [router, mounted])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrors({})

    try {
      const result = await login(loginData)

      if (result.success) {
        showSuccess('Login successful!')
        router.push('/')
      } else {
        setErrors({ general: result.message || 'Login failed' })
        showError(result.message || 'Login failed')
      }
    } catch (error) {
      console.error('Login error:', error)
      const errorMessage = error.message || 'Network error. Please try again.'
      setErrors({ general: errorMessage })
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async (email, password) => {
    setLoginData({ email, password })
    setLoading(true)
    setErrors({})

    try {
      const result = await login({ email, password })

      if (result.success) {
        showSuccess('Demo login successful!')
        router.push('/')
      } else {
        setErrors({ general: result.message || 'Demo login failed' })
        showError(result.message || 'Demo login failed')
      }
    } catch (error) {
      console.error('Demo login error:', error)
      const errorMessage = error.message || 'Network error. Please try again.'
      setErrors({ general: errorMessage })
      showError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark-100 via-dark-200 to-dark-300 flex items-center justify-center p-4">
        <div className="flex items-center space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-gold-400" />
          <span className="text-dark-600">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-100 via-dark-200 to-dark-300 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-dark"
        >
          <div className="text-center mb-8">
            <Shield className="w-12 h-12 text-gold-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold gradient-text mb-2">IBN Network</h1>
            <p className="text-dark-600">Sign in to your account</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {errors.general && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <p className="text-red-400 text-sm">{errors.general}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-dark-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-dark-500" />
                <input
                  type="email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="input-dark pl-10"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-dark-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-dark-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="input-dark pl-10 pr-10"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-dark-500 hover:text-dark-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center space-x-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </motion.button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-dark-600">
              Don't have an account?{' '}
              <Link href="/register" className="text-gold-400 hover:text-gold-300 font-medium">
                Create one here
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Demo Accounts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-dark"
        >
          <h3 className="text-lg font-semibold text-dark-900 mb-4 flex items-center">
            <Network className="w-5 h-5 mr-2 text-gold-400" />
            Demo Accounts
          </h3>
          <p className="text-sm text-dark-600 mb-4">
            Click any account below to login instantly with demo credentials:
          </p>
          <div className="space-y-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleDemoLogin('admin@ibn.com', 'admin123')}
              disabled={loading}
              className="w-full p-3 bg-dark-300 hover:bg-dark-400 rounded-lg transition-colors text-left"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-dark-900">System Administrator</p>
                  <p className="text-sm text-dark-600">admin@ibn.com</p>
                  <p className="text-xs text-dark-500 mt-1">Password: admin123</p>
                </div>
                <span className="px-2 py-1 bg-red-400/10 text-red-400 rounded text-xs font-medium">
                  Admin
                </span>
              </div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleDemoLogin('jane.smith@ibn.com', 'leader123')}
              disabled={loading}
              className="w-full p-3 bg-dark-300 hover:bg-dark-400 rounded-lg transition-colors text-left"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-dark-900">Jane Smith</p>
                  <p className="text-sm text-dark-600">jane.smith@ibn.com</p>
                  <p className="text-xs text-dark-500 mt-1">Password: leader123</p>
                </div>
                <span className="px-2 py-1 bg-blue-400/10 text-blue-400 rounded text-xs font-medium">
                  Leader
                </span>
              </div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleDemoLogin('john.doe@ibn.com', 'developer123')}
              disabled={loading}
              className="w-full p-3 bg-dark-300 hover:bg-dark-400 rounded-lg transition-colors text-left"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-dark-900">John Doe</p>
                  <p className="text-sm text-dark-600">john.doe@ibn.com</p>
                  <p className="text-xs text-dark-500 mt-1">Password: developer123</p>
                </div>
                <span className="px-2 py-1 bg-green-400/10 text-green-400 rounded text-xs font-medium">
                  Developer
                </span>
              </div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleDemoLogin('alice.johnson@ibn.com', 'developer123')}
              disabled={loading}
              className="w-full p-3 bg-dark-300 hover:bg-dark-400 rounded-lg transition-colors text-left"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-dark-900">Alice Johnson</p>
                  <p className="text-sm text-dark-600">alice.johnson@ibn.com</p>
                  <p className="text-xs text-dark-500 mt-1">Password: developer123</p>
                </div>
                <span className="px-2 py-1 bg-green-400/10 text-green-400 rounded text-xs font-medium">
                  Developer
                </span>
              </div>
            </motion.button>
          </div>
        </motion.div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-sm text-dark-600 mt-4"
        >
          <p>© 2025 IBN Network. Powered by Hyperledger Fabric.</p>
        </motion.div>
      </div>
    </div>
  )
}
