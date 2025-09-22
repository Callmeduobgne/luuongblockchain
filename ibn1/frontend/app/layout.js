'use client'

import './globals.css'
import { Inter } from 'next/font/google'
import { AuthProvider } from '../contexts/AuthContext'
import { WebSocketProvider } from '../contexts/WebSocketContext'
import UnifiedToastProvider from '../components/UnifiedToastProvider'
import UnifiedErrorBoundary from '../components/UnifiedErrorBoundary'

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <UnifiedErrorBoundary>
          <AuthProvider>
            <WebSocketProvider>
              <UnifiedToastProvider>
                <div className="min-h-screen bg-dark-100">
                  {children}
                </div>
              </UnifiedToastProvider>
            </WebSocketProvider>
          </AuthProvider>
        </UnifiedErrorBoundary>
      </body>
    </html>
  )
}
