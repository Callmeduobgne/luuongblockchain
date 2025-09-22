'use client'

import { useState, useEffect } from 'react'
import RequirePermission from './RequirePermission'
import { usePermissions } from '../hooks/usePermissions'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'
import {
  Users,
  Activity,
  TrendingUp,
  TrendingDown,
  Download,
  RefreshCw,
  Calendar,
  Clock,
  Zap,
  Database,
  Server,
  AlertTriangle,
  CheckCircle
} from 'lucide-react'
import { apiCall } from '../utils/apiErrorHandler'
import { API_BASE_URL } from '../config/api'
import { downloadJSON } from '../utils/downloadHelper'

const COLORS = ['#F59E0B', '#3B82F6', '#10B981', '#EF4444', '#8B5CF6', '#F97316']

export default function Analytics() {
  const perms = usePermissions()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [dateRange, setDateRange] = useState('30')
  const [analyticsData, setAnalyticsData] = useState({
    userStats: null,
    activityStats: null,
    systemPerformance: null,
    summary: null
  })

  useEffect(() => {
    loadAnalyticsData()
  }, [dateRange])

  const loadAnalyticsData = async () => {
    console.log('🔄 Loading analytics data...')
    setLoading(true)
    try {
      console.log('📡 Making API calls...')
      const [userStats, activityStats, systemPerformance, summary] = await Promise.all([
        apiCall(`${API_BASE_URL}/analytics/user-stats`),
        apiCall(`${API_BASE_URL}/analytics/activity-stats?days=${dateRange}`),
        apiCall(`${API_BASE_URL}/analytics/system-performance`),
        apiCall(`${API_BASE_URL}/analytics/dashboard-summary`)
      ])

      console.log('📊 API responses:', { userStats, activityStats, systemPerformance, summary })

      const newData = {
        userStats: userStats?.data,
        activityStats: activityStats?.data,
        systemPerformance: systemPerformance?.data,
        summary: summary?.data
      }

      console.log('✅ Setting analytics data:', newData)
      setAnalyticsData(newData)
    } catch (error) {
      console.error('❌ Error loading analytics data:', error)

      // Set fallback data for development
      const fallbackData = {
        userStats: {
          overview: { total_users: 25, active_users: 20, inactive_users: 5, recent_users: 8 },
          growth: [
            { month: 'Jan', users: 10 },
            { month: 'Feb', users: 15 },
            { month: 'Mar', users: 20 },
            { month: 'Apr', users: 25 }
          ],
          role_distribution: { admin: 2, leader: 5, developer: 18 }
        },
        activityStats: {
          overview: { total_activities: 150, period_days: 30, avg_daily: 5 },
          trends: [
            { date: '07/25', activities: 12, day: 'Mon' },
            { date: '07/26', activities: 18, day: 'Tue' },
            { date: '07/27', activities: 15, day: 'Wed' },
            { date: '07/28', activities: 22, day: 'Thu' },
            { date: '07/29', activities: 19, day: 'Fri' },
            { date: '07/30', activities: 8, day: 'Sat' },
            { date: '07/31', activities: 14, day: 'Sun' }
          ],
          types: [
            { type: 'login', count: 45 },
            { type: 'view_dashboard', count: 32 },
            { type: 'create_project', count: 18 },
            { type: 'export_data', count: 12 }
          ]
        },
        systemPerformance: {
          current: { cpu: 45, memory: 62, disk: 78, uptime: '5d 12h 30m' },
          history: [
            { timestamp: '00:00', cpu: 35, memory: 55, disk: 75, response_time: 120 },
            { timestamp: '01:00', cpu: 40, memory: 58, disk: 76, response_time: 115 },
            { timestamp: '02:00', cpu: 45, memory: 62, disk: 78, response_time: 125 }
          ]
        },
        summary: {
          total_users: 25,
          active_users: 20,
          total_activities: 150,
          avg_daily_activities: 5,
          growth_rate: 12.5,
          engagement_rate: 78.3
        }
      }

      console.log('🔄 Using fallback data:', fallbackData)
      setAnalyticsData(fallbackData)
    } finally {
      console.log('🏁 Loading complete')
      setLoading(false)
    }
  }

  const exportData = async (format = 'json') => {
    try {
  const response = await apiCall(`${API_BASE_URL}/analytics/export`, {
        type: format,
        date_range: parseInt(dateRange),
        sections: ['users', 'activities', 'performance']
      }, { method: 'POST' })

      // Use safe download utility
      try {
        downloadJSON(response.data, 'analytics-export')
      } catch (downloadError) {
        console.error('Failed to download analytics data:', downloadError)
      }
    } catch (error) {
      console.error('Failed to export data:', error)
    }
  }

  if (!perms.canViewAnalytics) {
    return (
      <div className="p-6">
        <div className="card-dark p-6 text-center border border-red-500/30">
          <h2 className="text-xl font-semibold text-red-400 mb-2">Permission Required</h2>
          <p className="text-dark-600 text-sm">You don't have permission to view analytics.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 text-gold-400 animate-spin" />
          <span className="ml-3 text-dark-600">Loading analytics...</span>
        </div>
      </div>
    )
  }

  const { userStats, activityStats, systemPerformance, summary } = analyticsData

  console.log('🎨 Rendering Analytics component:', { loading, analyticsData })

  if (loading) {
    return (
      <div className="p-6 space-y-6 max-w-full overflow-x-hidden">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-gold-400 mx-auto mb-4" />
            <p className="text-dark-600">Loading analytics data...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-full overflow-x-hidden">
      {/* Controls Bar - No duplicate header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-dark-200 p-4 rounded-lg border border-dark-400"
      >
        <div className="flex items-center space-x-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-dark"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => exportData('json')}
            className="btn-secondary flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>

          <button
            onClick={loadAnalyticsData}
            className="btn-primary flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </motion.div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card-dark text-center"
          >
            <Users className="w-8 h-8 text-blue-400 mx-auto mb-3" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.total_users}
            </div>
            <div className="text-sm text-dark-600 mb-2">Total Users</div>
            <div className="flex items-center justify-center text-xs">
              <TrendingUp className="w-3 h-3 text-green-400 mr-1" />
              <span className="text-green-400">+{summary.growth_rate}%</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-dark text-center"
          >
            <Activity className="w-8 h-8 text-purple-400 mx-auto mb-3" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.total_activities}
            </div>
            <div className="text-sm text-dark-600 mb-2">Total Activities</div>
            <div className="text-xs text-dark-600">
              Avg: {summary.avg_daily_activities}/day
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card-dark text-center"
          >
            <Zap className="w-8 h-8 text-gold-400 mx-auto mb-3" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.engagement_rate}%
            </div>
            <div className="text-sm text-dark-600 mb-2">Engagement Rate</div>
            <div className="text-xs text-dark-600">
              Peak: {summary.peak_hour}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card-dark text-center"
          >
            <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-3" />
            <div className="text-2xl font-bold text-white mb-1">
              {summary.active_users}
            </div>
            <div className="text-sm text-dark-600 mb-2">Active Users</div>
            <div className="text-xs text-dark-600">
              {((summary.active_users / summary.total_users) * 100).toFixed(1)}% of total
            </div>
          </motion.div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap space-x-1 bg-dark-300 p-1 rounded-lg w-full">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'activities', label: 'Activities', icon: Activity },
          { id: 'performance', label: 'Performance', icon: Server }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-md transition-colors ${
              activeTab === id
                ? 'bg-gold-400 text-dark-900'
                : 'text-dark-600 hover:text-white hover:bg-dark-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && (
            <OverviewTab 
              userStats={userStats}
              activityStats={activityStats}
              systemPerformance={systemPerformance}
            />
          )}
          {activeTab === 'users' && <UsersTab userStats={userStats} />}
          {activeTab === 'activities' && <ActivitiesTab activityStats={activityStats} />}
          {activeTab === 'performance' && <PerformanceTab systemPerformance={systemPerformance} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// Overview Tab Component
const OverviewTab = ({ userStats, activityStats, systemPerformance }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
    {/* User Growth Chart */}
    {userStats?.growth && (
      <div className="card-dark w-full">
        <h3 className="text-lg font-semibold text-white mb-4">User Growth</h3>
        <div className="w-full overflow-hidden">
          <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={userStats.growth}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Area
              type="monotone"
              dataKey="total_users"
              stackId="1"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.6}
            />
            <Area
              type="monotone"
              dataKey="new_users"
              stackId="2"
              stroke="#10B981"
              fill="#10B981"
              fillOpacity={0.6}
            />
          </AreaChart>
        </ResponsiveContainer>
        </div>
      </div>
    )}

    {/* Activity Trends */}
    {activityStats?.trends && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">Activity Trends</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={activityStats.trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="date" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Line
              type="monotone"
              dataKey="activities"
              stroke="#F59E0B"
              strokeWidth={3}
              dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )}

    {/* System Performance */}
    {systemPerformance?.current && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">System Status</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400 mb-1">
              {systemPerformance.current.cpu.toFixed(1)}%
            </div>
            <div className="text-sm text-dark-600">CPU Usage</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-400 mb-1">
              {systemPerformance.current.memory.toFixed(1)}%
            </div>
            <div className="text-sm text-dark-600">Memory Usage</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400 mb-1">
              {systemPerformance.current.disk.toFixed(1)}%
            </div>
            <div className="text-sm text-dark-600">Disk Usage</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gold-400 mb-1">
              {systemPerformance.current.uptime}
            </div>
            <div className="text-sm text-dark-600">Uptime</div>
          </div>
        </div>
      </div>
    )}

    {/* Top Activity Types */}
    {activityStats?.types && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">Activity Types</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={activityStats.types}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ type, count }) => `${type}: ${count}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="count"
            >
              {activityStats.types.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )}
  </div>
)

