'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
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
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { FileText, Download, Copy, Loader2, Sparkles } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface DocumentSummarizerProps {
  documentId: string
  documentName: string
  documentContent?: string
  onSummaryGenerated?: (summary: string, type: string) => void
}

interface SummaryOptions {
  type: 'executive' | 'detailed' | 'bullet-points' | 'key-insights' | 'custom'
  length: number // 1-10 scale
  focus: string[]
  language: string
}

const SUMMARY_TYPES = [
  {
    id: 'executive',
    name: 'Executive Summary',
    description: 'High-level overview for decision makers',
    icon: '📊',
  },
  {
    id: 'detailed',
    name: 'Detailed Summary',
    description: 'Comprehensive analysis with key details',
    icon: '📋',
  },
  {
    id: 'bullet-points',
    name: 'Bullet Points',
    description: 'Key points in easy-to-scan format',
    icon: '•',
  },
  {
    id: 'key-insights',
    name: 'Key Insights',
    description: 'Most important findings and takeaways',
    icon: '💡',
  },
  {
    id: 'custom',
    name: 'Custom',
    description: 'Define your own summary requirements',
    icon: '⚙️',
  },
]

const FOCUS_AREAS = [
  'Main Arguments',
  'Key Statistics',
  'Conclusions',
  'Recommendations',
  'Methodology',
  'Financial Data',
  'Risk Factors',
  'Timeline',
  'Stakeholders',
  'Action Items',
]

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
]

