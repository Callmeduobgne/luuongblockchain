// Resolve API base URL from environment with safe default
let __base = (typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL)
  ? process.env.NEXT_PUBLIC_API_URL
  : 'http://localhost:5001/api/v1';

if (typeof __base === 'string') {
  __base = __base.replace(/\/$/, '')
}

export const API_BASE_URL = __base;
export const API_ENDPOINTS = {
  auth: {
    login: '/api/v1/auth/login',
    logout: '/api/v1/auth/logout',
    register: '/api/v1/auth/register',
  },
  chaincodes: {
    list: '/api/v1/chaincodes',
    deploy: (id) => `/api/v1/chaincodes/${id}/deploy`,
    invoke: (id) => `/api/v1/chaincodes/${id}/invoke`,
  },
  dashboard: {
    stats: '/api/v1/dashboard/stats',
    health: '/api/v1/dashboard/system/health',
  },
};