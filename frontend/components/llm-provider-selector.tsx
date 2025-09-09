'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Settings, Zap, Brain, Cpu } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface LLMProvider {
  id: string
  name: string
  models: string[]
  description: string
  pricing: 'free' | 'paid' | 'freemium'
  capabilities: string[]
  icon: React.ReactNode
}

interface LLMSettings {
  provider: string
  model: string
  temperature: number
  maxTokens: number
  topP: number
  streaming: boolean
}

const LLM_PROVIDERS: LLMProvider[] = [
  {
    id: 'groq',
    name: 'Groq',
    models: ['llama3-8b-8192', 'llama3-70b-8192', 'mixtral-8x7b-32768', 'gemma-7b-it'],
    description: 'Ultra-fast inference with free tier - 14,400 requests/day',
    pricing: 'free',
    capabilities: ['text-generation', 'code', 'analysis', 'fast-inference'],
    icon: <Zap className="h-5 w-5" />,
  },
  {
    id: 'ollama',
    name: 'Ollama',
    models: ['llama3.2', 'llama3.1', 'codellama', 'mistral', 'phi3'],
    description: 'Local AI models - completely free, no API keys needed',
    pricing: 'free',
    capabilities: ['text-generation', 'code', 'analysis', 'local-inference'],
    icon: <Cpu className="h-5 w-5" />,
  },
  {
    id: 'openai',
    name: 'OpenAI',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    description: 'Advanced language models with excellent reasoning capabilities',
    pricing: 'paid',
    capabilities: ['text-generation', 'code', 'analysis', 'creative-writing'],
    icon: <Brain className="h-5 w-5" />,
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    models: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307', 'claude-3-opus-20240229'],
    description: 'Constitutional AI with strong safety and reasoning',
    pricing: 'paid',
    capabilities: ['text-generation', 'analysis', 'code', 'safety'],
    icon: <Cpu className="h-5 w-5" />,
  },
  {
    id: 'google',
    name: 'Google',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro'],
    description: 'Multimodal AI with strong performance across tasks',
    pricing: 'freemium',
    capabilities: ['text-generation', 'multimodal', 'code', 'analysis'],
    icon: <Zap className="h-5 w-5" />,
  },
]

interface LLMProviderSelectorProps {
  currentSettings: LLMSettings
  onSettingsChange: (settings: LLMSettings) => void
}

export function LLMProviderSelector({
  currentSettings,
  onSettingsChange,
}: LLMProviderSelectorProps) {
  const { toast } = useToast()
  const [settings, setSettings] = useState<LLMSettings>(currentSettings)

  const selectedProvider = LLM_PROVIDERS.find(p => p.id === settings.provider)

  const handleProviderChange = (providerId: string) => {
    const provider = LLM_PROVIDERS.find(p => p.id === providerId)
    if (provider) {
      const newSettings = {
        ...settings,
        provider: providerId,
        model: provider.models[0], // Default to first model
      }
      setSettings(newSettings)
    }
  }

  const handleModelChange = (model: string) => {
    const newSettings = { ...settings, model }
    setSettings(newSettings)
  }

  const handleTemperatureChange = (value: number[]) => {
    const newSettings = { ...settings, temperature: value[0] }
    setSettings(newSettings)
  }

  const handleMaxTokensChange = (value: number[]) => {
    const newSettings = { ...settings, maxTokens: value[0] }
    setSettings(newSettings)
  }

  const handleTopPChange = (value: number[]) => {
    const newSettings = { ...settings, topP: value[0] }
    setSettings(newSettings)
  }

  const handleStreamingChange = (streaming: boolean) => {
    const newSettings = { ...settings, streaming }
    setSettings(newSettings)
  }

  const handleSave = () => {
    onSettingsChange(settings)
    toast({
      title: 'Settings saved',
      description: `LLM provider updated to ${selectedProvider?.name}`,
    })
  }

  const handleReset = () => {
    const defaultSettings: LLMSettings = {
      provider: 'openai',
      model: 'gpt-4o-mini',
      temperature: 0.7,
      maxTokens: 2048,
      topP: 1.0,
      streaming: true,
    }
    setSettings(defaultSettings)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          <h3 className="text-lg font-semibold">LLM Provider Settings</h3>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            Reset to Default
          </Button>
          <Button onClick={handleSave}>
            Save Settings
          </Button>
        </div>
      </div>

      {/* Provider Selection */}
      <div className="grid gap-4 md:grid-cols-3">
        {LLM_PROVIDERS.map((provider) => (
          <Card
            key={provider.id}
            className={`cursor-pointer transition-all hover:shadow-md ${
              settings.provider === provider.id
                ? 'ring-2 ring-primary'
                : 'hover:border-primary/50'
            }`}
            onClick={() => handleProviderChange(provider.id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {provider.icon}
                  <CardTitle className="text-base">{provider.name}</CardTitle>
                </div>
                <Badge
                  variant={
                    provider.pricing === 'free'
                      ? 'secondary'
                      : provider.pricing === 'freemium'
                      ? 'default'
                      : 'outline'
                  }
                >
                  {provider.pricing}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                {provider.description}
              </p>
              <div className="flex flex-wrap gap-1">
                {provider.capabilities.map((capability) => (
                  <Badge key={capability} variant="outline" className="text-xs">
                    {capability}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Model Selection */}
      {selectedProvider && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Select value={settings.model} onValueChange={handleModelChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select a model" />
              </SelectTrigger>
              <SelectContent>
                {selectedProvider.models.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Advanced Settings */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Temperature: {settings.temperature}</Label>
              <Slider
                value={[settings.temperature]}
                onValueChange={handleTemperatureChange}
                max={2}
                min={0}
                step={0.1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Controls randomness. Lower = more focused, Higher = more creative
              </p>
            </div>

            <div className="space-y-2">
              <Label>Max Tokens: {settings.maxTokens}</Label>
              <Slider
                value={[settings.maxTokens]}
                onValueChange={handleMaxTokensChange}
                max={4096}
                min={256}
                step={256}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Maximum length of the response
              </p>
            </div>

            <div className="space-y-2">
              <Label>Top P: {settings.topP}</Label>
              <Slider
                value={[settings.topP]}
                onValueChange={handleTopPChange}
                max={1}
                min={0}
                step={0.1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Controls diversity via nucleus sampling
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="streaming">Streaming</Label>
                <Switch
                  id="streaming"
                  checked={settings.streaming}
                  onCheckedChange={handleStreamingChange}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Stream responses in real-time
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