export function DocumentSummarizer({
  documentId,
  documentName,
  documentContent,
  onSummaryGenerated,
}: DocumentSummarizerProps) {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedSummary, setGeneratedSummary] = useState('')
  const [customPrompt, setCustomPrompt] = useState('')
  
  const [options, setOptions] = useState<SummaryOptions>({
    type: 'executive',
    length: 5,
    focus: [],
    language: 'en',
  })

  const handleFocusToggle = (focus: string) => {
    setOptions(prev => ({
      ...prev,
      focus: prev.focus.includes(focus)
        ? prev.focus.filter(f => f !== focus)
        : [...prev.focus, focus]
    }))
  }

  const handleGenerateSummary = async () => {
    if (!documentContent) {
      toast({
        title: 'No content available',
        description: 'Document content is required to generate a summary',
        variant: 'destructive',
      })
      return
    }

    setIsGenerating(true)
    
    try {
      // Simulate API call to generate summary
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const mockSummary = generateMockSummary(options)
      setGeneratedSummary(mockSummary)
      onSummaryGenerated?.(mockSummary, options.type)
      
      toast({
        title: 'Summary generated',
        description: 'Document summary has been created successfully',
      })
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: 'Failed to generate summary. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const generateMockSummary = (opts: SummaryOptions): string => {
    const selectedType = SUMMARY_TYPES.find(t => t.id === opts.type)
    const lengthDescriptor = opts.length <= 3 ? 'brief' : opts.length <= 7 ? 'moderate' : 'comprehensive'
    
    switch (opts.type) {
      case 'executive':
        return `Executive Summary of ${documentName}\n\nThis ${lengthDescriptor} executive summary provides key insights for decision-makers. The document presents critical information that requires immediate attention and strategic consideration.\n\nKey Points:\n- Primary objective and scope clearly defined\n- Strategic implications identified\n- Resource requirements outlined\n- Timeline and milestones established\n\nRecommendations:\n- Immediate action required on priority items\n- Further analysis needed in specific areas\n- Stakeholder alignment recommended\n\nConclusion: The document presents a compelling case for the proposed initiative with clear benefits and manageable risks.`
      
      case 'bullet-points':
        return `Key Points from ${documentName}\n\n• Main objective: [Primary goal or purpose]\n• Scope: [Coverage and boundaries]\n• Key findings: [Important discoveries or results]\n• Methodology: [Approach or process used]\n• Timeline: [Important dates and milestones]\n• Stakeholders: [Key people or groups involved]\n• Resources: [Required materials, budget, personnel]\n• Risks: [Potential challenges or obstacles]\n• Recommendations: [Suggested actions or next steps]\n• Conclusion: [Final assessment or outcome]`
      
      case 'key-insights':
        return `Key Insights from ${documentName}\n\n💡 Primary Insight: The document reveals significant opportunities for improvement in current processes.\n\n💡 Critical Finding: Data analysis shows clear patterns that support the main hypothesis.\n\n💡 Strategic Implication: Implementation of proposed changes could result in substantial benefits.\n\n💡 Risk Assessment: Identified risks are manageable with proper mitigation strategies.\n\n💡 Next Steps: Clear action plan with defined responsibilities and timelines.`
      
      case 'detailed':
        return `Detailed Analysis of ${documentName}\n\nOverview:\nThis comprehensive analysis examines all aspects of the document, providing in-depth insights and detailed examination of key components.\n\nMethodology:\nThe analysis follows a systematic approach, examining each section thoroughly and identifying patterns, trends, and significant findings.\n\nKey Findings:\n1. Primary objectives are well-defined and achievable\n2. Supporting data is comprehensive and reliable\n3. Proposed solutions address identified challenges\n4. Implementation plan is realistic and well-structured\n\nDetailed Assessment:\nThe document demonstrates thorough research and analysis. Each section builds upon previous findings, creating a coherent narrative that supports the main conclusions.\n\nRecommendations:\nBased on the detailed analysis, the following recommendations are proposed:\n- Proceed with implementation as outlined\n- Monitor progress against defined metrics\n- Adjust strategy based on initial results\n\nConclusion:\nThe document presents a well-researched and comprehensive approach to addressing the identified challenges.`
      
      default:
        return `Custom Summary of ${documentName}\n\n${customPrompt ? `Based on your requirements: ${customPrompt}\n\n` : ''}This summary has been generated according to your specific requirements and focus areas${opts.focus.length > 0 ? `: ${opts.focus.join(', ')}` : ''}.\n\nThe analysis provides targeted insights that address your particular needs and interests, ensuring the most relevant information is highlighted and presented in a clear, actionable format.`
    }
  }

  const handleCopySummary = () => {
    navigator.clipboard.writeText(generatedSummary)
    toast({
      title: 'Copied to clipboard',
      description: 'Summary has been copied to your clipboard',
    })
  }

  const handleDownloadSummary = () => {
    const blob = new Blob([generatedSummary], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${documentName}_summary.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    toast({
      title: 'Download started',
      description: 'Summary file has been downloaded',
    })
  }

  const selectedType = SUMMARY_TYPES.find(t => t.id === options.type)

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Sparkles className="h-4 w-4 mr-2" />
          Summarize
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Document Summarizer</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Configuration Panel */}
          <div className="space-y-6">
            <div>
              <h4 className="font-medium mb-3">Summary Type</h4>
              <div className="grid grid-cols-1 gap-2">
                {SUMMARY_TYPES.map((type) => (
                  <Card
                    key={type.id}
                    className={`cursor-pointer transition-all ${
                      options.type === type.id
                        ? 'ring-2 ring-primary'
                        : 'hover:border-primary/50'
                    }`}
                    onClick={() => setOptions({ ...options, type: type.id as any })}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{type.icon}</span>
                        <div>
                          <div className="font-medium text-sm">{type.name}</div>
                          <div className="text-xs text-muted-foreground">{type.description}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {options.type === 'custom' && (
              <div className="space-y-2">
                <Label htmlFor="customPrompt">Custom Requirements</Label>
                <Textarea
                  id="customPrompt"
                  placeholder="Describe what you want to focus on in the summary..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  rows={3}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Summary Length: {options.length}/10</Label>
              <Slider
                value={[options.length]}
                onValueChange={(value) => setOptions({ ...options, length: value[0] })}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Brief</span>
                <span>Detailed</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Language</Label>
              <Select
                value={options.language}
                onValueChange={(value) => setOptions({ ...options, language: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Focus Areas (Optional)</Label>
              <div className="flex flex-wrap gap-2">
                {FOCUS_AREAS.map((focus) => (
                  <Badge
                    key={focus}
                    variant={options.focus.includes(focus) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => handleFocusToggle(focus)}
                  >
                    {focus}
                  </Badge>
                ))}
              </div>
            </div>

            <Button
              onClick={handleGenerateSummary}
              disabled={isGenerating}
              className="w-full"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Summary
                </>
              )}
            </Button>
          </div>

          {/* Preview Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Preview</h4>
              {generatedSummary && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handleCopySummary}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleDownloadSummary}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            
            <Card className="min-h-[400px]">
              <CardContent className="p-4">
                {generatedSummary ? (
                  <div className="whitespace-pre-wrap text-sm">
                    {generatedSummary}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <div className="text-center">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Configure your summary options and click "Generate Summary" to see the preview</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
