import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function POST(request, { params }) {
  try {
    const { id } = params
    const authHeader = request.headers.get('authorization')
    const body = await request.json()
    
  // Call backend API
  const response = await fetch(`${API_BASE_URL}/chaincodes/${id}/upgrade`, {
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
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Chaincode upgrade API error:', error)
    
    return NextResponse.json({
      message: 'Failed to upgrade chaincode',
      error: error.message
    }, { status: 500 })
  }
}
