'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  sources?: any[]
}

export interface ConversationThread {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
  tags: string[]
}

interface ConversationStore {
  threads: ConversationThread[]
  currentThreadId: string | null
  
  // Thread management
  createThread: (title: string) => string
  deleteThread: (threadId: string) => void
  renameThread: (threadId: string, newTitle: string) => void
  setCurrentThread: (threadId: string | null) => void
  getCurrentThread: () => ConversationThread | null
  
  // Message management
  addMessage: (threadId: string, message: Omit<Message, 'id' | 'timestamp'>) => void
  updateMessage: (threadId: string, messageId: string, updates: Partial<Message>) => void
  clearMessages: (threadId: string) => void
  
  // Tag management
  addTagToThread: (threadId: string, tag: string) => void
  removeTagFromThread: (threadId: string, tag: string) => void
  
  // Utility
  getThreadPreview: (threadId: string) => string
}

export const useConversationStore = create<ConversationStore>()(
  persist(
    (set, get) => ({
      threads: [],
      currentThreadId: null,

      createThread: (title: string) => {
        const newThread: ConversationThread = {
          id: crypto.randomUUID(),
          title,
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          tags: [],
        }
        
        set((state) => ({
          threads: [newThread, ...state.threads],
          currentThreadId: newThread.id,
        }))
        
        return newThread.id
      },

      deleteThread: (threadId: string) => {
        set((state) => ({
          threads: state.threads.filter((thread) => thread.id !== threadId),
          currentThreadId: state.currentThreadId === threadId ? null : state.currentThreadId,
        }))
      },

      renameThread: (threadId: string, newTitle: string) => {
        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId
              ? { ...thread, title: newTitle, updatedAt: new Date() }
              : thread
          ),
        }))
      },

      setCurrentThread: (threadId: string | null) => {
        set({ currentThreadId: threadId })
      },

      getCurrentThread: () => {
        const { threads, currentThreadId } = get()
        return threads.find((thread) => thread.id === currentThreadId) || null
      },

      addMessage: (threadId: string, message: Omit<Message, 'id' | 'timestamp'>) => {
        const newMessage: Message = {
          ...message,
          id: crypto.randomUUID(),
          timestamp: new Date(),
        }

        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId
              ? {
                  ...thread,
                  messages: [...thread.messages, newMessage],
                  updatedAt: new Date(),
                }
              : thread
          ),
        }))
      },

      updateMessage: (threadId: string, messageId: string, updates: Partial<Message>) => {
        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId
              ? {
                  ...thread,
                  messages: thread.messages.map((message) =>
                    message.id === messageId ? { ...message, ...updates } : message
                  ),
                  updatedAt: new Date(),
                }
              : thread
          ),
        }))
      },

      clearMessages: (threadId: string) => {
        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId
              ? { ...thread, messages: [], updatedAt: new Date() }
              : thread
          ),
        }))
      },

      addTagToThread: (threadId: string, tag: string) => {
        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId && !thread.tags.includes(tag)
              ? { ...thread, tags: [...thread.tags, tag], updatedAt: new Date() }
              : thread
          ),
        }))
      },

      removeTagFromThread: (threadId: string, tag: string) => {
        set((state) => ({
          threads: state.threads.map((thread) =>
            thread.id === threadId
              ? {
                  ...thread,
                  tags: thread.tags.filter((t) => t !== tag),
                  updatedAt: new Date(),
                }
              : thread
          ),
        }))
      },

      getThreadPreview: (threadId: string) => {
        const { threads } = get()
        const thread = threads.find((t) => t.id === threadId)
        if (!thread || thread.messages.length === 0) {
          return 'No messages yet'
        }
        
        const lastMessage = thread.messages[thread.messages.length - 1]
        return lastMessage.content.slice(0, 100) + (lastMessage.content.length > 100 ? '...' : '')
      },
    }),
    {
      name: 'conversation-store',
      partialize: (state) => ({
        threads: state.threads,
        currentThreadId: state.currentThreadId,
      }),
    }
  )
)
