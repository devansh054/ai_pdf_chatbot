'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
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
import { Textarea } from '@/components/ui/textarea'
import { 
  Upload, 
  FileText, 
  Play, 
  Pause, 
  Square, 
  Download, 
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Loader2
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useDocumentStore } from '@/lib/document-store'

interface BatchJob {
  id: string
  name: string
  files: File[]
  operations: BatchOperation[]
  status: 'pending' | 'running' | 'paused' | 'completed' | 'failed'
  progress: number
  startTime?: Date
  endTime?: Date
  results: BatchResult[]
  errors: string[]
}

interface BatchOperation {
  type: 'ingest' | 'summarize' | 'categorize' | 'extract' | 'translate'
  config: Record<string, any>
  enabled: boolean
}

interface BatchResult {
  fileId: string
  fileName: string
  operation: string
  status: 'success' | 'failed' | 'skipped'
  result?: any
  error?: string
  duration: number
}

const OPERATION_TYPES = [
  {
    id: 'ingest',
    name: 'Document Ingestion',
    description: 'Process and index documents for search',
    icon: '📥',
  },
  {
    id: 'summarize',
    name: 'Auto Summarization',
    description: 'Generate summaries for all documents',
    icon: '📋',
  },
  {
    id: 'categorize',
    name: 'Auto Categorization',
    description: 'Automatically categorize documents',
    icon: '🏷️',
  },
  {
    id: 'extract',
    name: 'Data Extraction',
    description: 'Extract key information and metadata',
    icon: '🔍',
  },
  {
    id: 'translate',
    name: 'Translation',
    description: 'Translate documents to target language',
    icon: '🌐',
  },
]

