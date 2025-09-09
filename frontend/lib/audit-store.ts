import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AuditEvent {
  id: string
  timestamp: Date
  userId: string
  userEmail: string
  action: string
  resource: string
  resourceId?: string
  details: Record<string, any>
  ipAddress?: string
  userAgent?: string
  success: boolean
  errorMessage?: string
}

export type AuditAction = 
  | 'user.login' | 'user.logout' | 'user.created' | 'user.updated' | 'user.deleted'
  | 'document.uploaded' | 'document.viewed' | 'document.downloaded' | 'document.deleted' | 'document.shared'
  | 'conversation.created' | 'conversation.deleted' | 'conversation.exported'
  | 'settings.updated' | 'role.changed' | 'permission.granted' | 'permission.revoked'
  | 'system.backup' | 'system.restore' | 'system.maintenance'

interface AuditStore {
  events: AuditEvent[]
  
  // Logging
  logEvent: (event: Omit<AuditEvent, 'id' | 'timestamp'>) => void
  
  // Querying
  getEventsByUser: (userId: string) => AuditEvent[]
  getEventsByAction: (action: string) => AuditEvent[]
  getEventsByResource: (resource: string) => AuditEvent[]
  getEventsInTimeRange: (startDate: Date, endDate: Date) => AuditEvent[]
  
  // Security monitoring
  getFailedLoginAttempts: (timeWindow?: number) => AuditEvent[]
  getSuspiciousActivity: () => AuditEvent[]
  getRecentActivity: (limit?: number) => AuditEvent[]
  
  // Cleanup
  clearOldEvents: (olderThanDays: number) => void
  exportEvents: (startDate?: Date, endDate?: Date) => string
}

export const useAuditStore = create<AuditStore>()(
  persist(
    (set, get) => ({
      events: [],

      logEvent: (eventData) => {
        const event: AuditEvent = {
          ...eventData,
          id: crypto.randomUUID(),
          timestamp: new Date(),
        }
        
        set((state) => ({
          events: [event, ...state.events].slice(0, 10000) // Keep last 10k events
        }))
      },

      getEventsByUser: (userId) => {
        const { events } = get()
        return events.filter(event => event.userId === userId)
      },

      getEventsByAction: (action) => {
        const { events } = get()
        return events.filter(event => event.action === action)
      },

      getEventsByResource: (resource) => {
        const { events } = get()
        return events.filter(event => event.resource === resource)
      },

      getEventsInTimeRange: (startDate, endDate) => {
        const { events } = get()
        return events.filter(event => {
          const eventDate = new Date(event.timestamp)
          return eventDate >= startDate && eventDate <= endDate
        })
      },

      getFailedLoginAttempts: (timeWindow = 24) => {
        const { events } = get()
        const cutoffTime = new Date(Date.now() - timeWindow * 60 * 60 * 1000)
        
        return events.filter(event => 
          event.action === 'user.login' && 
          !event.success &&
          new Date(event.timestamp) >= cutoffTime
        )
      },

      getSuspiciousActivity: () => {
        const { events } = get()
        const suspiciousEvents: AuditEvent[] = []
        
        // Multiple failed login attempts
        const failedLogins = get().getFailedLoginAttempts(1) // Last hour
        const loginsByUser = failedLogins.reduce((acc, event) => {
          acc[event.userId] = (acc[event.userId] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        
        Object.entries(loginsByUser).forEach(([userId, count]) => {
          if (count >= 5) {
            suspiciousEvents.push(...failedLogins.filter(e => e.userId === userId))
          }
        })
        
        // Unusual access patterns (accessing many documents quickly)
        const recentDocumentAccess = events.filter(event => 
          event.action === 'document.viewed' &&
          new Date(event.timestamp) >= new Date(Date.now() - 60 * 60 * 1000) // Last hour
        )
        
        const accessByUser = recentDocumentAccess.reduce((acc, event) => {
          acc[event.userId] = (acc[event.userId] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        
        Object.entries(accessByUser).forEach(([userId, count]) => {
          if (count >= 20) { // More than 20 documents in an hour
            suspiciousEvents.push(...recentDocumentAccess.filter(e => e.userId === userId))
          }
        })
        
        return suspiciousEvents
      },

      getRecentActivity: (limit = 50) => {
        const { events } = get()
        return events.slice(0, limit)
      },

      clearOldEvents: (olderThanDays) => {
        const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000)
        
        set((state) => ({
          events: state.events.filter(event => new Date(event.timestamp) >= cutoffDate)
        }))
      },

      exportEvents: (startDate, endDate) => {
        const { events } = get()
        let filteredEvents = events
        
        if (startDate && endDate) {
          filteredEvents = get().getEventsInTimeRange(startDate, endDate)
        }
        
        const csvHeader = [
          'Timestamp',
          'User ID',
          'User Email', 
          'Action',
          'Resource',
          'Resource ID',
          'Success',
          'IP Address',
          'Details'
        ].join(',')
        
        const csvRows = filteredEvents.map(event => [
          event.timestamp.toISOString(),
          event.userId,
          event.userEmail,
          event.action,
          event.resource,
          event.resourceId || '',
          event.success.toString(),
          event.ipAddress || '',
          JSON.stringify(event.details).replace(/"/g, '""')
        ].map(field => `"${field}"`).join(','))
        
        return [csvHeader, ...csvRows].join('\n')
      },
    }),
    {
      name: 'audit-store',
      partialize: (state) => ({
        events: state.events.slice(0, 1000), // Only persist last 1000 events
      }),
    }
  )
)

// Audit logging helper functions
export const auditLog = {
  userLogin: (userId: string, userEmail: string, success: boolean, ipAddress?: string, errorMessage?: string) => {
    useAuditStore.getState().logEvent({
      userId,
      userEmail,
      action: 'user.login',
      resource: 'authentication',
      success,
      ipAddress,
      errorMessage,
      details: { loginTime: new Date().toISOString() }
    })
  },

  userLogout: (userId: string, userEmail: string) => {
    useAuditStore.getState().logEvent({
      userId,
      userEmail,
      action: 'user.logout',
      resource: 'authentication',
      success: true,
      details: { logoutTime: new Date().toISOString() }
    })
  },

  documentAccess: (userId: string, userEmail: string, documentId: string, action: 'viewed' | 'downloaded' | 'uploaded' | 'deleted' | 'shared') => {
    useAuditStore.getState().logEvent({
      userId,
      userEmail,
      action: `document.${action}`,
      resource: 'document',
      resourceId: documentId,
      success: true,
      details: { documentId, accessTime: new Date().toISOString() }
    })
  },

  conversationAction: (userId: string, userEmail: string, conversationId: string, action: 'created' | 'deleted' | 'exported') => {
    useAuditStore.getState().logEvent({
      userId,
      userEmail,
      action: `conversation.${action}`,
      resource: 'conversation',
      resourceId: conversationId,
      success: true,
      details: { conversationId, actionTime: new Date().toISOString() }
    })
  },

  roleChange: (adminUserId: string, adminEmail: string, targetUserId: string, oldRole: string, newRole: string) => {
    useAuditStore.getState().logEvent({
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'role.changed',
      resource: 'user',
      resourceId: targetUserId,
      success: true,
      details: { targetUserId, oldRole, newRole, changeTime: new Date().toISOString() }
    })
  },

  settingsUpdate: (userId: string, userEmail: string, settingType: string, changes: Record<string, any>) => {
    useAuditStore.getState().logEvent({
      userId,
      userEmail,
      action: 'settings.updated',
      resource: 'system',
      success: true,
      details: { settingType, changes, updateTime: new Date().toISOString() }
    })
  }
}
