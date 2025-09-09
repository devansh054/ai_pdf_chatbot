'use client'

import { useState, useEffect } from 'react'
import { FileText, Trash2, Eye, Download, Search, Filter, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useToast } from '@/hooks/use-toast'
import { DocumentTagging } from '@/components/document-tagging'
import { useDocumentStore } from '@/lib/document-store'

interface DocumentItem {
  id: string
  name: string
  type: string
  size: number
  uploadDate: Date
  tags: string[]
  status: 'processing' | 'ready' | 'error'
  preview?: string
}

interface DocumentDashboardProps {
  documents: DocumentItem[]
  onDeleteDocument: (id: string) => void
  onTagDocument: (id: string, tags: string[]) => void
}

export function DocumentDashboard({
  documents,
  onDeleteDocument,
  onTagDocument,
}: DocumentDashboardProps) {
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [selectedDocument, setSelectedDocument] = useState<DocumentItem | null>(null)
  
  // Document store integration
  const {
    updateDocumentTags,
    updateDocumentCategory,
    getAllCategories,
    getAllTags,
    searchDocuments,
  } = useDocumentStore()
  const [newTag, setNewTag] = useState('')

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesType = filterType === 'all' || doc.type === filterType
    const matchesStatus = filterStatus === 'all' || doc.status === filterStatus
    
    return matchesSearch && matchesType && matchesStatus
  })

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return '📄'
      case 'docx':
      case 'doc':
        return '📝'
      case 'pptx':
      case 'ppt':
        return '📊'
      case 'txt':
        return '📃'
      default:
        return '📄'
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const handleAddTag = (documentId: string) => {
    if (!newTag.trim()) return
    
    const document = documents.find(doc => doc.id === documentId)
    if (document && !document.tags.includes(newTag.trim())) {
      const updatedTags = [...document.tags, newTag.trim()]
      onTagDocument(documentId, updatedTags)
      setNewTag('')
      toast({
        title: 'Tag added',
        description: `Added tag "${newTag.trim()}" to ${document.name}`,
      })
    }
  }

  const handleRemoveTag = (documentId: string, tagToRemove: string) => {
    const document = documents.find(doc => doc.id === documentId)
    if (document) {
      const updatedTags = document.tags.filter(tag => tag !== tagToRemove)
      onTagDocument(documentId, updatedTags)
      toast({
        title: 'Tag removed',
        description: `Removed tag "${tagToRemove}" from ${document.name}`,
      })
    }
  }

  const handleDeleteDocument = (documentId: string) => {
    const document = documents.find(doc => doc.id === documentId)
    if (document) {
      onDeleteDocument(documentId)
      toast({
        title: 'Document deleted',
        description: `${document.name} has been deleted`,
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Document Library</h2>
          <p className="text-muted-foreground">
            Manage your uploaded documents ({documents.length} total)
          </p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents or tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="File type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="pdf">PDF</SelectItem>
            <SelectItem value="docx">Word</SelectItem>
            <SelectItem value="pptx">PowerPoint</SelectItem>
            <SelectItem value="txt">Text</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="ready">Ready</SelectItem>
            <SelectItem value="processing">Processing</SelectItem>
            <SelectItem value="error">Error</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocuments.map((document) => (
          <Card key={document.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{getFileIcon(document.type)}</span>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-sm truncate">{document.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(document.size)} • {document.uploadDate.toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Badge 
                  variant={
                    document.status === 'ready' ? 'default' :
                    document.status === 'processing' ? 'secondary' : 'destructive'
                  }
                  className="text-xs"
                >
                  {document.status}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0">
              {/* Tags */}
              <div className="flex flex-wrap gap-1 mb-3">
                {document.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => setSelectedDocument(document)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>{selectedDocument?.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <strong>Type:</strong> {selectedDocument?.type.toUpperCase()}
                        </div>
                        <div>
                          <strong>Size:</strong> {selectedDocument ? formatFileSize(selectedDocument.size) : ''}
                        </div>
                        <div>
                          <strong>Uploaded:</strong> {selectedDocument?.uploadDate.toLocaleString()}
                        </div>
                        <div>
                          <strong>Status:</strong> {selectedDocument?.status}
                        </div>
                      </div>
                      
                      {/* Tag Management */}
                      <div>
                        <strong className="text-sm">Tags:</strong>
                        <div className="flex flex-wrap gap-2 mt-2 mb-3">
                          {selectedDocument?.tags.map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                              <button
                                onClick={() => handleRemoveTag(selectedDocument.id, tag)}
                                className="ml-1 hover:text-destructive"
                              >
                                ×
                              </button>
                            </Badge>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Input
                            placeholder="Add new tag..."
                            value={newTag}
                            onChange={(e) => setNewTag(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && selectedDocument) {
                                handleAddTag(selectedDocument.id)
                              }
                            }}
                            className="flex-1"
                          />
                          <Button 
                            size="sm" 
                            onClick={() => selectedDocument && handleAddTag(selectedDocument.id)}
                          >
                            <Tag className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeleteDocument(document.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No documents found</h3>
          <p className="text-muted-foreground">
            {searchTerm || filterType !== 'all' || filterStatus !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Upload some documents to get started'}
          </p>
        </div>
      )}
    </div>
  )
}
