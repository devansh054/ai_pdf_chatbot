'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { MessageSquare, Plus, Trash2, Edit2, Search } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface ConversationThread {
  id: string
  title: string
  messageCount: number
  lastActivity: Date
  preview: string
  tags: string[]
}

interface ConversationThreadsProps {
  threads: ConversationThread[]
  currentThreadId?: string
  onSelectThread: (threadId: string) => void
  onCreateThread: (title: string) => void
  onDeleteThread: (threadId: string) => void
  onRenameThread: (threadId: string, newTitle: string) => void
  onClose: () => void
}

export function ConversationThreads({
  threads,
  currentThreadId,
  onSelectThread,
  onCreateThread,
  onDeleteThread,
  onRenameThread,
  onClose,
}: ConversationThreadsProps) {
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState('')
  const [newThreadTitle, setNewThreadTitle] = useState('')
  const [editingThread, setEditingThread] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const filteredThreads = threads.filter(thread =>
    thread.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    thread.preview.toLowerCase().includes(searchTerm.toLowerCase()) ||
    thread.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const handleCreateThread = () => {
    if (!newThreadTitle.trim()) return
    
    onCreateThread(newThreadTitle.trim())
    setNewThreadTitle('')
    setIsCreateDialogOpen(false)
    toast({
      title: 'Thread created',
      description: `New conversation "${newThreadTitle}" has been created`,
    })
  }

  const handleRenameThread = (threadId: string) => {
    if (!editTitle.trim()) return
    
    onRenameThread(threadId, editTitle.trim())
    setEditingThread(null)
    setEditTitle('')
    toast({
      title: 'Thread renamed',
      description: 'Conversation has been renamed successfully',
    })
  }

  const handleDeleteThread = (threadId: string) => {
    const thread = threads.find(t => t.id === threadId)
    if (thread) {
      onDeleteThread(threadId)
      toast({
        title: 'Thread deleted',
        description: `"${thread.title}" has been deleted`,
        variant: 'destructive',
      })
    }
  }

  const startEditing = (thread: ConversationThread) => {
    setEditingThread(thread.id)
    setEditTitle(thread.title)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Conversations</h3>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              New Chat
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Conversation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Enter conversation title..."
                value={newThreadTitle}
                onChange={(e) => setNewThreadTitle(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleCreateThread()
                  }
                }}
              />
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateThread}>
                  Create
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search conversations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Thread List */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredThreads.map((thread) => (
          <Card
            key={thread.id}
            className={`cursor-pointer transition-all hover:shadow-md ${
              currentThreadId === thread.id ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => {
              onSelectThread(thread.id)
              onClose()
            }}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  {editingThread === thread.id ? (
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleRenameThread(thread.id)
                        }
                        if (e.key === 'Escape') {
                          setEditingThread(null)
                        }
                      }}
                      onBlur={() => handleRenameThread(thread.id)}
                      className="text-sm font-medium"
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <CardTitle className="text-sm truncate">{thread.title}</CardTitle>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {thread.messageCount} messages • {new Date(thread.lastActivity).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-1 ml-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      startEditing(thread)
                    }}
                  >
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteThread(thread.id)
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                {thread.preview}
              </p>
              {thread.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {thread.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredThreads.length === 0 && (
        <div className="text-center py-8">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No conversations found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm
              ? 'Try adjusting your search terms'
              : 'Start a new conversation to get going'}
          </p>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create First Conversation
          </Button>
        </div>
      )}
    </div>
  )
}
