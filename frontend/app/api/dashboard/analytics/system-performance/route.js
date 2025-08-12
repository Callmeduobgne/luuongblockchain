import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/dashboard/analytics/system-performance`, {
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
    console.error('System performance analytics API error:', error)
    
    // Generate fallback performance data
    const performanceData = []
    const baseTime = new Date()
    baseTime.setHours(baseTime.getHours() - 24)
    
    for (let i = 0; i < 24; i++) {
      const timestamp = new Date(baseTime.getTime() + (i * 60 * 60 * 1000))
      performanceData.push({
        timestamp: timestamp.toISOString(),
        cpu_usage: Math.round(Math.random() * 60 + 20),
        memory_usage: Math.round(Math.random() * 40 + 30),
        network_io: Math.round(Math.random() * 40 + 10),
        response_time: Math.round(Math.random() * 150 + 50)
      })
    }
    
    return NextResponse.json({
      performance_data: performanceData,
      current_metrics: {
        cpu_usage: Math.round(Math.random() * 20 + 25),
        memory_usage: Math.round(Math.random() * 20 + 35),
        network_io: Math.round(Math.random() * 20 + 15),
        response_time: Math.round(Math.random() * 40 + 80),
        uptime: "99.9%",
        active_connections: Math.floor(Math.random() * 20 + 15)
      },
      fallback: true
    })
  }
}
