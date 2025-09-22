'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Plus, 
  Search, 
  Users, 
  Settings, 
  GitBranch,
  Calendar,
  Clock,
  Shield,
  Edit3,
  Trash2,
  MoreVertical
} from 'lucide-react'
import ProjectCreateModal from './ProjectCreateModal'
import { projectAPI } from '../services/api'
import { showSuccess, showError } from '../utils/toast'

const projectGroups = [
  {
    id: 1,
    name: 'Supply Chain Management',
    description: 'Blockchain solution for supply chain tracking and transparency',
    members: 12,
    channels: 3,
    chaincodes: 5,
    status: 'Active',
    createdAt: '2024-01-15',
    leader: 'John Doe',
    lastActivity: '2 hours ago'
  },
  {
    id: 2,
    name: 'Digital Asset Transfer',
    description: 'Platform for secure digital asset management and transfer',
    members: 8,
    channels: 2,
    chaincodes: 3,
    status: 'Active',
    createdAt: '2024-01-12',
    leader: 'Alice Smith',
    lastActivity: '1 day ago'
  },
  {
    id: 3,
    name: 'Voting System',
    description: 'Decentralized voting platform with privacy features',
    members: 6,
    channels: 1,
    chaincodes: 2,
    status: 'Development',
    createdAt: '2024-01-10',
    leader: 'Bob Johnson',
    lastActivity: '3 hours ago'
  },
  {
    id: 4,
    name: 'Healthcare Records',
    description: 'Secure patient data management system',
    members: 15,
    channels: 4,
    chaincodes: 7,
    status: 'Testing',
    createdAt: '2024-01-08',
    leader: 'Carol Williams',
    lastActivity: '30 minutes ago'
  }
]

const statusColors = {
  'Active': 'text-green-400 bg-green-400/10',
  'Development': 'text-blue-400 bg-blue-400/10', 
  'Testing': 'text-yellow-400 bg-yellow-400/10',
  'Inactive': 'text-gray-400 bg-gray-400/10'
}

export default function ProjectGroupManagement() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [projects, setProjects] = useState(projectGroups)

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = selectedStatus === 'All' || project.status === selectedStatus
    return matchesSearch && matchesStatus
  })

  const handleProjectCreated = (newProject) => {
    setProjects(prev => [newProject, ...prev])
    showSuccess(`Project "${newProject.name}" created successfully!`)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold gradient-text mb-2">Project Groups Management</h1>
          <p className="text-dark-700">Organize and manage blockchain project teams</p>
        </div>
        <motion.button
          onClick={() => setIsCreateModalOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary mt-4 sm:mt-0"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create New Project
        </motion.button>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Projects</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">{projects.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-blue-400">
              <GitBranch className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Active Projects</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {projects.filter(p => p.status === 'Active').length}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-green-400">
              <Shield className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Members</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {projects.reduce((sum, p) => sum + p.members, 0)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-gold-400">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card-dark"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-600 text-sm">Total Channels</p>
              <p className="text-2xl font-bold text-dark-900 mt-1">
                {projects.reduce((sum, p) => sum + p.channels, 0)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-dark-300 text-purple-400">
              <GitBranch className="w-6 h-6" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card-dark"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-600 w-4 h-4" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-dark pl-10 w-full sm:w-64"
              />
            </div>
            
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input-dark w-full sm:w-auto"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Development">Development</option>
              <option value="Testing">Testing</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 text-sm text-dark-700">
            <GitBranch className="w-4 h-4" />
            <span>{filteredProjects.length} projects found</span>
          </div>
        </div>
      </motion.div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredProjects.map((project, index) => (
          <motion.div
            key={project.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + index * 0.1 }}
            className="card-dark hover:scale-105 transform transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-semibold text-dark-900">{project.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[project.status]}`}>
                    {project.status}
                  </span>
                </div>
                <p className="text-dark-700 text-sm">{project.description}</p>
              </div>

              <div className="flex items-center space-x-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-red-400 hover:bg-dark-400 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2 text-dark-600 hover:text-gold-400 hover:bg-dark-400 rounded-lg transition-colors"
                >
                  <MoreVertical className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            {/* Project Stats */}
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-dark-300 rounded-lg p-3 text-center">
                <Users className="w-5 h-5 text-blue-400 mx-auto mb-1" />
                <p className="text-lg font-semibold text-dark-900">{project.members}</p>
                <p className="text-xs text-dark-600">Members</p>
              </div>
              <div className="bg-dark-300 rounded-lg p-3 text-center">
                <GitBranch className="w-5 h-5 text-green-400 mx-auto mb-1" />
                <p className="text-lg font-semibold text-dark-900">{project.channels}</p>
                <p className="text-xs text-dark-600">Channels</p>
              </div>
              <div className="bg-dark-300 rounded-lg p-3 text-center">
                <Settings className="w-5 h-5 text-purple-400 mx-auto mb-1" />
                <p className="text-lg font-semibold text-dark-900">{project.chaincodes}</p>
                <p className="text-xs text-dark-600">Chaincodes</p>
              </div>
            </div>

            {/* Project Info */}
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-dark-600">Project Leader:</span>
                <span className="text-gold-400 font-medium">{project.leader}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-dark-600">Created:</span>
                <div className="flex items-center space-x-1 text-dark-700">
                  <Calendar className="w-3 h-3" />
                  <span>{project.createdAt}</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-dark-600">Last Activity:</span>
                <div className="flex items-center space-x-1 text-dark-700">
                  <Clock className="w-3 h-3" />
                  <span>{project.lastActivity}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-2">
              <button className="btn-primary flex-1 text-sm">
                View Details
              </button>
              <button className="btn-secondary text-sm">
                Manage Team
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Project Create Modal */}
      <ProjectCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onProjectCreated={handleProjectCreated}
      />
    </div>
  )
}
