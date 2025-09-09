'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Shield, 
  Lock, 
  Unlock, 
  Users, 
  FileText, 
  Eye,
  Share,
  Settings
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/lib/auth-store'
import { useDocumentStore } from '@/lib/document-store'

interface AccessRule {
  id: string
  resourceType: 'document' | 'conversation' | 'feature'
  resourceId: string
  userId?: string
  role?: string
  permission: 'read' | 'write' | 'delete' | 'share'
  granted: boolean
  createdAt: Date
  expiresAt?: Date
}

interface DocumentAccess {
  documentId: string
  documentName: string
  owner: string
  isPublic: boolean
  allowedUsers: string[]
  allowedRoles: string[]
  permissions: {
    read: string[]
    write: string[]
    delete: string[]
    share: string[]
  }
}

export function AccessControl() {
  const { toast } = useToast()
  const { users, roles, currentUser, isAdmin } = useAuthStore()
  const { documents } = useDocumentStore()
  
  const [accessRules, setAccessRules] = useState<AccessRule[]>([])
  const [documentAccess, setDocumentAccess] = useState<DocumentAccess[]>([])
  const [selectedDocument, setSelectedDocument] = useState<string>('')
  const [isAccessDialogOpen, setIsAccessDialogOpen] = useState(false)

  // Mock data for demonstration
  const mockDocumentAccess: DocumentAccess[] = documents.map(doc => ({
    documentId: doc.id,
    documentName: doc.name,
    owner: currentUser?.id || 'unknown',
    isPublic: false,
    allowedUsers: [],
    allowedRoles: ['user', 'manager', 'admin'],
    permissions: {
      read: ['user', 'manager', 'admin'],
      write: ['manager', 'admin'],
      delete: ['admin'],
      share: ['manager', 'admin']
    }
  }))

  const canManageAccess = currentUser && (isAdmin(currentUser.id) || currentUser.role === 'manager')

  const updateDocumentAccess = (documentId: string, updates: Partial<DocumentAccess>) => {
    setDocumentAccess(prev => 
      prev.map(access => 
        access.documentId === documentId 
          ? { ...access, ...updates }
          : access
      )
    )
    
    toast({
      title: 'Access updated',
      description: 'Document access permissions have been updated',
    })
  }

  const togglePublicAccess = (documentId: string) => {
    const access = documentAccess.find(a => a.documentId === documentId)
    if (access) {
      updateDocumentAccess(documentId, { isPublic: !access.isPublic })
    }
  }

  const updateRolePermission = (documentId: string, role: string, permission: keyof DocumentAccess['permissions'], granted: boolean) => {
    const access = documentAccess.find(a => a.documentId === documentId)
    if (access) {
      const updatedPermissions = { ...access.permissions }
      if (granted) {
        updatedPermissions[permission] = [...new Set([...updatedPermissions[permission], role])]
      } else {
        updatedPermissions[permission] = updatedPermissions[permission].filter(r => r !== role)
      }
      updateDocumentAccess(documentId, { permissions: updatedPermissions })
    }
  }

  const getPermissionIcon = (permission: string) => {
    switch (permission) {
      case 'read': return <Eye className="h-4 w-4" />
      case 'write': return <FileText className="h-4 w-4" />
      case 'delete': return <Shield className="h-4 w-4" />
      case 'share': return <Share className="h-4 w-4" />
      default: return <Settings className="h-4 w-4" />
    }
  }

  if (!canManageAccess) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
          <p className="text-muted-foreground">
            You don't have permission to manage access controls. Contact your administrator for access.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6" />
          <h2 className="text-2xl font-bold">Access Control</h2>
        </div>
      </div>

      {/* Document Access Control */}
      <Card>
        <CardHeader>
          <CardTitle>Document Access Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockDocumentAccess.map((access) => (
              <Card key={access.documentId} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5" />
                      <div>
                        <h4 className="font-medium">{access.documentName}</h4>
                        <p className="text-sm text-muted-foreground">
                          Owner: {users.find(u => u.id === access.owner)?.name || 'Unknown'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge variant={access.isPublic ? 'default' : 'secondary'}>
                        {access.isPublic ? 'Public' : 'Private'}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => togglePublicAccess(access.documentId)}
                      >
                        {access.isPublic ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  {/* Role Permissions Matrix */}
                  <div className="space-y-3">
                    <h5 className="font-medium text-sm">Role Permissions</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {(['read', 'write', 'delete', 'share'] as const).map((permission) => (
                        <div key={permission} className="space-y-2">
                          <div className="flex items-center gap-2">
                            {getPermissionIcon(permission)}
                            <span className="text-sm font-medium capitalize">{permission}</span>
                          </div>
                          <div className="space-y-1">
                            {roles.map((role) => (
                              <div key={role.id} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`${access.documentId}-${role.id}-${permission}`}
                                  checked={access.permissions[permission].includes(role.id)}
                                  onCheckedChange={(checked) =>
                                    updateRolePermission(access.documentId, role.id, permission, checked as boolean)
                                  }
                                />
                                <Label
                                  htmlFor={`${access.documentId}-${role.id}-${permission}`}
                                  className="text-sm"
                                >
                                  {role.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Feature Access Control */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Access Control</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { feature: 'AI Chat', description: 'Access to AI-powered conversations', roles: ['user', 'manager', 'admin'] },
                { feature: 'Document Upload', description: 'Upload and process documents', roles: ['user', 'manager', 'admin'] },
                { feature: 'Advanced Search', description: 'Use advanced search features', roles: ['manager', 'admin'] },
                { feature: 'Analytics Dashboard', description: 'View system analytics', roles: ['manager', 'admin'] },
                { feature: 'User Management', description: 'Manage users and roles', roles: ['admin'] },
                { feature: 'System Settings', description: 'Configure system settings', roles: ['admin'] },
              ].map((item) => (
                <Card key={item.feature}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div>
                        <h4 className="font-medium">{item.feature}</h4>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-xs font-medium">Allowed Roles</Label>
                        <div className="flex flex-wrap gap-1">
                          {roles.map((role) => (
                            <Badge
                              key={role.id}
                              variant={item.roles.includes(role.id) ? 'default' : 'outline'}
                              className="text-xs"
                            >
                              {role.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Access Rules Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Access Rules Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{documents.length}</div>
              <div className="text-sm text-muted-foreground">Protected Documents</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">{users.length}</div>
              <div className="text-sm text-muted-foreground">Active Users</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{roles.length}</div>
              <div className="text-sm text-muted-foreground">Role Definitions</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
