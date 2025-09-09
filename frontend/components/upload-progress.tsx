'use client'

import { Progress } from '@/components/ui/progress'
import { CheckCircle, XCircle, FileText, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface UploadProgressProps {
  files: Array<{
    file: File
    progress: number
    status: 'uploading' | 'success' | 'error'
    error?: string
  }>
  onClose: () => void
}

export function UploadProgress({ files, onClose }: UploadProgressProps) {
  const allCompleted = files.every(f => f.status === 'success' || f.status === 'error')
  const hasErrors = files.some(f => f.status === 'error')

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">
            Uploading {files.length} file{files.length > 1 ? 's' : ''}
          </h3>
          {allCompleted && (
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              ×
            </button>
          )}
        </div>
        
        <div className="space-y-3">
          {files.map((fileData, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium truncate flex-1">
                  {fileData.file.name}
                </span>
                {fileData.status === 'uploading' && (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                )}
                {fileData.status === 'success' && (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                )}
                {fileData.status === 'error' && (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
              
              <Progress 
                value={fileData.progress} 
                className="h-2"
              />
              
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {(fileData.file.size / 1024 / 1024).toFixed(1)} MB
                </span>
                <span>{fileData.progress}%</span>
              </div>
              
              {fileData.status === 'error' && fileData.error && (
                <p className="text-xs text-red-500">{fileData.error}</p>
              )}
            </div>
          ))}
        </div>
        
        {allCompleted && (
          <div className="mt-4 text-center">
            {hasErrors ? (
              <p className="text-sm text-red-500">
                Some files failed to upload
              </p>
            ) : (
              <p className="text-sm text-green-600">
                All files uploaded successfully!
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
