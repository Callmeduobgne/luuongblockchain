import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../config/api'

export async function GET(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/chaincodes`, {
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
    console.error('Chaincodes API error:', error)
    
    // Return fallback data on error
    return NextResponse.json({
      chaincodes: [
        {
          id: 1,
          name: 'asset-transfer',
          version: '1.0.0',
          deployment_status: 'Deployed',
          channel_name: 'channel1',
          deployed_at: '2024-01-15 10:30:00',
          language: 'Go',
          description: 'Basic asset transfer chaincode for managing digital assets',
          transaction_id: 'tx_123456',
          block_number: 1234
        },
        {
          id: 2,
          name: 'supply-chain',
          version: '2.1.0',
          deployment_status: 'Running',
          channel_name: 'supply-channel',
          deployed_at: '2024-01-14 14:45:00',
          language: 'JavaScript',
          description: 'Supply chain management with tracking capabilities',
          transaction_id: 'tx_789012',
          block_number: 2345
        },
        {
          id: 3,
          name: 'voting-system',
          version: '1.2.0',
          deployment_status: 'Stopped',
          channel_name: 'voting-channel',
          deployed_at: '2024-01-13 09:15:00',
          language: 'Java',
          description: 'Secure voting system with privacy features',
          transaction_id: 'tx_345678',
          block_number: 3456
        }
      ],
      total: 3,
      page: 1,
      limit: 10,
      fallback: true
    })
  }
}

export async function POST(request) {
  try {
    // Get authorization header from request
    const authHeader = request.headers.get('authorization')
    const body = await request.json()
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/chaincodes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader && { 'Authorization': authHeader })
      },
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      const errorData = await response.json()
      return NextResponse.json(errorData, { status: response.status })
    }

    const data = await response.json()
    
    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Chaincode creation API error:', error)
    
    return NextResponse.json({
      message: 'Failed to create chaincode',
      error: error.message
    }, { status: 500 })
  }
}
