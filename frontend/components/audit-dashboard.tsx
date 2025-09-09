'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
import { Input } from '@/components/ui/input'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { 
  Shield, 
  AlertTriangle, 
  Download, 
  Search, 
  Filter,
  Calendar as CalendarIcon,
  Eye,
  FileText,
  Users,
  Settings,
  RefreshCw
} from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { useAuditStore, AuditEvent } from '@/lib/audit-store'
import { useAuthStore } from '@/lib/auth-store'

export function AuditDashboard() {
  const { toast } = useToast()
  const {
    events,
    getEventsByUser,
    getEventsByAction,
    getEventsInTimeRange,
    getFailedLoginAttempts,
    getSuspiciousActivity,
    getRecentActivity,
    exportEvents
  } = useAuditStore()
  
  const { users, currentUser, isAdmin } = useAuthStore()
  
  const [filteredEvents, setFilteredEvents] = useState<AuditEvent[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [userFilter, setUserFilter] = useState('all')
  const [dateRange, setDateRange] = useState<{from: Date | null, to: Date | null}>({
    from: null,
    to: null
  })
  const [showSuspicious, setShowSuspicious] = useState(false)

  const canViewAudit = currentUser && isAdmin(currentUser.id)

  useEffect(() => {
    if (!canViewAudit) return

    let filtered = events

    // Apply filters
    if (searchQuery) {
      filtered = filtered.filter(event => 
        event.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.resource.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    if (actionFilter !== 'all') {
      filtered = filtered.filter(event => event.action.startsWith(actionFilter))
    }

    if (userFilter !== 'all') {
      filtered = filtered.filter(event => event.userId === userFilter)
    }

    if (dateRange.from && dateRange.to) {
      filtered = getEventsInTimeRange(dateRange.from, dateRange.to)
    }

    if (showSuspicious) {
      const suspicious = getSuspiciousActivity()
      filtered = filtered.filter(event => 
        suspicious.some(s => s.id === event.id)
      )
    }

    setFilteredEvents(filtered.slice(0, 1000)) // Limit to 1000 events for performance
  }, [events, searchQuery, actionFilter, userFilter, dateRange, showSuspicious, canViewAudit])

  const handleExport = () => {
    const csv = exportEvents(dateRange.from || undefined, dateRange.to || undefined)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit_log_${format(new Date(), 'yyyy-MM-dd')}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    toast({
      title: 'Export completed',
      description: 'Audit log has been exported to CSV',
    })
  }

  const getActionIcon = (action: string) => {
    if (action.startsWith('user.')) return <Users className="h-4 w-4" />
    if (action.startsWith('document.')) return <FileText className="h-4 w-4" />
    if (action.startsWith('conversation.')) return <Eye className="h-4 w-4" />
    if (action.startsWith('settings.')) return <Settings className="h-4 w-4" />
    return <Shield className="h-4 w-4" />
  }

  const getActionBadgeVariant = (action: string, success: boolean) => {
    if (!success) return 'destructive'
    if (action.includes('delete')) return 'destructive'
    if (action.includes('login') || action.includes('created')) return 'default'
    return 'secondary'
  }

  const suspiciousEvents = getSuspiciousActivity()
  const failedLogins = getFailedLoginAttempts()
  const recentActivity = getRecentActivity(10)

  if (!canViewAudit) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
          <p className="text-muted-foreground">
            You don't have permission to view audit logs. Contact your administrator for access.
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
          <h2 className="text-2xl font-bold">Audit Dashboard</h2>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Events</p>
                <p className="text-2xl font-bold">{events.length}</p>
              </div>
              <Shield className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Failed Logins (24h)</p>
                <p className="text-2xl font-bold text-red-600">{failedLogins.length}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Suspicious Activity</p>
                <p className="text-2xl font-bold text-orange-600">{suspiciousEvents.length}</p>
              </div>
              <Eye className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold">{users.filter(u => u.isActive).length}</p>
              </div>
              <Users className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-64 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="user">User Actions</SelectItem>
                <SelectItem value="document">Document Actions</SelectItem>
                <SelectItem value="conversation">Conversation Actions</SelectItem>
                <SelectItem value="settings">Settings Actions</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal",
                      !dateRange.from && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange.from ? (
                      dateRange.to ? (
                        `${format(dateRange.from, "LLL dd")} - ${format(dateRange.to, "LLL dd")}`
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      "Pick a date range"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange.from || undefined}
                    selected={{ from: dateRange.from || undefined, to: dateRange.to || undefined }}
                    onSelect={(range) => setDateRange({ from: range?.from || null, to: range?.to || null })}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <Button
              variant={showSuspicious ? 'default' : 'outline'}
              onClick={() => setShowSuspicious(!showSuspicious)}
            >
              <AlertTriangle className="h-4 w-4 mr-2" />
              Suspicious Only
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity Summary */}
      {!showSuspicious && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentActivity.slice(0, 5).map((event) => (
                <div key={event.id} className="flex items-center justify-between p-2 border rounded">
                  <div className="flex items-center gap-3">
                    {getActionIcon(event.action)}
                    <div>
                      <span className="font-medium">{event.userEmail}</span>
                      <span className="text-muted-foreground ml-2">{event.action}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getActionBadgeVariant(event.action, event.success)}>
                      {event.success ? 'Success' : 'Failed'}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(event.timestamp), 'MMM dd, HH:mm')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Events Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Audit Events ({filteredEvents.length})
            {showSuspicious && <Badge variant="destructive" className="ml-2">Suspicious Activity</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.slice(0, 100).map((event) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <span className="text-sm">
                      {format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm:ss')}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium text-sm">{event.userEmail}</div>
                      <div className="text-xs text-muted-foreground">{event.userId}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getActionIcon(event.action)}
                      <span className="text-sm">{event.action}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="text-sm">{event.resource}</div>
                      {event.resourceId && (
                        <div className="text-xs text-muted-foreground">{event.resourceId}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={event.success ? 'default' : 'destructive'}>
                      {event.success ? 'Success' : 'Failed'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{event.ipAddress || '-'}</span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs">
                      {event.errorMessage && (
                        <div className="text-xs text-red-600 mb-1">{event.errorMessage}</div>
                      )}
                      <div className="text-xs text-muted-foreground truncate">
                        {JSON.stringify(event.details)}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {filteredEvents.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No audit events found matching your criteria</p>
            </div>
          )}
          
          {filteredEvents.length > 100 && (
            <div className="text-center py-4 text-muted-foreground">
              <p>Showing first 100 of {filteredEvents.length} events. Use filters to narrow results.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
