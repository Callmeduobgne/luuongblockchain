import { NextResponse } from 'next/server'

export async function POST(request, { params }) {
  try {
    const { id } = params
    const authHeader = request.headers.get('authorization')
    const body = await request.json()
    
    // Call backend API
    const response = await fetch(`http://localhost:5002/api/v1/chaincodes/${id}/upgrade`, {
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
