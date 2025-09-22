"use client"

import { useAuth } from '../contexts/AuthContext'

export function usePermissions() {
  const { user } = useAuth() || {}
  const role = (user?.role || '').toLowerCase()
  const perms = user?.permissions || {}
  const isAdmin = role === 'admin' || perms.system_admin

  const has = (key) => {
    if (isAdmin) return true
    return !!perms[key]
  }
  const any = (...keys) => keys.some(k => has(k))
  const all = (...keys) => keys.every(k => has(k))

  return {
    raw: perms,
    role,
    isAdmin,
    has,
    any,
    all,
    canDeploy: any('can_deploy_chaincode', 'chaincode_management'),
    canManageProjects: any('project_management', 'can_manage_projects'),
    canViewAnalytics: any('can_view_analytics', 'analytics_access'),
    canManageChannels: any('channel_management', 'can_create_channel'),
  }
}
