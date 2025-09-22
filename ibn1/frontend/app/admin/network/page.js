'use client'

import dynamic from 'next/dynamic'
import ProtectedRoute from '../../../components/ProtectedRoute'

// Dynamically import NetworkMonitoring to avoid SSR issues
const NetworkMonitoring = dynamic(() => import('../../../components/NetworkMonitoring'), {
  loading: () => <div className="p-6 text-center">Loading network monitoring...</div>,
  ssr: false
})

export default function NetworkMonitoringPage() {
  return (
    <ProtectedRoute requireRole="admin">
      <div className="min-h-screen bg-dark-100">
        <NetworkMonitoring />
      </div>
    </ProtectedRoute>
  )
}
