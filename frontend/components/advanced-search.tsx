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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Search, Filter, Calendar as CalendarIcon, X, Download } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { useDocumentStore } from '@/lib/document-store'
import { useConversationStore } from '@/lib/conversation-store'

interface SearchFilters {
  query: string
  categories: string[]
  tags: string[]
  dateRange: {
    from: Date | null
    to: Date | null
  }
  fileTypes: string[]
  sizeRange: [number, number]
  relevanceThreshold: number
  sortBy: 'relevance' | 'date' | 'name' | 'size'
  sortOrder: 'asc' | 'desc'
}

interface SearchResult {
  id: string
  type: 'document' | 'conversation' | 'message'
  title: string
  content: string
  relevanceScore: number
  metadata: {
    category?: string
    tags?: string[]
    date: Date
    size?: number
    fileType?: string
  }
  highlights: string[]
}

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  categories: [],
  tags: [],
  dateRange: { from: null, to: null },
  fileTypes: [],
  sizeRange: [0, 100],
  relevanceThreshold: 0.5,
  sortBy: 'relevance',
  sortOrder: 'desc',
}

const FILE_TYPES = ['pdf', 'docx', 'txt', 'pptx', 'xlsx']
const CATEGORIES = ['Research', 'Legal', 'Financial', 'Technical', 'Marketing', 'Personal']

