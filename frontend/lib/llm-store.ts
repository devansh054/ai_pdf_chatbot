'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface LLMSettings {
  provider: string
  model: string
  temperature: number
  maxTokens: number
  topP: number
  streaming: boolean
  apiKey?: string
}

export interface CustomPromptTemplate {
  id: string
  name: string
  description: string
  template: string
  variables: string[]
  category: 'general' | 'analysis' | 'creative' | 'technical' | 'custom'
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

interface LLMStore {
  // Settings
  settings: LLMSettings
  updateSettings: (settings: Partial<LLMSettings>) => void
  resetSettings: () => void
  
  // Prompt Templates
  templates: CustomPromptTemplate[]
  activeTemplateId: string | null
  
  // Template management
  addTemplate: (template: Omit<CustomPromptTemplate, 'id' | 'createdAt' | 'updatedAt'>) => string
  updateTemplate: (id: string, updates: Partial<CustomPromptTemplate>) => void
  deleteTemplate: (id: string) => void
  setActiveTemplate: (id: string | null) => void
  getTemplate: (id: string) => CustomPromptTemplate | undefined
  getTemplatesByCategory: (category: string) => CustomPromptTemplate[]
  
  // Prompt processing
  processPrompt: (templateId: string, variables: Record<string, string>) => string
}

const DEFAULT_SETTINGS: LLMSettings = {
  provider: 'ollama',
  model: 'llama3.2',
  temperature: 0.7,
  maxTokens: 2048,
  topP: 1.0,
  streaming: true,
}

const DEFAULT_TEMPLATES: CustomPromptTemplate[] = [
  {
    id: 'default-chat',
    name: 'Default Chat',
    description: 'Standard conversational prompt',
    template: 'You are a helpful AI assistant. Please answer the following question: {question}',
    variables: ['question'],
    category: 'general',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'document-analysis',
    name: 'Document Analysis',
    description: 'Analyze documents with specific focus',
    template: 'Please analyze the following document and provide insights on {focus_area}. Document content: {document_content}',
    variables: ['focus_area', 'document_content'],
    category: 'analysis',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'summarization',
    name: 'Document Summarization',
    description: 'Create concise summaries of documents',
    template: 'Please provide a {summary_type} summary of the following document in {length} sentences: {document_content}',
    variables: ['summary_type', 'length', 'document_content'],
    category: 'analysis',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'technical-explanation',
    name: 'Technical Explanation',
    description: 'Explain technical concepts clearly',
    template: 'Explain the following technical concept in {complexity_level} terms for someone with {background} background: {concept}',
    variables: ['complexity_level', 'background', 'concept'],
    category: 'technical',
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]

export const useLLMStore = create<LLMStore>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      templates: DEFAULT_TEMPLATES,
      activeTemplateId: null,

      updateSettings: (newSettings) => {
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        }))
      },

      resetSettings: () => {
        set({ settings: DEFAULT_SETTINGS })
      },

      addTemplate: (template) => {
        const newTemplate: CustomPromptTemplate = {
          ...template,
          id: crypto.randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        
        set((state) => ({
          templates: [...state.templates, newTemplate],
        }))
        
        return newTemplate.id
      },

      updateTemplate: (id, updates) => {
        set((state) => ({
          templates: state.templates.map((template) =>
            template.id === id
              ? { ...template, ...updates, updatedAt: new Date() }
              : template
          ),
        }))
      },

      deleteTemplate: (id) => {
        set((state) => ({
          templates: state.templates.filter((template) => template.id !== id && !template.isDefault),
          activeTemplateId: state.activeTemplateId === id ? null : state.activeTemplateId,
        }))
      },

      setActiveTemplate: (id) => {
        set({ activeTemplateId: id })
      },

      getTemplate: (id) => {
        const { templates } = get()
        return templates.find((template) => template.id === id)
      },

      getTemplatesByCategory: (category) => {
        const { templates } = get()
        return templates.filter((template) => template.category === category)
      },

      processPrompt: (templateId, variables) => {
        const { templates } = get()
        const template = templates.find((t) => t.id === templateId)
        
        if (!template) {
          return 'Template not found'
        }
        
        let processedPrompt = template.template
        
        // Replace variables in the template
        Object.entries(variables).forEach(([key, value]) => {
          const placeholder = `{${key}}`
          processedPrompt = processedPrompt.replace(new RegExp(placeholder, 'g'), value)
        })
        
        return processedPrompt
      },
    }),
    {
      name: 'llm-store',
      partialize: (state) => ({
        settings: state.settings,
        templates: state.templates.filter(t => !t.isDefault), // Only persist custom templates
        activeTemplateId: state.activeTemplateId,
      }),
    }
  )
)
