import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type UserRole = 'admin' | 'manager' | 'user' | 'viewer'

export interface Permission {
  id: string
  name: string
  description: string
  resource: string
  action: string
}

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  permissions: string[]
  department?: string
  createdAt: Date
  lastLogin?: Date
  isActive: boolean
}

export interface RoleDefinition {
  id: UserRole
  name: string
  description: string
  permissions: string[]
  level: number // Higher number = more privileges
}

interface AuthStore {
  // Current user
  currentUser: User | null
  
  // Users management
  users: User[]
  roles: RoleDefinition[]
  permissions: Permission[]
  
  // Authentication
  setCurrentUser: (user: User | null) => void
  
  // User management
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => string
  updateUser: (userId: string, updates: Partial<User>) => void
  deleteUser: (userId: string) => void
  getUser: (userId: string) => User | undefined
  
  // Role management
  updateUserRole: (userId: string, role: UserRole) => void
  getUsersByRole: (role: UserRole) => User[]
  
  // Permission checks
  hasPermission: (userId: string, permission: string) => boolean
  canAccessDocument: (userId: string, documentId: string) => boolean
  canPerformAction: (userId: string, action: string, resource: string) => boolean
  
  // Utility
  isAdmin: (userId?: string) => boolean
  getCurrentUserPermissions: () => string[]
}

// Default permissions
const DEFAULT_PERMISSIONS: Permission[] = [
  // Document permissions
  { id: 'doc:read', name: 'Read Documents', description: 'View and read documents', resource: 'document', action: 'read' },
  { id: 'doc:write', name: 'Upload Documents', description: 'Upload and modify documents', resource: 'document', action: 'write' },
  { id: 'doc:delete', name: 'Delete Documents', description: 'Delete documents', resource: 'document', action: 'delete' },
  { id: 'doc:share', name: 'Share Documents', description: 'Share documents with others', resource: 'document', action: 'share' },
  
  // Chat permissions
  { id: 'chat:create', name: 'Create Conversations', description: 'Start new conversations', resource: 'chat', action: 'create' },
  { id: 'chat:read', name: 'Read Conversations', description: 'View conversation history', resource: 'chat', action: 'read' },
  { id: 'chat:delete', name: 'Delete Conversations', description: 'Delete conversation threads', resource: 'chat', action: 'delete' },
  
  // AI permissions
  { id: 'ai:use', name: 'Use AI Features', description: 'Access AI-powered features', resource: 'ai', action: 'use' },
  { id: 'ai:configure', name: 'Configure AI', description: 'Modify AI settings and prompts', resource: 'ai', action: 'configure' },
  
  // Admin permissions
  { id: 'admin:users', name: 'Manage Users', description: 'Create, modify, and delete users', resource: 'admin', action: 'users' },
  { id: 'admin:roles', name: 'Manage Roles', description: 'Modify roles and permissions', resource: 'admin', action: 'roles' },
  { id: 'admin:system', name: 'System Administration', description: 'Access system settings', resource: 'admin', action: 'system' },
  { id: 'admin:audit', name: 'View Audit Logs', description: 'Access audit and security logs', resource: 'admin', action: 'audit' },
  
  // Analytics permissions
  { id: 'analytics:view', name: 'View Analytics', description: 'Access analytics dashboard', resource: 'analytics', action: 'view' },
  { id: 'analytics:export', name: 'Export Analytics', description: 'Export analytics data', resource: 'analytics', action: 'export' },
]

// Default role definitions
const DEFAULT_ROLES: RoleDefinition[] = [
  {
    id: 'viewer',
    name: 'Viewer',
    description: 'Can only view documents and conversations',
    level: 1,
    permissions: ['doc:read', 'chat:read']
  },
  {
    id: 'user',
    name: 'User',
    description: 'Standard user with basic document and chat access',
    level: 2,
    permissions: [
      'doc:read', 'doc:write', 'doc:share',
      'chat:create', 'chat:read', 'chat:delete',
      'ai:use'
    ]
  },
  {
    id: 'manager',
    name: 'Manager',
    description: 'Manager with advanced features and analytics access',
    level: 3,
    permissions: [
      'doc:read', 'doc:write', 'doc:delete', 'doc:share',
      'chat:create', 'chat:read', 'chat:delete',
      'ai:use', 'ai:configure',
      'analytics:view', 'analytics:export'
    ]
  },
  {
    id: 'admin',
    name: 'Administrator',
    description: 'Full system access with user and role management',
    level: 4,
    permissions: [
      'doc:read', 'doc:write', 'doc:delete', 'doc:share',
      'chat:create', 'chat:read', 'chat:delete',
      'ai:use', 'ai:configure',
      'admin:users', 'admin:roles', 'admin:system', 'admin:audit',
      'analytics:view', 'analytics:export'
    ]
  }
]

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: [],
      roles: DEFAULT_ROLES,
      permissions: DEFAULT_PERMISSIONS,

      setCurrentUser: (user) => {
        set({ currentUser: user })
      },

      addUser: (userData) => {
        const newUser: User = {
          ...userData,
          id: crypto.randomUUID(),
          createdAt: new Date(),
          isActive: true,
        }
        
        set((state) => ({
          users: [...state.users, newUser]
        }))
        
        return newUser.id
      },

      updateUser: (userId, updates) => {
        set((state) => ({
          users: state.users.map(user =>
            user.id === userId ? { ...user, ...updates } : user
          )
        }))
      },

      deleteUser: (userId) => {
        set((state) => ({
          users: state.users.filter(user => user.id !== userId)
        }))
      },

      getUser: (userId) => {
        const { users } = get()
        return users.find(user => user.id === userId)
      },

      updateUserRole: (userId, role) => {
        const { roles } = get()
        const roleDefinition = roles.find(r => r.id === role)
        
        if (roleDefinition) {
          set((state) => ({
            users: state.users.map(user =>
              user.id === userId 
                ? { ...user, role, permissions: roleDefinition.permissions }
                : user
            )
          }))
        }
      },

      getUsersByRole: (role) => {
        const { users } = get()
        return users.filter(user => user.role === role)
      },

      hasPermission: (userId, permission) => {
        const { users } = get()
        const user = users.find(u => u.id === userId)
        return user ? user.permissions.includes(permission) : false
      },

      canAccessDocument: (userId, documentId) => {
        // Basic implementation - can be extended with document-specific permissions
        return get().hasPermission(userId, 'doc:read')
      },

      canPerformAction: (userId, action, resource) => {
        const permissionId = `${resource}:${action}`
        return get().hasPermission(userId, permissionId)
      },

      isAdmin: (userId) => {
        const { currentUser, users } = get()
        const targetUser = userId ? users.find(u => u.id === userId) : currentUser
        return targetUser?.role === 'admin'
      },

      getCurrentUserPermissions: () => {
        const { currentUser } = get()
        return currentUser?.permissions || []
      },
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({
        currentUser: state.currentUser,
        users: state.users,
      }),
    }
  )
)
