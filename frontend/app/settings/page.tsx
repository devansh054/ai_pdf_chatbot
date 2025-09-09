'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LLMProviderSelector } from '@/components/llm-provider-selector'
import { PromptTemplateEditor } from '@/components/prompt-template-editor'
import { UserManagement } from '@/components/user-management'
import { AccessControl } from '@/components/access-control'
import { AuditDashboard } from '@/components/audit-dashboard'
import { useLLMStore } from '@/lib/llm-store'
import { useAuthStore } from '@/lib/auth-store'
import { Settings, Brain, FileText, Zap, Users, Shield, Eye } from 'lucide-react'

export default function SettingsPage() {
  const { settings, updateSettings } = useLLMStore()
  const { currentUser, isAdmin } = useAuthStore()

  const handleSettingsChange = (newSettings: any) => {
    updateSettings(newSettings)
  }

  const canAccessSecurity = currentUser && isAdmin(currentUser.id)

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      <Tabs defaultValue="llm" className="space-y-6">
        <TabsList className={`grid w-full ${canAccessSecurity ? 'grid-cols-6' : 'grid-cols-3'}`}>
          <TabsTrigger value="llm" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            LLM Providers
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Prompt Templates
          </TabsTrigger>
          <TabsTrigger value="advanced" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Performance
          </TabsTrigger>
          {canAccessSecurity && (
            <>
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Users
              </TabsTrigger>
              <TabsTrigger value="access" className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Access Control
              </TabsTrigger>
              <TabsTrigger value="audit" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Audit Logs
              </TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="llm" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Language Model Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <LLMProviderSelector
                currentSettings={settings}
                onSettingsChange={handleSettingsChange}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Custom Prompt Templates</CardTitle>
            </CardHeader>
            <CardContent>
              <PromptTemplateEditor />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance & Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <h4 className="font-medium">Cache Settings</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Cache Size</span>
                        <span>50MB</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Default TTL</span>
                        <span>30 minutes</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Hit Rate</span>
                        <span className="text-green-600">85%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h4 className="font-medium">Performance Metrics</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Avg Response Time</span>
                        <span>450ms</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Total Requests</span>
                        <span>1,234</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Error Rate</span>
                        <span className="text-green-600">0.2%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {canAccessSecurity && (
          <>
            <TabsContent value="users" className="space-y-6">
              <UserManagement />
            </TabsContent>

            <TabsContent value="access" className="space-y-6">
              <AccessControl />
            </TabsContent>

            <TabsContent value="audit" className="space-y-6">
              <AuditDashboard />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  )
}
