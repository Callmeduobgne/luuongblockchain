import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend Fabric API
  const response = await fetch(`${API_BASE_URL}/fabric/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader && { 'Authorization': authHeader })
      }
    })

    if (!response.ok) {
      console.warn('Backend fabric status API not available, using fallback')
      // Return fallback status when backend is not available
      return NextResponse.json({
        fabric_active: false,
        cli_ready: false,
        channels_count: 0,
        network_name: "ibn-network",
        status: "inactive",
        message: "Fabric network is not running or not accessible"
      })
    }

    const data = await response.json()
    
    // Transform backend response to match frontend expectations
    const networkStatus = {
      fabric_active: data.status === 'active' && data.peers && data.peers.length > 0,
      cli_ready: data.fabric_sdk && data.fabric_sdk.status === 'connected',
      channels_count: data.channels ? data.channels.length : 1, // Default to 1 if not specified
      network_name: data.network_name || "ibn-network",
      status: data.status || "inactive",
      peers: data.peers || [],
      orderer: data.orderer || {},
      ca: data.ca || [],
      block_height: data.block_height || 0,
      fabric_sdk: data.fabric_sdk || { status: "disconnected" }
    }
    
    return NextResponse.json(networkStatus)
    
  } catch (error) {
    console.error('Network status API error:', error)
    
    // Return fallback status on error
    return NextResponse.json({
      fabric_active: false,
      cli_ready: false,
      channels_count: 0,
      network_name: "ibn-network",
      status: "error",
      message: "Failed to check network status",
      error: error.message
    })
  }
}

// POST endpoint to refresh network status
export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization')
    
    // Call backend to refresh network status
  const response = await fetch(`${API_BASE_URL}/fabric/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader && { 'Authorization': authHeader })
      }
    })

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        message: 'Failed to refresh network status'
      }, { status: response.status })
    }

    const data = await response.json()
    
    return NextResponse.json({
      success: true,
      message: 'Network status refreshed successfully',
      status: data
    })
    
  } catch (error) {
    console.error('Network status refresh error:', error)
    
    return NextResponse.json({
      success: false,
      message: 'Failed to refresh network status',
      error: error.message
    }, { status: 500 })
  }
}