// Users Tab Component
const UsersTab = ({ userStats }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {/* Role Distribution */}
    {userStats?.role_distribution && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">User Roles</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={Object.entries(userStats.role_distribution).map(([role, count]) => ({ role, count }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="role" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Bar dataKey="count" fill="#3B82F6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )}

    {/* User Statistics */}
    {userStats?.overview && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">User Statistics</h3>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-dark-600">Total Users</span>
            <span className="text-white font-semibold">{userStats.overview.total_users}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-dark-600">Active Users</span>
            <span className="text-green-400 font-semibold">{userStats.overview.active_users}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-dark-600">Inactive Users</span>
            <span className="text-red-400 font-semibold">{userStats.overview.inactive_users}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-dark-600">Recent Users (30 days)</span>
            <span className="text-blue-400 font-semibold">{userStats.overview.recent_users}</span>
          </div>
        </div>
      </div>
    )}
  </div>
)

// Activities Tab Component
const ActivitiesTab = ({ activityStats }) => (
  <div className="space-y-6">
    {/* Activity Trends */}
    {activityStats?.trends && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">Daily Activity Trends</h3>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={activityStats.trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="date" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Area
              type="monotone"
              dataKey="activities"
              stroke="#F59E0B"
              fill="#F59E0B"
              fillOpacity={0.6}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    )}

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Hourly Activity */}
      {activityStats?.hourly && (
        <div className="card-dark">
          <h3 className="text-lg font-semibold text-white mb-4">Activity by Hour</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activityStats.hourly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="hour" stroke="#6B7280" fontSize={10} />
              <YAxis stroke="#6B7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#F9FAFB'
                }}
              />
              <Bar dataKey="activities" fill="#8B5CF6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Top Users */}
      {activityStats?.top_users && (
        <div className="card-dark">
          <h3 className="text-lg font-semibold text-white mb-4">Most Active Users</h3>
          <div className="space-y-3">
            {activityStats.top_users.slice(0, 5).map((user, index) => (
              <div key={user.user_id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gold-400 rounded-full flex items-center justify-center text-dark-900 font-bold text-sm">
                    {index + 1}
                  </div>
                  <span className="text-white">{user.user_name}</span>
                </div>
                <span className="text-gold-400 font-semibold">{user.activity_count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
)

// Performance Tab Component
const PerformanceTab = ({ systemPerformance }) => (
  <div className="space-y-6">
    {/* Performance History */}
    {systemPerformance?.history && (
      <div className="card-dark">
        <h3 className="text-lg font-semibold text-white mb-4">System Performance (24h)</h3>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={systemPerformance.history}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="timestamp" stroke="#6B7280" fontSize={12} />
            <YAxis stroke="#6B7280" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#F9FAFB'
              }}
            />
            <Legend />
            <Line type="monotone" dataKey="cpu" stroke="#3B82F6" name="CPU %" />
            <Line type="monotone" dataKey="memory" stroke="#10B981" name="Memory %" />
            <Line type="monotone" dataKey="response_time" stroke="#F59E0B" name="Response Time (ms)" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )}

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* API Performance */}
      {systemPerformance?.api_performance && (
        <div className="card-dark">
          <h3 className="text-lg font-semibold text-white mb-4">API Performance</h3>
          <div className="space-y-3">
            {systemPerformance.api_performance.map((api, index) => (
              <div key={index} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-dark-600">{api.endpoint}</span>
                  <span className="text-xs text-dark-700">{api.requests} requests</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-dark-400 rounded-full h-2">
                    <div
                      className="bg-gold-400 h-2 rounded-full"
                      style={{ width: `${Math.min(100, (api.avg_response / 200) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm text-white font-mono">{api.avg_response}ms</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Alerts */}
      {systemPerformance?.alerts && (
        <div className="card-dark">
          <h3 className="text-lg font-semibold text-white mb-4">System Alerts</h3>
          <div className="space-y-3">
            {systemPerformance.alerts.map((alert, index) => (
              <div key={index} className="flex items-start space-x-3">
                {alert.type === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-white text-sm">{alert.message}</p>
                  <p className="text-dark-600 text-xs">
                    {new Date(alert.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
)