export function BatchProcessor() {
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [jobs, setJobs] = useState<BatchJob[]>([])
  const [currentJob, setCurrentJob] = useState<BatchJob | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  
  const [newJob, setNewJob] = useState({
    name: '',
    operations: OPERATION_TYPES.map(op => ({
      type: op.id as BatchOperation['type'],
      config: getDefaultConfig(op.id),
      enabled: op.id === 'ingest', // Enable ingestion by default
    })),
  })

  function getDefaultConfig(operationType: string): Record<string, any> {
    switch (operationType) {
      case 'summarize':
        return {
          type: 'executive',
          length: 5,
          language: 'en',
        }
      case 'categorize':
        return {
          useAI: true,
          categories: ['Research', 'Legal', 'Financial', 'Technical'],
        }
      case 'extract':
        return {
          fields: ['title', 'author', 'date', 'keywords'],
        }
      case 'translate':
        return {
          targetLanguage: 'es',
          preserveFormatting: true,
        }
      default:
        return {}
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setSelectedFiles(files)
  }

  const createJob = () => {
    if (!newJob.name.trim() || selectedFiles.length === 0) {
      toast({
        title: 'Validation Error',
        description: 'Job name and files are required',
        variant: 'destructive',
      })
      return
    }

    const job: BatchJob = {
      id: Date.now().toString(),
      name: newJob.name,
      files: selectedFiles,
      operations: newJob.operations.filter(op => op.enabled),
      status: 'pending',
      progress: 0,
      results: [],
      errors: [],
    }

    setJobs(prev => [...prev, job])
    setNewJob({
      name: '',
      operations: OPERATION_TYPES.map(op => ({
        type: op.id as BatchOperation['type'],
        config: getDefaultConfig(op.id),
        enabled: op.id === 'ingest',
      })),
    })
    setSelectedFiles([])

    toast({
      title: 'Job created',
      description: `Batch job "${job.name}" has been created`,
    })
  }

  const startJob = async (jobId: string) => {
    const job = jobs.find(j => j.id === jobId)
    if (!job) return

    setJobs(prev => prev.map(j => 
      j.id === jobId 
        ? { ...j, status: 'running', startTime: new Date() }
        : j
    ))

    setCurrentJob(job)

    try {
      await processJob(job)
    } catch (error) {
      setJobs(prev => prev.map(j => 
        j.id === jobId 
          ? { 
              ...j, 
              status: 'failed', 
              endTime: new Date(),
              errors: [...j.errors, (error as Error).message]
            }
          : j
      ))
    }

    setCurrentJob(null)
  }

  const processJob = async (job: BatchJob) => {
    const totalOperations = job.files.length * job.operations.length
    let completedOperations = 0

    for (const file of job.files) {
      for (const operation of job.operations) {
        try {
          const startTime = Date.now()
          
          // Simulate processing
          await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000))
          
          const duration = Date.now() - startTime
          const result: BatchResult = {
            fileId: file.name,
            fileName: file.name,
            operation: operation.type,
            status: 'success',
            result: await simulateOperation(file, operation),
            duration,
          }

          setJobs(prev => prev.map(j => 
            j.id === job.id 
              ? { ...j, results: [...j.results, result] }
              : j
          ))

        } catch (error) {
          const result: BatchResult = {
            fileId: file.name,
            fileName: file.name,
            operation: operation.type,
            status: 'failed',
            error: (error as Error).message,
            duration: 0,
          }

          setJobs(prev => prev.map(j => 
            j.id === job.id 
              ? { 
                  ...j, 
                  results: [...j.results, result],
                  errors: [...j.errors, `${file.name}: ${(error as Error).message}`]
                }
              : j
          ))
        }

        completedOperations++
        const progress = (completedOperations / totalOperations) * 100

        setJobs(prev => prev.map(j => 
          j.id === job.id 
            ? { ...j, progress }
            : j
        ))
      }
    }

    // Mark job as completed
    setJobs(prev => prev.map(j => 
      j.id === job.id 
        ? { ...j, status: 'completed', endTime: new Date(), progress: 100 }
        : j
    ))

    toast({
      title: 'Job completed',
      description: `Batch job "${job.name}" has finished processing`,
    })
  }

  const simulateOperation = async (file: File, operation: BatchOperation) => {
    switch (operation.type) {
      case 'ingest':
        return { indexed: true, chunks: Math.floor(Math.random() * 50) + 10 }
      case 'summarize':
        return { summary: `Auto-generated summary for ${file.name}`, wordCount: 150 }
      case 'categorize':
        const categories = ['Research', 'Legal', 'Financial', 'Technical']
        return { category: categories[Math.floor(Math.random() * categories.length)] }
      case 'extract':
        return {
          title: file.name.replace(/\.[^/.]+$/, ''),
          author: 'Unknown',
          pages: Math.floor(Math.random() * 100) + 1,
          keywords: ['document', 'analysis', 'content']
        }
      case 'translate':
        return { translatedTo: operation.config.targetLanguage, wordCount: 1000 }
      default:
        return {}
    }
  }

  const pauseJob = (jobId: string) => {
    setJobs(prev => prev.map(j => 
      j.id === jobId ? { ...j, status: 'paused' } : j
    ))
  }

  const stopJob = (jobId: string) => {
    setJobs(prev => prev.map(j => 
      j.id === jobId 
        ? { ...j, status: 'completed', endTime: new Date() }
        : j
    ))
    setCurrentJob(null)
  }

  const deleteJob = (jobId: string) => {
    setJobs(prev => prev.filter(j => j.id !== jobId))
  }

  const exportResults = (job: BatchJob) => {
    const csv = [
      ['File', 'Operation', 'Status', 'Duration (ms)', 'Result'].join(','),
      ...job.results.map(result => [
        result.fileName,
        result.operation,
        result.status,
        result.duration.toString(),
        result.error || JSON.stringify(result.result || {})
      ].join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `batch_results_${job.name.replace(/\s+/g, '_')}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const updateOperationConfig = (operationType: string, config: Record<string, any>) => {
    setNewJob(prev => ({
      ...prev,
      operations: prev.operations.map(op => 
        op.type === operationType ? { ...op, config } : op
      )
    }))
  }

  const toggleOperation = (operationType: string, enabled: boolean) => {
    setNewJob(prev => ({
      ...prev,
      operations: prev.operations.map(op => 
        op.type === operationType ? { ...op, enabled } : op
      )
    }))
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          Batch Processor
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Batch Document Processor</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Create New Job */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create New Batch Job</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobName">Job Name</Label>
                  <input
                    id="jobName"
                    type="text"
                    placeholder="Enter job name"
                    value={newJob.name}
                    onChange={(e) => setNewJob({ ...newJob, name: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Files ({selectedFiles.length} selected)</Label>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Select Files
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".pdf,.docx,.txt,.pptx,.xlsx"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Operations Configuration */}
              <div className="space-y-3">
                <Label>Operations</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {OPERATION_TYPES.map((opType) => {
                    const operation = newJob.operations.find(op => op.type === opType.id)
                    return (
                      <Card key={opType.id} className={operation?.enabled ? 'ring-2 ring-primary' : ''}>
                        <CardContent className="p-3">
                          <div className="flex items-center space-x-2 mb-2">
                            <Checkbox
                              checked={operation?.enabled || false}
                              onCheckedChange={(checked) => toggleOperation(opType.id, checked as boolean)}
                            />
                            <span className="text-lg">{opType.icon}</span>
                            <div>
                              <div className="font-medium text-sm">{opType.name}</div>
                              <div className="text-xs text-muted-foreground">{opType.description}</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>

              <Button onClick={createJob} disabled={!newJob.name.trim() || selectedFiles.length === 0}>
                Create Batch Job
              </Button>
            </CardContent>
          </Card>

          {/* Job Queue */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Job Queue ({jobs.length})</h3>
            
            {jobs.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No batch jobs created yet</p>
                  <p className="text-sm">Create a job above to get started</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <Card key={job.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            {job.status === 'running' && <Loader2 className="h-4 w-4 animate-spin" />}
                            {job.status === 'completed' && <CheckCircle className="h-4 w-4 text-green-500" />}
                            {job.status === 'failed' && <XCircle className="h-4 w-4 text-red-500" />}
                            {job.status === 'pending' && <Clock className="h-4 w-4 text-yellow-500" />}
                            {job.status === 'paused' && <Pause className="h-4 w-4 text-orange-500" />}
                          </div>
                          <div>
                            <div className="font-medium">{job.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {job.files.length} files • {job.operations.length} operations
                            </div>
                          </div>
                          <Badge variant={
                            job.status === 'completed' ? 'default' :
                            job.status === 'failed' ? 'destructive' :
                            job.status === 'running' ? 'secondary' : 'outline'
                          }>
                            {job.status}
                          </Badge>
                        </div>
                        
                        <div className="flex gap-2">
                          {job.status === 'pending' && (
                            <Button size="sm" onClick={() => startJob(job.id)}>
                              <Play className="h-4 w-4" />
                            </Button>
                          )}
                          {job.status === 'running' && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => pauseJob(job.id)}>
                                <Pause className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => stopJob(job.id)}>
                                <Square className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          {(job.status === 'completed' || job.status === 'failed') && (
                            <Button size="sm" variant="outline" onClick={() => exportResults(job)}>
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => deleteJob(job.id)}
                            disabled={job.status === 'running'}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      
                      {job.status === 'running' && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{job.progress.toFixed(1)}%</span>
                          </div>
                          <Progress value={job.progress} />
                        </div>
                      )}
                      
                      {job.results.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <div className="text-sm font-medium">Results Summary</div>
                          <div className="flex gap-4 text-sm">
                            <span className="text-green-600">
                              ✓ {job.results.filter(r => r.status === 'success').length} successful
                            </span>
                            <span className="text-red-600">
                              ✗ {job.results.filter(r => r.status === 'failed').length} failed
                            </span>
                          </div>
                        </div>
                      )}
                      
                      {job.errors.length > 0 && (
                        <div className="mt-3">
                          <div className="text-sm font-medium text-red-600 mb-1">Errors</div>
                          <div className="text-xs text-red-600 space-y-1">
                            {job.errors.slice(0, 3).map((error, idx) => (
                              <div key={idx}>{error}</div>
                            ))}
                            {job.errors.length > 3 && (
                              <div>... and {job.errors.length - 3} more</div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
