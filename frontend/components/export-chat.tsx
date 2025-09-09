'use client'

import { Download, FileText, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PDFDocument } from '@/types/graphTypes'

interface ExportChatProps {
  messages: Array<{
    role: 'user' | 'assistant'
    content: string
    sources?: PDFDocument[]
  }>
}

export function ExportChat({ messages }: ExportChatProps) {
  const exportAsText = () => {
    const chatText = messages
      .map((msg, index) => {
        const role = msg.role === 'user' ? 'You' : 'Assistant'
        const timestamp = new Date().toLocaleString()
        let content = `[${timestamp}] ${role}: ${msg.content}`
        
        if (msg.sources && msg.sources.length > 0) {
          content += '\n\nSources:'
          msg.sources.forEach((source, i) => {
            content += `\n${i + 1}. ${source.metadata?.source || source.metadata?.filename || 'Unknown'} (Page ${source.metadata?.loc?.pageNumber || 'N/A'})`
          })
        }
        
        return content
      })
      .join('\n\n---\n\n')

    const blob = new Blob([chatText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-export-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportAsMarkdown = () => {
    const chatMarkdown = messages
      .map((msg, index) => {
        const role = msg.role === 'user' ? '**You**' : '**Assistant**'
        const timestamp = new Date().toLocaleString()
        let content = `### ${role} - ${timestamp}\n\n${msg.content}`
        
        if (msg.sources && msg.sources.length > 0) {
          content += '\n\n#### Sources:\n'
          msg.sources.forEach((source, i) => {
            content += `${i + 1}. **${source.metadata?.source || source.metadata?.filename || 'Unknown'}** (Page ${source.metadata?.loc?.pageNumber || 'N/A'})\n`
          })
        }
        
        return content
      })
      .join('\n\n---\n\n')

    const fullMarkdown = `# Chat Export\n\n*Exported on ${new Date().toLocaleString()}*\n\n${chatMarkdown}`

    const blob = new Blob([fullMarkdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-export-${new Date().toISOString().split('T')[0]}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportAsJSON = () => {
    const chatData = {
      exportDate: new Date().toISOString(),
      messageCount: messages.length,
      messages: messages.map((msg, index) => ({
        id: index + 1,
        role: msg.role,
        content: msg.content,
        timestamp: new Date().toISOString(),
        sources: msg.sources?.map(source => ({
          filename: source.metadata?.source || source.metadata?.filename,
          page: source.metadata?.loc?.pageNumber,
          content: source.pageContent
        }))
      }))
    }

    const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-export-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const shareChat = async () => {
    const chatText = messages
      .map(msg => `${msg.role === 'user' ? 'You' : 'Assistant'}: ${msg.content}`)
      .join('\n\n')

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Chat Conversation',
          text: chatText,
        })
      } catch (err) {
        console.log('Error sharing:', err)
        // Fallback to clipboard
        await navigator.clipboard.writeText(chatText)
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(chatText)
    }
  }

  if (messages.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export Chat
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportAsText}>
          <FileText className="h-4 w-4 mr-2" />
          Export as Text
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsMarkdown}>
          <FileText className="h-4 w-4 mr-2" />
          Export as Markdown
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsJSON}>
          <FileText className="h-4 w-4 mr-2" />
          Export as JSON
        </DropdownMenuItem>
        <DropdownMenuItem onClick={shareChat}>
          <Share2 className="h-4 w-4 mr-2" />
          Share Chat
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
