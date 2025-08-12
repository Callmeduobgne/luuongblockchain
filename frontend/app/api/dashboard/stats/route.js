import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend using centralized API base URL
  const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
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
    console.error('Dashboard stats API error:', error)
    
    // Return fallback data on error
    return NextResponse.json({
      totalUsers: 24,
      activeUsers: 18,
      totalProjects: 15,
      activeProjects: 12,
      totalChannels: 8,
      activeChannels: 7,
      totalTransactions: 45868,
      transactionsPerHour: 63.7,
      networkUptime: "99.9%",
      lastUpdated: new Date().toISOString(),
      fallback: true
    })
  }
}
