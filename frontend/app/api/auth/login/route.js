import { NextResponse } from 'next/server'
import { API_BASE_URL } from '@api'

export async function POST(request) {
  try {
    const body = await request.json()
    const { email, password } = body

    // Validate input
    if (!email || !password) {
      return NextResponse.json({
        message: 'Email and password are required'
      }, { status: 400 })
    }

  // Call backend API
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    })

    if (!response.ok) {
      const errorData = await response.json()
      return NextResponse.json({
        message: errorData.message || 'Login failed'
      }, { status: response.status })
    }

    const data = await response.json()
    return NextResponse.json({
      message: 'Login successful',
      token: data.token,
      refresh_token: data.refresh_token,
      user: data.user
    })

  } catch (error) {
    console.error('Login API error:', error)
    
    // Fallback authentication for demo
    const { email, password } = await request.json()
    
    // Demo accounts
    const demoAccounts = {
      'admin@ibn.com': {
        password: 'admin123',
        user: {
          id: 1,
          name: 'Administrator',
          email: 'admin@ibn.com',
          role: 'Admin',
          avatar: '/avatars/admin.jpg'
        }
      },
      'sarah.wilson@ibn.com': {
        password: 'password123',
        user: {
          id: 2,
          name: 'Sarah Wilson',
          email: 'sarah.wilson@ibn.com',
          role: 'Leader',
          avatar: '/avatars/sarah.jpg'
        }
      },
      'david.rodriguez@ibn.com': {
        password: 'password123',
        user: {
          id: 3,
          name: 'David Rodriguez',
          email: 'david.rodriguez@ibn.com',
          role: 'Developer',
          avatar: '/avatars/david.jpg'
        }
      }
    }

    const account = demoAccounts[email]
    
    if (account && account.password === password) {
      // Generate demo token
      const token = `demo_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      return NextResponse.json({
        message: 'Login successful',
        token: token,
        user: account.user
      })
    } else {
      return NextResponse.json({
        message: 'Invalid email or password'
      }, { status: 401 })
    }
  }
}
