'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { X, Plus, Tag } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface DocumentTaggingProps {
  documentId: string
  currentTags: string[]
  currentCategory?: string
  onTagsUpdate: (documentId: string, tags: string[]) => void
  onCategoryUpdate: (documentId: string, category: string) => void
}

const PREDEFINED_CATEGORIES = [
  'Research',
  'Legal',
  'Financial',
  'Technical',
  'Marketing',
  'HR',
  'Operations',
  'Personal',
  'Academic',
  'Medical',
]

const SUGGESTED_TAGS = [
  'important',
  'urgent',
  'draft',
  'final',
  'review',
  'confidential',
  'public',
  'archived',
  'template',
  'reference',
]

export function DocumentTagging({
  documentId,
  currentTags,
  currentCategory,
  onTagsUpdate,
  onCategoryUpdate,
}: DocumentTaggingProps) {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [tags, setTags] = useState<string[]>(currentTags)
  const [category, setCategory] = useState(currentCategory || '')

  const handleAddTag = () => {
    if (!newTag.trim() || tags.includes(newTag.trim())) return
    
    const updatedTags = [...tags, newTag.trim()]
    setTags(updatedTags)
    setNewTag('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    const updatedTags = tags.filter(tag => tag !== tagToRemove)
    setTags(updatedTags)
  }

  const handleAddSuggestedTag = (tag: string) => {
    if (tags.includes(tag)) return
    
    const updatedTags = [...tags, tag]
    setTags(updatedTags)
  }

  const handleSave = () => {
    onTagsUpdate(documentId, tags)
    if (category) {
      onCategoryUpdate(documentId, category)
    }
    
    setIsOpen(false)
    toast({
      title: 'Tags updated',
      description: 'Document tags and category have been updated successfully',
    })
  }

  const handleCancel = () => {
    setTags(currentTags)
    setCategory(currentCategory || '')
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Tag className="h-4 w-4 mr-2" />
          Tag Document
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Tag & Categorize Document</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Category Selection */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {PREDEFINED_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Current Tags */}
          <div className="space-y-2">
            <Label>Current Tags</Label>
            <div className="flex flex-wrap gap-2 min-h-[2rem] p-2 border rounded-md">
              {tags.length === 0 ? (
                <span className="text-muted-foreground text-sm">No tags added</span>
              ) : (
                tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))
              )}
            </div>
          </div>

          {/* Add New Tag */}
          <div className="space-y-2">
            <Label htmlFor="newTag">Add New Tag</Label>
            <div className="flex gap-2">
              <Input
                id="newTag"
                placeholder="Enter tag name"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleAddTag()
                  }
                }}
              />
              <Button onClick={handleAddTag} size="sm">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Suggested Tags */}
          <div className="space-y-2">
            <Label>Suggested Tags</Label>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_TAGS.filter(tag => !tags.includes(tag)).map((tag) => (
                <Button
                  key={tag}
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddSuggestedTag(tag)}
                  className="h-7 text-xs"
                >
                  {tag}
                </Button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