export function AdvancedSearch() {
  const [isOpen, setIsOpen] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS)
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  const { documents, getAllTags } = useDocumentStore()
  const { threads } = useConversationStore()

  const availableTags = getAllTags()

  const updateFilter = <K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const toggleArrayFilter = (key: 'categories' | 'tags' | 'fileTypes', value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter(item => item !== value)
        : [...prev[key], value]
    }))
  }

  const performSearch = async () => {
    if (!filters.query.trim()) return

    setIsSearching(true)
    
    try {
      // Simulate search delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const searchResults = await searchContent(filters)
      setResults(searchResults)
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setIsSearching(false)
    }
  }

  const searchContent = async (searchFilters: SearchFilters): Promise<SearchResult[]> => {
    const results: SearchResult[] = []
    const query = searchFilters.query.toLowerCase()

    // Search documents
    documents.forEach(doc => {
      const titleMatch = doc.name.toLowerCase().includes(query)
      const descriptionMatch = doc.description?.toLowerCase().includes(query)
      
      if (titleMatch || descriptionMatch) {
        // Apply filters
        if (searchFilters.categories.length > 0 && !searchFilters.categories.includes(doc.category || '')) return
        if (searchFilters.tags.length > 0 && !searchFilters.tags.some(tag => doc.tags?.includes(tag))) return
        if (searchFilters.fileTypes.length > 0 && !searchFilters.fileTypes.includes(doc.type)) return

        const relevanceScore = calculateRelevance(query, doc.name, doc.description || '')
        if (relevanceScore < searchFilters.relevanceThreshold) return

        results.push({
          id: doc.id,
          type: 'document',
          title: doc.name,
          content: doc.description?.substring(0, 200) + '...' || 'No description available',
          relevanceScore,
          metadata: {
            category: doc.category,
            tags: doc.tags,
            date: new Date(doc.uploadDate),
            size: doc.size,
            fileType: doc.type,
          },
          highlights: extractHighlights(query, doc.description || ''),
        })
      }
    })

    // Search conversations
    threads.forEach(thread => {
      const titleMatch = thread.title.toLowerCase().includes(query)
      
      thread.messages.forEach((message: any) => {
        const contentMatch = message.content.toLowerCase().includes(query)
        
        if (titleMatch || contentMatch) {
          const relevanceScore = calculateRelevance(query, thread.title, message.content)
          if (relevanceScore < searchFilters.relevanceThreshold) return

          results.push({
            id: `${thread.id}-${message.id}`,
            type: 'message',
            title: `${thread.title} - ${message.role}`,
            content: message.content.substring(0, 200) + '...',
            relevanceScore,
            metadata: {
              tags: thread.tags,
              date: new Date(message.timestamp),
            },
            highlights: extractHighlights(query, message.content),
          })
        }
      })
    })

    // Sort results
    return results.sort((a, b) => {
      switch (searchFilters.sortBy) {
        case 'relevance':
          return searchFilters.sortOrder === 'desc' 
            ? b.relevanceScore - a.relevanceScore
            : a.relevanceScore - b.relevanceScore
        case 'date':
          return searchFilters.sortOrder === 'desc'
            ? b.metadata.date.getTime() - a.metadata.date.getTime()
            : a.metadata.date.getTime() - b.metadata.date.getTime()
        case 'name':
          return searchFilters.sortOrder === 'desc'
            ? b.title.localeCompare(a.title)
            : a.title.localeCompare(b.title)
        case 'size':
          const aSize = a.metadata.size || 0
          const bSize = b.metadata.size || 0
          return searchFilters.sortOrder === 'desc' ? bSize - aSize : aSize - bSize
        default:
          return 0
      }
    })
  }

  const calculateRelevance = (query: string, title: string, content: string): number => {
    const titleWeight = 0.4
    const contentWeight = 0.6
    
    const titleScore = title.toLowerCase().includes(query) ? 1 : 0
    const contentScore = content.toLowerCase().includes(query) ? 1 : 0
    
    return titleScore * titleWeight + contentScore * contentWeight
  }

  const extractHighlights = (query: string, content: string): string[] => {
    const highlights: string[] = []
    const words = query.split(' ')
    
    words.forEach(word => {
      const regex = new RegExp(`(.{0,50}${word}.{0,50})`, 'gi')
      const matches = content.match(regex)
      if (matches) {
        highlights.push(...matches.slice(0, 3))
      }
    })
    
    return highlights
  }

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS)
    setResults([])
  }

  const exportResults = () => {
    const csv = [
      ['Type', 'Title', 'Relevance', 'Date', 'Category', 'Tags'].join(','),
      ...results.map(result => [
        result.type,
        `"${result.title}"`,
        result.relevanceScore.toFixed(2),
        result.metadata.date.toISOString(),
        result.metadata.category || '',
        (result.metadata.tags || []).join(';')
      ].join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `search_results_${format(new Date(), 'yyyy-MM-dd')}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (filters.query.trim()) {
      const debounceTimer = setTimeout(performSearch, 500)
      return () => clearTimeout(debounceTimer)
    } else {
      setResults([])
    }
  }, [filters])

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Search className="h-4 w-4 mr-2" />
          Advanced Search
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Advanced Search</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Search Input */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents, conversations, and messages..."
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Button variant="outline" onClick={clearFilters}>
              <X className="h-4 w-4 mr-2" />
              Clear
            </Button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Search Filters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Categories */}
                  <div className="space-y-2">
                    <Label>Categories</Label>
                    <div className="flex flex-wrap gap-1">
                      {CATEGORIES.map(category => (
                        <Badge
                          key={category}
                          variant={filters.categories.includes(category) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleArrayFilter('categories', category)}
                        >
                          {category}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="space-y-2">
                    <Label>Tags</Label>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {availableTags.map(tag => (
                        <Badge
                          key={tag}
                          variant={filters.tags.includes(tag) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleArrayFilter('tags', tag)}
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* File Types */}
                  <div className="space-y-2">
                    <Label>File Types</Label>
                    <div className="flex flex-wrap gap-1">
                      {FILE_TYPES.map(type => (
                        <Badge
                          key={type}
                          variant={filters.fileTypes.includes(type) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleArrayFilter('fileTypes', type)}
                        >
                          {type.toUpperCase()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Date Range */}
                  <div className="space-y-2">
                    <Label>Date Range</Label>
                    <div className="flex gap-2">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal",
                              !filters.dateRange.from && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {filters.dateRange.from ? (
                              format(filters.dateRange.from, "PPP")
                            ) : (
                              "From date"
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={filters.dateRange.from || undefined}
                            onSelect={(date) => updateFilter('dateRange', { ...filters.dateRange, from: date || null })}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "justify-start text-left font-normal",
                              !filters.dateRange.to && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {filters.dateRange.to ? (
                              format(filters.dateRange.to, "PPP")
                            ) : (
                              "To date"
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={filters.dateRange.to || undefined}
                            onSelect={(date) => updateFilter('dateRange', { ...filters.dateRange, to: date || null })}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  {/* Sort Options */}
                  <div className="space-y-2">
                    <Label>Sort By</Label>
                    <div className="flex gap-2">
                      <Select
                        value={filters.sortBy}
                        onValueChange={(value: any) => updateFilter('sortBy', value)}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="relevance">Relevance</SelectItem>
                          <SelectItem value="date">Date</SelectItem>
                          <SelectItem value="name">Name</SelectItem>
                          <SelectItem value="size">Size</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Select
                        value={filters.sortOrder}
                        onValueChange={(value: any) => updateFilter('sortOrder', value)}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="desc">Desc</SelectItem>
                          <SelectItem value="asc">Asc</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Relevance Threshold */}
                <div className="space-y-2">
                  <Label>Relevance Threshold: {filters.relevanceThreshold.toFixed(1)}</Label>
                  <Slider
                    value={[filters.relevanceThreshold]}
                    onValueChange={(value) => updateFilter('relevanceThreshold', value[0])}
                    max={1}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Search Results ({results.length})
              </h3>
              {results.length > 0 && (
                <Button variant="outline" size="sm" onClick={exportResults}>
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              )}
            </div>

            {isSearching ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-muted-foreground">Searching...</p>
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {results.map((result) => (
                  <Card key={result.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline">{result.type}</Badge>
                            <span className="font-medium">{result.title}</span>
                            <Badge variant="secondary">
                              {(result.relevanceScore * 100).toFixed(0)}% match
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-2">
                            {result.content}
                          </p>
                          
                          {result.highlights.length > 0 && (
                            <div className="space-y-1">
                              <Label className="text-xs">Highlights:</Label>
                              {result.highlights.map((highlight, idx) => (
                                <p key={idx} className="text-xs bg-yellow-100 dark:bg-yellow-900 p-1 rounded">
                                  ...{highlight}...
                                </p>
                              ))}
                            </div>
                          )}
                          
                          <div className="flex items-center gap-2 mt-2">
                            {result.metadata.category && (
                              <Badge variant="outline">{result.metadata.category}</Badge>
                            )}
                            {result.metadata.tags?.map(tag => (
                              <Badge key={tag} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                            <span className="text-xs text-muted-foreground">
                              {format(result.metadata.date, 'MMM dd, yyyy')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filters.query.trim() ? (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No results found for "{filters.query}"</p>
                <p className="text-sm">Try adjusting your search terms or filters</p>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Enter a search query to find documents and conversations</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
