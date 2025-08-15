'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import RequireAuth from './RequireAuth'
import Header from './Header'
import Sidebar from './Sidebar'
// SessionManager removed for simpler auth; re-add if periodic checks needed

export default function AppLayout({ children }) {
  const [activeItem, setActiveItem] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const pathname = usePathname()

  // Map paths to sidebar items
  const pathToMenuItem = {
    '/': 'Dashboard',
    '/analytics': 'Analytics',
    '/admin/users': 'User Management',
    '/admin/projects': 'Project Groups', 
    '/admin/channels': 'Blockchain Channels',
    '/admin/network': 'Network Monitoring',
    '/admin/chaincode': 'Chaincode Management',
    '/admin/deploy-chaincode': 'Deploy Chaincode',
    '/admin/permissions': 'Role Permissions',
    '/bridge': 'Chain-Bridge'
  }

  useEffect(() => {
    const menuItem = pathToMenuItem[pathname]
    if (menuItem) {
      setActiveItem(menuItem)
    }
  }, [pathname])

  return (
    <RequireAuth>
      <div className="min-h-screen bg-dark-100">
  {/* SessionManager removed */}
        
        <Sidebar
          activeItem={activeItem}
          setActiveItem={setActiveItem}
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
        />

        <div className={`transition-all duration-300 ${
          sidebarOpen ? 'ml-64' : 'ml-20'
        }`}>
          <Header />

          <main className="min-h-screen bg-dark-100 w-full max-w-full overflow-x-hidden">
            <div className="w-full max-w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </RequireAuth>
  )
}
