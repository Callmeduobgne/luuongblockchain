import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/dashboard/analytics/user-activity`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader && { 'Authorization': authHeader })
      }
    })

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`)
    }

    const data = await response.json()
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('User activity analytics API error:', error)
    
    // Return fallback data on error
    return NextResponse.json({
      daily_activity: [
        { date: '2025-07-24', logins: 12, actions: 45 },
        { date: '2025-07-25', logins: 15, actions: 52 },
        { date: '2025-07-26', logins: 18, actions: 38 },
        { date: '2025-07-27', logins: 14, actions: 41 },
        { date: '2025-07-28', logins: 16, actions: 48 },
        { date: '2025-07-29', logins: 20, actions: 55 },
        { date: '2025-07-30', logins: 22, actions: 62 }
      ],
      fallback: true
    })
  }
}
