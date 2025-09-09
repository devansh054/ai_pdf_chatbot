'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface DocumentMetadata {
  id: string
  name: string
  type: string
  size: number
  uploadDate: Date
  category?: string
  tags: string[]
  status: 'processing' | 'ready' | 'error'
  description?: string
  lastAccessed?: Date
}

interface DocumentStore {
  documents: DocumentMetadata[]
  
  // Document management
  addDocument: (document: Omit<DocumentMetadata, 'id' | 'uploadDate'>) => string
  updateDocument: (id: string, updates: Partial<DocumentMetadata>) => void
  deleteDocument: (id: string) => void
  getDocument: (id: string) => DocumentMetadata | undefined
  
  // Tagging and categorization
  addTagToDocument: (id: string, tag: string) => void
  removeTagFromDocument: (id: string, tag: string) => void
  updateDocumentTags: (id: string, tags: string[]) => void
  updateDocumentCategory: (id: string, category: string) => void
  
  // Filtering and search
  getDocumentsByCategory: (category: string) => DocumentMetadata[]
  getDocumentsByTag: (tag: string) => DocumentMetadata[]
  searchDocuments: (query: string) => DocumentMetadata[]
  
  // Analytics
  getAllTags: () => string[]
  getAllCategories: () => string[]
  getDocumentStats: () => {
    total: number
    byCategory: Record<string, number>
    byStatus: Record<string, number>
  }
}

export const useDocumentStore = create<DocumentStore>()(
  persist(
    (set, get) => ({
      documents: [],

      addDocument: (document) => {
        const newDocument: DocumentMetadata = {
          ...document,
          id: crypto.randomUUID(),
          uploadDate: new Date(),
        }
        
        set((state) => ({
          documents: [...state.documents, newDocument],
        }))
        
        return newDocument.id
      },

      updateDocument: (id, updates) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === id ? { ...doc, ...updates, lastAccessed: new Date() } : doc
          ),
        }))
      },

      deleteDocument: (id) => {
        set((state) => ({
          documents: state.documents.filter((doc) => doc.id !== id),
        }))
      },

      getDocument: (id) => {
        const { documents } = get()
        return documents.find((doc) => doc.id === id)
      },

      addTagToDocument: (id, tag) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === id && !doc.tags.includes(tag)
              ? { ...doc, tags: [...doc.tags, tag] }
              : doc
          ),
        }))
      },

      removeTagFromDocument: (id, tag) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === id
              ? { ...doc, tags: doc.tags.filter((t) => t !== tag) }
              : doc
          ),
        }))
      },

      updateDocumentTags: (id, tags) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === id ? { ...doc, tags } : doc
          ),
        }))
      },

      updateDocumentCategory: (id, category) => {
        set((state) => ({
          documents: state.documents.map((doc) =>
            doc.id === id ? { ...doc, category } : doc
          ),
        }))
      },

      getDocumentsByCategory: (category) => {
        const { documents } = get()
        return documents.filter((doc) => doc.category === category)
      },

      getDocumentsByTag: (tag) => {
        const { documents } = get()
        return documents.filter((doc) => doc.tags.includes(tag))
      },

      searchDocuments: (query) => {
        const { documents } = get()
        const lowercaseQuery = query.toLowerCase()
        
        return documents.filter((doc) =>
          doc.name.toLowerCase().includes(lowercaseQuery) ||
          doc.description?.toLowerCase().includes(lowercaseQuery) ||
          doc.category?.toLowerCase().includes(lowercaseQuery) ||
          doc.tags.some((tag) => tag.toLowerCase().includes(lowercaseQuery))
        )
      },

      getAllTags: () => {
        const { documents } = get()
        const allTags = documents.flatMap((doc) => doc.tags)
        return [...new Set(allTags)].sort()
      },

      getAllCategories: () => {
        const { documents } = get()
        const allCategories = documents
          .map((doc) => doc.category)
          .filter(Boolean) as string[]
        return [...new Set(allCategories)].sort()
      },

      getDocumentStats: () => {
        const { documents } = get()
        
        const byCategory: Record<string, number> = {}
        const byStatus: Record<string, number> = {}
        
        documents.forEach((doc) => {
          // Category stats
          const category = doc.category || 'Uncategorized'
          byCategory[category] = (byCategory[category] || 0) + 1
          
          // Status stats
          byStatus[doc.status] = (byStatus[doc.status] || 0) + 1
        })
        
        return {
          total: documents.length,
          byCategory,
          byStatus,
        }
      },
    }),
    {
      name: 'document-store',
      partialize: (state) => ({
        documents: state.documents,
      }),
    }
  )
)
