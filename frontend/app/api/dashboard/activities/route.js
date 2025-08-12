import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/dashboard/recent-activities`, {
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
    console.error('Dashboard activities API error:', error)
    
    // Return fallback data on error
    return NextResponse.json({
      activities: [
        {
          id: "1",
          user: "admin@ibn.com",
          action: "user_login",
          message: "logged into the system",
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          type: "user"
        },
        {
          id: "2",
          user: "sarah.wilson@ibn.com",
          action: "project_created",
          message: "created new project 'Smart Energy Grid'",
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          type: "project"
        },
        {
          id: "3",
          user: "david.rodriguez@ibn.com",
          action: "channel_viewed",
          message: "viewed channel 'supply-chain-channel'",
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          type: "channel"
        }
      ],
      fallback: true
    })
  }
}
