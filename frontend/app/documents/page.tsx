'use client'

import { useState, useEffect } from 'react'
import { DocumentDashboard } from '@/components/document-dashboard'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Plus } from 'lucide-react'
import Link from 'next/link'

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

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])

  // Mock data for demonstration
  useEffect(() => {
    const mockDocuments: DocumentItem[] = [
      {
        id: '1',
        name: 'Learning LangChain Guide.pdf',
        type: 'pdf',
        size: 2048576,
        uploadDate: new Date('2024-01-15'),
        tags: ['langchain', 'guide', 'ai'],
        status: 'ready',
      },
      {
        id: '2',
        name: 'Project Requirements.docx',
        type: 'docx',
        size: 1024000,
        uploadDate: new Date('2024-01-14'),
        tags: ['requirements', 'project'],
        status: 'ready',
      },
      {
        id: '3',
        name: 'AI Presentation.pptx',
        type: 'pptx',
        size: 5120000,
        uploadDate: new Date('2024-01-13'),
        tags: ['presentation', 'ai', 'slides'],
        status: 'processing',
      },
      {
        id: '4',
        name: 'Notes.txt',
        type: 'txt',
        size: 2048,
        uploadDate: new Date('2024-01-12'),
        tags: ['notes', 'draft'],
        status: 'ready',
      },
    ]
    setDocuments(mockDocuments)
  }, [])

  const handleDeleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id))
  }

  const handleTagDocument = (id: string, tags: string[]) => {
    setDocuments(prev => 
      prev.map(doc => 
        doc.id === id ? { ...doc, tags } : doc
      )
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Chat
            </Button>
          </Link>
          <div className="flex-1" />
          <Link href="/">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Upload Documents
            </Button>
          </Link>
        </div>

        {/* Dashboard */}
        <DocumentDashboard
          documents={documents}
          onDeleteDocument={handleDeleteDocument}
          onTagDocument={handleTagDocument}
        />
      </div>
    </div>
  )
}
