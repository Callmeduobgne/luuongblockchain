import AppLayout from '../components/AppLayout'
import { LazyDashboard } from '../components/LazyRoutes'
import UnifiedErrorBoundary from '../components/UnifiedErrorBoundary'
import { NetworkStatus } from '../components/LoadingError'

export default function Home() {
  return (
    <AppLayout>
      <UnifiedErrorBoundary showDetails={process.env.NODE_ENV === 'development'}>
        <LazyDashboard />
        <NetworkStatus />
      </UnifiedErrorBoundary>
    </AppLayout>
  )
}
