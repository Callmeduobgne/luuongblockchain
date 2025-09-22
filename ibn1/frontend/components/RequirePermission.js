"use client"

import React from 'react'
import { usePermissions } from '../hooks/usePermissions'

export default function RequirePermission({ anyOf, allOf, children, fallback = null, hide = false }) {
  const perms = usePermissions()
  let allowed = true
  if (anyOf && anyOf.length) allowed = perms.any(...anyOf)
  if (allowed && allOf && allOf.length) allowed = perms.all(...allOf)
  if (!allowed) {
    if (hide) return null
    return fallback || <div className="text-xs text-red-400 opacity-70">Permission denied</div>
  }
  return <>{children}</>
}
