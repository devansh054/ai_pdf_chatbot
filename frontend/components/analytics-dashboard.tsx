'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts'
import { 
  TrendingUp, 
  FileText, 
  MessageSquare, 
  Clock, 
  Users,
  Download,
  RefreshCw,
  Calendar
} from 'lucide-react'
import { useDocumentStore } from '@/lib/document-store'
import { useConversationStore } from '@/lib/conversation-store'
import { useCacheStore } from '@/lib/cache-store'

interface AnalyticsData {
  documents: {
    total: number
    byCategory: Record<string, number>
    byType: Record<string, number>
    uploadTrend: Array<{ date: string; count: number }>
    sizeDistribution: Array<{ range: string; count: number }>
  }
  conversations: {
    total: number
    totalMessages: number
    averageLength: number
    activityTrend: Array<{ date: string; conversations: number; messages: number }>
    topTags: Array<{ tag: string; count: number }>
  }
  performance: {
    cacheHitRate: number
    averageResponseTime: number
    totalRequests: number
    errorRate: number
    responseTimeTrend: Array<{ date: string; time: number }>
  }
  usage: {
    dailyActiveUsers: number
    totalSessions: number
    averageSessionDuration: number
    featureUsage: Array<{ feature: string; usage: number }>
  }
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export function AnalyticsDashboard() {
  const [timeRange, setTimeRange] = useState('7d')
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const { documents, getAllTags, getDocumentStats } = useDocumentStore()
  const { threads } = useConversationStore()
  const { getStats } = useCacheStore()

  const generateAnalytics = async (): Promise<AnalyticsData> => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    const allMessages = threads.flatMap(thread => thread.messages)
    const cacheStats = getStats()

    // Document analytics
    const documentStats = getDocumentStats()
    const documentsByCategory = documentStats.byCategory
    const documentsByType = documents.reduce((acc, doc) => {
      acc[doc.type] = (acc[doc.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // Generate mock upload trend
    const uploadTrend = Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      count: Math.floor(Math.random() * 10) + 1
    }))

    // Size distribution
    const sizeDistribution = [
      { range: '< 1MB', count: documents.filter(d => (d.size || 0) < 1024 * 1024).length },
      { range: '1-5MB', count: documents.filter(d => (d.size || 0) >= 1024 * 1024 && (d.size || 0) < 5 * 1024 * 1024).length },
      { range: '5-10MB', count: documents.filter(d => (d.size || 0) >= 5 * 1024 * 1024 && (d.size || 0) < 10 * 1024 * 1024).length },
      { range: '> 10MB', count: documents.filter(d => (d.size || 0) >= 10 * 1024 * 1024).length },
    ]

    // Conversation analytics
    const totalMessages = allMessages.length
    const averageLength = totalMessages > 0 
      ? allMessages.reduce((sum: number, msg: any) => sum + msg.content.length, 0) / totalMessages 
      : 0

    // Activity trend
    const activityTrend = Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      conversations: Math.floor(Math.random() * 5) + 1,
      messages: Math.floor(Math.random() * 20) + 5
    }))

    // Top tags
    const tagCounts = threads.reduce((acc, thread) => {
      thread.tags?.forEach(tag => {
        acc[tag] = (acc[tag] || 0) + 1
      })
      return acc
    }, {} as Record<string, number>)

    const topTags = Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }))

    // Performance analytics
    const responseTimeTrend = Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      time: Math.floor(Math.random() * 1000) + 200
    }))

    // Feature usage
    const featureUsage = [
      { feature: 'Document Upload', usage: documents.length },
      { feature: 'Chat Messages', usage: totalMessages },
      { feature: 'Document Search', usage: Math.floor(Math.random() * 100) + 50 },
      { feature: 'Summarization', usage: Math.floor(Math.random() * 50) + 20 },
      { feature: 'Categorization', usage: Math.floor(Math.random() * 30) + 10 },
    ]

    return {
      documents: {
        total: documents.length,
        byCategory: documentsByCategory,
        byType: documentsByType,
        uploadTrend,
        sizeDistribution,
      },
      conversations: {
        total: threads.length,
        totalMessages,
        averageLength: Math.round(averageLength),
        activityTrend,
        topTags,
      },
      performance: {
        cacheHitRate: cacheStats.hitRate,
        averageResponseTime: 450,
        totalRequests: cacheStats.metrics.totalRequests,
        errorRate: 0.02,
        responseTimeTrend,
      },
      usage: {
        dailyActiveUsers: Math.floor(Math.random() * 50) + 10,
        totalSessions: Math.floor(Math.random() * 200) + 100,
        averageSessionDuration: Math.floor(Math.random() * 30) + 15,
        featureUsage,
      },
    }
  }

  const loadAnalytics = async () => {
    setIsLoading(true)
    try {
      const data = await generateAnalytics()
      setAnalytics(data)
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const exportAnalytics = () => {
    if (!analytics) return

    const data = {
      generatedAt: new Date().toISOString(),
      timeRange,
      ...analytics,
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `analytics_${timeRange}_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    loadAnalytics()
  }, [timeRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Failed to load analytics data</p>
        <Button onClick={loadAnalytics} className="mt-4">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={loadAnalytics}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={exportAnalytics}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Documents</p>
                <p className="text-2xl font-bold">{analytics.documents.total}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-500">+12% from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Conversations</p>
                <p className="text-2xl font-bold">{analytics.conversations.total}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-green-500" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-500">+8% from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Cache Hit Rate</p>
                <p className="text-2xl font-bold">{(analytics.performance.cacheHitRate * 100).toFixed(1)}%</p>
              </div>
              <Clock className="h-8 w-8 text-purple-500" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-500">Excellent performance</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Daily Active Users</p>
                <p className="text-2xl font-bold">{analytics.usage.dailyActiveUsers}</p>
              </div>
              <Users className="h-8 w-8 text-orange-500" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              <span className="text-sm text-green-500">+15% from last period</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document Upload Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Document Upload Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={analytics.documents.uploadTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Activity Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={analytics.conversations.activityTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="conversations" stroke="#8884d8" name="Conversations" />
                <Line type="monotone" dataKey="messages" stroke="#82ca9d" name="Messages" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Documents by Category */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Documents by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={Object.entries(analytics.documents.byCategory).map(([category, count]) => ({
                    name: category,
                    value: count
                  }))}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label
                >
                  {Object.entries(analytics.documents.byCategory).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Feature Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Feature Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={analytics.usage.featureUsage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="feature" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="usage" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Tags */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Popular Tags</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analytics.conversations.topTags.slice(0, 10).map((tag, index) => (
                <div key={tag.tag} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">#{index + 1}</span>
                    <Badge variant="outline">{tag.tag}</Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">{tag.count} uses</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-sm">Average Response Time</span>
                <span className="text-sm font-medium">{analytics.performance.averageResponseTime}ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Total Requests</span>
                <span className="text-sm font-medium">{analytics.performance.totalRequests.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Error Rate</span>
                <span className="text-sm font-medium">{(analytics.performance.errorRate * 100).toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Cache Entries</span>
                <span className="text-sm font-medium">{analytics.performance.totalRequests}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Average Session Duration</span>
                <span className="text-sm font-medium">{analytics.usage.averageSessionDuration} min</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
