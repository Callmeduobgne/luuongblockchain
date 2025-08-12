import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function POST(request) {
  try {
    const { name, email, password, organization } = await request.json()

    // Validate required fields
    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    // Try to register with backend first
    try {
      const backendResponse = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role: 'developer', // Default role for registration
          msp_id: organization || 'IbnMSP'
        })
      })

      if (backendResponse.ok) {
        const data = await backendResponse.json()
        return NextResponse.json(data)
      } else {
        const errorData = await backendResponse.json()
        return NextResponse.json(
          { message: errorData.message || 'Registration failed' },
          { status: backendResponse.status }
        )
      }
    } catch (backendError) {
      console.warn('Backend registration failed, using fallback:', backendError.message)
      
      // Fallback registration logic
      // Check if email already exists in demo accounts
      const demoAccounts = {
        'admin@ibn.com': true,
        'sarah.wilson@ibn.com': true,
        'david.rodriguez@ibn.com': true,
        'john.doe@ibn.com': true,
        'alice.smith@ibn.com': true
      }

      if (demoAccounts[email.toLowerCase()]) {
        return NextResponse.json(
          { message: 'Email already exists' },
          { status: 400 }
        )
      }

      // Generate avatar from name
      const generateAvatar = (name) => {
        return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2)
      }

      // Create new user (in real app, this would be saved to database)
      const newUser = {
        id: Date.now(),
        name,
        email,
        role: 'Developer',
        avatar: generateAvatar(name),
        status: 'Active',
        organization: organization || 'IbnMSP',
        created_at: new Date().toISOString()
      }

      // Generate a simple token (in real app, use proper JWT)
      const token = `mock_token_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      return NextResponse.json({
        success: true,
        message: 'Registration successful',
        token,
        user: newUser
      })
    }
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    )
  }
}
