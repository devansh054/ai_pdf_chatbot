'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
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
import { Label } from '@/components/ui/label'
import { Plus, Edit2, Trash2, Play, Copy } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useLLMStore, CustomPromptTemplate } from '@/lib/llm-store'

interface PromptTemplateEditorProps {
  onTemplateSelect?: (templateId: string) => void
}

export function PromptTemplateEditor({ onTemplateSelect }: PromptTemplateEditorProps) {
  const { toast } = useToast()
  const {
    templates,
    activeTemplateId,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    setActiveTemplate,
    getTemplatesByCategory,
    processPrompt,
  } = useLLMStore()

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<CustomPromptTemplate | null>(null)
  const [testingTemplate, setTestingTemplate] = useState<CustomPromptTemplate | null>(null)
  const [testVariables, setTestVariables] = useState<Record<string, string>>({})
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    template: '',
    category: 'custom' as const,
    variables: [] as string[],
  })

  const categories = ['general', 'analysis', 'creative', 'technical', 'custom']
  
  const filteredTemplates = filterCategory === 'all' 
    ? templates 
    : templates.filter(t => t.category === filterCategory)

  const extractVariables = (template: string): string[] => {
    const matches = template.match(/\{([^}]+)\}/g)
    return matches ? matches.map(match => match.slice(1, -1)) : []
  }

  const handleCreateTemplate = () => {
    if (!newTemplate.name.trim() || !newTemplate.template.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Name and template are required',
        variant: 'destructive',
      })
      return
    }

    const variables = extractVariables(newTemplate.template)
    const templateId = addTemplate({
      ...newTemplate,
      variables,
      isDefault: false,
    })

    setNewTemplate({
      name: '',
      description: '',
      template: '',
      category: 'custom',
      variables: [],
    })
    setIsCreateDialogOpen(false)

    toast({
      title: 'Template created',
      description: `"${newTemplate.name}" has been created successfully`,
    })
  }

  const handleEditTemplate = () => {
    if (!editingTemplate) return

    const variables = extractVariables(editingTemplate.template)
    updateTemplate(editingTemplate.id, {
      ...editingTemplate,
      variables,
    })

    setEditingTemplate(null)
    setIsEditDialogOpen(false)

    toast({
      title: 'Template updated',
      description: `"${editingTemplate.name}" has been updated successfully`,
    })
  }

  const handleDeleteTemplate = (template: CustomPromptTemplate) => {
    if (template.isDefault) {
      toast({
        title: 'Cannot delete',
        description: 'Default templates cannot be deleted',
        variant: 'destructive',
      })
      return
    }

    deleteTemplate(template.id)
    toast({
      title: 'Template deleted',
      description: `"${template.name}" has been deleted`,
      variant: 'destructive',
    })
  }

  const handleTestTemplate = (template: CustomPromptTemplate) => {
    setTestingTemplate(template)
    const initialVariables: Record<string, string> = {}
    template.variables.forEach(variable => {
      initialVariables[variable] = ''
    })
    setTestVariables(initialVariables)
    setIsTestDialogOpen(true)
  }

  const handleRunTest = () => {
    if (!testingTemplate) return

    const result = processPrompt(testingTemplate.id, testVariables)
    navigator.clipboard.writeText(result)
    
    toast({
      title: 'Test completed',
      description: 'Processed prompt copied to clipboard',
    })
  }

  const handleSelectTemplate = (template: CustomPromptTemplate) => {
    setActiveTemplate(template.id)
    onTemplateSelect?.(template.id)
    
    toast({
      title: 'Template selected',
      description: `"${template.name}" is now active`,
    })
  }

  const handleDuplicateTemplate = (template: CustomPromptTemplate) => {
    addTemplate({
      name: `${template.name} (Copy)`,
      description: template.description,
      template: template.template,
      variables: template.variables,
      category: template.category,
      isDefault: false,
    })

    toast({
      title: 'Template duplicated',
      description: `"${template.name}" has been duplicated`,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Prompt Templates</h3>
        <div className="flex gap-2">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Prompt Template</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      placeholder="Template name"
                      value={newTemplate.name}
                      onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={newTemplate.category}
                      onValueChange={(value: any) => setNewTemplate({ ...newTemplate, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category.charAt(0).toUpperCase() + category.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    placeholder="Brief description of the template"
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="template">Template</Label>
                  <Textarea
                    id="template"
                    placeholder="Enter your prompt template. Use {variable_name} for variables."
                    value={newTemplate.template}
                    onChange={(e) => setNewTemplate({ ...newTemplate, template: e.target.value })}
                    rows={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Variables detected: {extractVariables(newTemplate.template).join(', ') || 'None'}
                  </p>
                </div>
                
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateTemplate}>
                    Create Template
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredTemplates.map((template) => (
          <Card
            key={template.id}
            className={`transition-all hover:shadow-md ${
              activeTemplateId === template.id
                ? 'ring-2 ring-primary'
                : 'hover:border-primary/50'
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                </div>
                <Badge variant={template.isDefault ? 'secondary' : 'outline'}>
                  {template.category}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="text-xs text-muted-foreground">
                  Variables: {template.variables.length > 0 ? template.variables.join(', ') : 'None'}
                </div>
                
                <div className="flex flex-wrap gap-1">
                  <Button
                    size="sm"
                    variant={activeTemplateId === template.id ? 'default' : 'outline'}
                    onClick={() => handleSelectTemplate(template)}
                  >
                    {activeTemplateId === template.id ? 'Active' : 'Select'}
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTestTemplate(template)}
                  >
                    <Play className="h-3 w-3" />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDuplicateTemplate(template)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  
                  {!template.isDefault && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingTemplate(template)
                          setIsEditDialogOpen(true)
                        }}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteTemplate(template)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Test Template Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Test Template: {testingTemplate?.name}</DialogTitle>
          </DialogHeader>
          {testingTemplate && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Template</Label>
                <div className="p-3 bg-muted rounded-md text-sm">
                  {testingTemplate.template}
                </div>
              </div>
              
              {testingTemplate.variables.map((variable) => (
                <div key={variable} className="space-y-2">
                  <Label htmlFor={variable}>{variable}</Label>
                  <Input
                    id={variable}
                    placeholder={`Enter value for ${variable}`}
                    value={testVariables[variable] || ''}
                    onChange={(e) => setTestVariables({
                      ...testVariables,
                      [variable]: e.target.value
                    })}
                  />
                </div>
              ))}
              
              <div className="space-y-2">
                <Label>Preview</Label>
                <div className="p-3 bg-muted rounded-md text-sm min-h-[100px]">
                  {processPrompt(testingTemplate.id, testVariables)}
                </div>
              </div>
              
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsTestDialogOpen(false)}>
                  Close
                </Button>
                <Button onClick={handleRunTest}>
                  Copy to Clipboard
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
