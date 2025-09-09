'use client';

import type React from 'react';

import { useToast } from '@/hooks/use-toast';
import { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Paperclip, ArrowUp, Loader2, MessageSquare } from 'lucide-react';
import { ExamplePrompts } from '@/components/example-prompts';
import { ChatMessage } from '@/components/chat-message';
import { FilePreview } from '@/components/file-preview';
import { ThemeToggle } from '@/components/theme-toggle';
import { UploadProgress } from '@/components/upload-progress';
import { ExportChat } from '@/components/export-chat';
import { UserMenu } from '@/components/user-menu';
import { ConversationThreads } from '@/components/conversation-threads';
import { useConversationStore } from '@/lib/conversation-store';
import { client } from '@/lib/langgraph-client';
import {
  AgentState,
  documentType,
  PDFDocument,
  RetrieveDocumentsNodeUpdates,
} from '@/types/graphTypes';
import { Card, CardContent } from '@/components/ui/card';

export default function Home() {
  const { toast } = useToast();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Array<{file: File; progress: number; status: 'uploading' | 'success' | 'error'; error?: string}>>([]);
  const [showUploadProgress, setShowUploadProgress] = useState(false);
  const [showThreads, setShowThreads] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Conversation store
  const {
    threads,
    currentThreadId,
    createThread,
    deleteThread,
    renameThread,
    setCurrentThread,
    getCurrentThread,
    addMessage,
    updateMessage,
  } = useConversationStore();

  const currentThread = getCurrentThread();

  // Handle client-side hydration
  useEffect(() => {
    setIsClient(true);
  }, []);
  const messages = currentThread?.messages || [];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastRetrievedDocsRef = useRef<PDFDocument[]>([]);
  const [langGraphThreadId, setLangGraphThreadId] = useState<string | null>(null);

  useEffect(() => {
    // Create a LangGraph thread when the component mounts
    const initLangGraphThread = async () => {
      if (langGraphThreadId) return;

      try {
        const thread = await client.createThread();
        setLangGraphThreadId(thread.thread_id);
      } catch (error) {
        console.error('Error creating LangGraph thread:', error);
        toast({
          title: 'Error',
          description:
            'Error creating thread. Please make sure you have set the LANGGRAPH_API_URL environment variable correctly. ' +
            error,
          variant: 'destructive',
        });
      }
    };
    initLangGraphThread();
  }, [langGraphThreadId]);

  useEffect(() => {
    // Create initial conversation thread if none exists
    if (threads.length === 0) {
      createThread('New Conversation');
    }
  }, [threads.length, createThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !langGraphThreadId || isLoading || !currentThreadId) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const userMessage = input.trim();
    
    // Add user message to current thread
    addMessage(currentThreadId, {
      role: 'user',
      content: userMessage,
    });
    
    // Add empty assistant message that will be updated
    const assistantMessageId = crypto.randomUUID();
    addMessage(currentThreadId, {
      role: 'assistant',
      content: '',
    });
    
    setInput('');
    setIsLoading(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    lastRetrievedDocsRef.current = []; // Clear the last retrieved documents

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          threadId: langGraphThreadId,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunkStr = decoder.decode(value);
        const lines = chunkStr.split('\n').filter(Boolean);

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;

          const sseString = line.slice('data: '.length);
          let sseEvent: any;
          try {
            sseEvent = JSON.parse(sseString);
          } catch (err) {
            console.error('Error parsing SSE line:', err, line);
            continue;
          }

          const { event, data } = sseEvent;

          if (event === 'messages/partial') {
            if (Array.isArray(data)) {
              const lastObj = data[data.length - 1];
              if (lastObj?.type === 'ai') {
                const partialContent = lastObj.content ?? '';

                // Only display if content is a string message
                if (
                  typeof partialContent === 'string' &&
                  !partialContent.startsWith('{') &&
                  currentThreadId
                ) {
                  // Update the last assistant message in the current thread
                  const currentMessages = getCurrentThread()?.messages || [];
                  const lastMessage = currentMessages[currentMessages.length - 1];
                  if (lastMessage && lastMessage.role === 'assistant') {
                    updateMessage(currentThreadId, lastMessage.id, {
                      content: partialContent,
                      sources: lastRetrievedDocsRef.current,
                    });
                  }
                }
              }
            }
          } else if (event === 'updates' && data) {
            if (
              data &&
              typeof data === 'object' &&
              'retrieveDocuments' in data &&
              data.retrieveDocuments &&
              Array.isArray(data.retrieveDocuments.documents)
            ) {
              const retrievedDocs = (data as RetrieveDocumentsNodeUpdates)
                .retrieveDocuments.documents as PDFDocument[];

              // // Handle documents here
              lastRetrievedDocsRef.current = retrievedDocs;
              console.log('Retrieved documents:', retrievedDocs);
            } else {
              // Clear the last retrieved documents if it's a direct answer
              lastRetrievedDocsRef.current = [];
            }
          } else if (event === 'metadata' || event === 'error') {
            // Handle metadata and error events silently
            if (event === 'error') {
              console.error('SSE error event:', data);
            }
          } else {
            // Only log truly unknown events
            console.log('Unknown SSE event:', event, data);
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description:
          'Failed to send message. Please try again.\n' +
          (error instanceof Error ? error.message : 'Unknown error'),
        variant: 'destructive',
      });
      // Update the last assistant message with error
      if (currentThreadId) {
        const currentMessages = getCurrentThread()?.messages || [];
        const lastMessage = currentMessages[currentMessages.length - 1];
        if (lastMessage && lastMessage.role === 'assistant') {
          updateMessage(currentThreadId, lastMessage.id, {
            content: 'Error: ' + (error instanceof Error ? error.message : 'Unknown error'),
          });
        }
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const supportedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-powerpoint',
    ];
    
    const unsupportedFiles = selectedFiles.filter(
      (file) => !supportedTypes.includes(file.type),
    );
    if (unsupportedFiles.length > 0) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload PDF, Word, PowerPoint, or Text files only',
        variant: 'destructive',
      });
      return;
    }

    setShowUploadProgress(true);
    
    // Initialize progress tracking
    const initialProgress = selectedFiles.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const
    }));
    setUploadProgress(initialProgress);

    try {
      // Simulate progress for each file
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        
        // Update progress incrementally
        for (let progress = 0; progress <= 90; progress += 10) {
          await new Promise(resolve => setTimeout(resolve, 100));
          setUploadProgress(prev => 
            prev.map(item => 
              item.file.name === file.name 
                ? { ...item, progress }
                : item
            )
          );
        }
      }

      const formData = new FormData();
      selectedFiles.forEach((file) => {
        formData.append('files', file);
      });

      const response = await fetch('/api/ingest', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to upload files');
      }

      // Complete progress for all files
      setUploadProgress(prev => 
        prev.map(item => ({ ...item, progress: 100, status: 'success' as const }))
      );

      setTimeout(() => {
        setUploadProgress([]);
      }, 1000);
      setShowUploadProgress(false);
      setFiles([]);

      toast({
        title: 'Success',
        description: `Successfully uploaded ${selectedFiles.length} file(s)`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      
      setUploadProgress([]);
      setShowUploadProgress(false);
      setIsUploading(false);

      toast({
        title: 'Upload failed',
        description: 'Failed to upload files. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveFile = (fileToRemove: File) => {
    setFiles(files.filter((file) => file !== fileToRemove));
    toast({
      title: 'File removed',
      description: `${fileToRemove.name} has been removed`,
      variant: 'default',
    });
  };

  // Conversation thread handlers
  const handleSelectThread = (threadId: string) => {
    setCurrentThread(threadId);
  };

  const handleCreateThread = (title: string) => {
    const newThreadId = createThread(title);
    setCurrentThread(newThreadId);
  };

  const handleDeleteThread = (threadId: string) => {
    deleteThread(threadId);
  };

  const handleRenameThread = (threadId: string, newTitle: string) => {
    renameThread(threadId, newTitle);
  };

  return (
    <main className="flex min-h-screen flex-col items-center p-4 sm:p-8 md:p-24 max-w-5xl mx-auto w-full">
      {/* Header with navigation, theme toggle and export */}
      <div className="fixed top-2 left-2 right-2 sm:top-4 sm:left-4 sm:right-4 z-50 flex justify-between items-center">
        {/* Current Thread Title */}
        <div className="flex items-center gap-2">
          {isClient && currentThread && (
            <div className="bg-background/80 backdrop-blur-sm border rounded-lg px-3 py-1">
              <span className="text-sm font-medium text-muted-foreground">
                {currentThread.title}
              </span>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/documents">Documents</a>
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowThreads(!showThreads)}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Threads
          </Button>
          {isClient && messages.length > 0 && <ExportChat messages={messages} />}
          <UserMenu />
          <ThemeToggle />
        </div>
      </div>

      {/* Conversation Threads Sidebar */}
      {isClient && showThreads && (
        <div className="fixed left-4 top-4 bottom-4 w-80 bg-background border rounded-lg shadow-lg z-40 overflow-hidden">
          <ConversationThreads
            threads={threads.map(thread => ({
              id: thread.id,
              title: thread.title,
              messageCount: thread.messages.length,
              lastActivity: thread.updatedAt,
              preview: thread.messages.length > 0 
                ? thread.messages[thread.messages.length - 1].content.slice(0, 100) + '...'
                : 'No messages yet',
              tags: thread.tags,
            }))}
            currentThreadId={currentThreadId || undefined}
            onSelectThread={handleSelectThread}
            onCreateThread={handleCreateThread}
            onDeleteThread={handleDeleteThread}
            onRenameThread={handleRenameThread}
            onClose={() => setShowThreads(false)}
          />
        </div>
      )}
      
      {!isClient ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-pulse">Loading...</div>
        </div>
      ) : messages.length === 0 ? (
        <>
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-foreground mb-4">
                AI PDF Chatbot
              </h1>
              <p className="font-medium text-muted-foreground max-w-md mx-auto">
                Enterprise-ready AI assistant for intelligent document analysis and conversation management
              </p>
            </div>
          </div>
          <ExamplePrompts onPromptSelect={setInput} />
        </>
      ) : (
        <div className="w-full space-y-4 mb-20">
          {messages.map((message, i) => (
            <ChatMessage key={i} message={message} />
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Upload Progress Modal */}
      {uploadProgress.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <UploadProgress 
            files={uploadProgress} 
            onClose={() => setUploadProgress([])} 
          />
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background">
        <div className="max-w-5xl mx-auto space-y-4">
          {files.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {files.map((file, index) => (
                <FilePreview
                  key={`${file.name}-${index}`}
                  file={file}
                  onRemove={() => handleRemoveFile(file)}
                />
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative">
            <div className="flex gap-2 border rounded-md overflow-hidden bg-gray-50">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.docx,.doc,.txt,.pptx,.ppt"
                multiple
                className="hidden"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-none h-12"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                ) : (
                  <Paperclip className="h-4 w-4" />
                )}
              </Button>
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isUploading ? 'Uploading PDF...' : 'Send a message...'
                }
                className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-12 bg-transparent"
                disabled={isUploading || isLoading || !currentThreadId}
              />
              <Button
                type="submit"
                size="icon"
                className="rounded-none h-12"
                disabled={
                  !input.trim() || isUploading || isLoading || !currentThreadId
                }
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
