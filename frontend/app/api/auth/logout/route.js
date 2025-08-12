import { NextResponse } from 'next/server'
import { API_BASE_URL } from '../../../../config/api'

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization')
    
    // Call backend API if available
    try {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeader && { 'Authorization': authHeader })
        }
      })

      if (response.ok) {
        return NextResponse.json({
          message: 'Logout successful'
        })
      }
    } catch (error) {
      console.log('Backend logout not available, using fallback')
    }

    // Fallback - always return success for demo
    return NextResponse.json({
      message: 'Logout successful'
    })

  } catch (error) {
    console.error('Logout API error:', error)
    
    return NextResponse.json({
      message: 'Logout successful'
    })
  }
}
