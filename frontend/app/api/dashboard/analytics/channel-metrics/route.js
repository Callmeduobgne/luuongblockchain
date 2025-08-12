import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/dashboard/analytics/channel-metrics`, {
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
    console.error('Channel metrics analytics API error:', error)
    
    // Return fallback channel metrics
    return NextResponse.json({
      channel_metrics: [
        {
          name: "supply-chain-channel",
          transaction_count: 15420,
          block_height: 2847,
          organizations: 4,
          peers: 8,
          status: "Active",
          last_activity: new Date().toISOString()
        },
        {
          name: "finance-channel",
          transaction_count: 12350,
          block_height: 2156,
          organizations: 3,
          peers: 6,
          status: "Active",
          last_activity: new Date(Date.now() - 5 * 60 * 1000).toISOString()
        },
        {
          name: "healthcare-channel",
          transaction_count: 8920,
          block_height: 1834,
          organizations: 2,
          peers: 4,
          status: "Active",
          last_activity: new Date(Date.now() - 15 * 60 * 1000).toISOString()
        },
        {
          name: "logistics-channel",
          transaction_count: 6780,
          block_height: 1456,
          organizations: 3,
          peers: 6,
          status: "Active",
          last_activity: new Date(Date.now() - 30 * 60 * 1000).toISOString()
        },
        {
          name: "energy-channel",
          transaction_count: 4560,
          block_height: 987,
          organizations: 2,
          peers: 4,
          status: "Active",
          last_activity: new Date(Date.now() - 45 * 60 * 1000).toISOString()
        }
      ],
      summary: {
        total_channels: 8,
        active_channels: 7,
        total_transactions: 48030,
        avg_block_height: 1856
      },
      fallback: true
    })
  }
}
