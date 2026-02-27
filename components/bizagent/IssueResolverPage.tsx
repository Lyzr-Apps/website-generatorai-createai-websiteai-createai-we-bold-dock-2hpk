'use client'

import React, { useState, useRef, useCallback } from 'react'
import { FiUploadCloud, FiX, FiMic, FiMicOff, FiFile, FiCheckCircle, FiAlertCircle, FiClock as FiClockIcon, FiChevronDown } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts'

const AGENT_ID = '69a188f4c9b0fb4e32c2e72a'
const CHART_COLORS = ['hsl(160, 85%, 35%)', 'hsl(45, 95%, 50%)', 'hsl(280, 65%, 55%)', 'hsl(200, 70%, 50%)', 'hsl(340, 75%, 55%)']

const languageMap: Record<string, string> = {
  English: 'en-US', Telugu: 'te-IN', Hindi: 'hi-IN',
  Tamil: 'ta-IN', Kannada: 'kn-IN', Malayalam: 'ml-IN', Bengali: 'bn-IN'
}

interface PlannerStep { step_number: number; title: string; description: string; priority: string }
interface Insight { title: string; description: string; chart_type: string; chart_data: { label: string; value: number }[] }
interface Action { action_name: string; description: string; items_processed: number; status: string; details: string }
interface Verification { section: string; status: string; findings: string; recommendation: string }

interface IssueResolverData {
  mode?: string
  planner_output?: { plan_title?: string; steps?: PlannerStep[]; summary?: string }
  analyst_output?: { insights?: Insight[]; overall_summary?: string }
  execution_output?: { execution_summary?: string; actions?: Action[]; total_actions?: number; completed_count?: number; pending_count?: number; failed_count?: number }
  critic_output?: { overall_status?: string; quality_score?: number; verifications?: Verification[]; mode_check?: string; retry_needed?: boolean; summary?: string }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInlineText(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInlineText(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInlineText(line)}</p>
      })}
    </div>
  )
}

function formatInlineText(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function StatusIcon({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'verified' || s === 'passed') return <FiCheckCircle className="w-4 h-4 text-green-600" />
  if (s === 'failed' || s === 'error') return <FiAlertCircle className="w-4 h-4 text-destructive" />
  return <FiClockIcon className="w-4 h-4 text-amber-500" />
}

function statusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'verified' || s === 'passed' || s === 'high') return 'bg-green-100 text-green-700 border-green-200'
  if (s === 'failed' || s === 'error' || s === 'critical') return 'bg-red-100 text-red-700 border-red-200'
  return 'bg-amber-100 text-amber-700 border-amber-200'
}

function priorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return 'bg-red-100 text-red-700'
  if (p === 'medium') return 'bg-amber-100 text-amber-700'
  return 'bg-blue-100 text-blue-700'
}

function InsightChart({ insight }: { insight: Insight }) {
  const chartData = Array.isArray(insight?.chart_data) ? insight.chart_data : []
  if (chartData.length === 0 || insight?.chart_type === 'none') return null

  if (insight.chart_type === 'bar') {
    return (
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(160, 28%, 88%)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    )
  }
  if (insight.chart_type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(160, 28%, 88%)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ fill: CHART_COLORS[0] }} />
        </LineChart>
      </ResponsiveContainer>
    )
  }
  if (insight.chart_type === 'pie') {
    return (
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={90} label>
            {chartData.map((_, idx) => (
              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    )
  }
  return null
}

interface IssueResolverPageProps {
  onHistoryAdd: (entry: { id: string; type: 'issue-resolver'; title: string; mode: string; date: string; data: IssueResolverData }) => void
}

export default function IssueResolverPage({ onHistoryAdd }: IssueResolverPageProps) {
  const [problemText, setProblemText] = useState('')
  const [language, setLanguage] = useState('English')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadedAssets, setUploadedAssets] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<IssueResolverData | null>(null)
  const [activeAgent, setActiveAgent] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)

  const mode = uploadedFile ? 'Data Mode' : 'Strategy Mode'

  const handleFileUpload = useCallback(async (file: File) => {
    setIsUploading(true)
    setError('')
    try {
      const res = await uploadFiles(file)
      if (res.success && res.asset_ids.length > 0) {
        setUploadedFile(file)
        setUploadedAssets(res.asset_ids)
      } else {
        setError('File upload failed. Please try again.')
      }
    } catch {
      setError('File upload failed. Please try again.')
    }
    setIsUploading(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFileUpload(file)
  }, [handleFileUpload])

  const removeFile = () => {
    setUploadedFile(null)
    setUploadedAssets([])
  }

  const startVoiceInput = () => {
    setVoiceError('')
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceError('Speech recognition not supported in this browser')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = languageMap[language] || 'en-US'
    recognition.interimResults = false
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      setProblemText(prev => (prev ? prev + ' ' : '') + transcript)
    }
    recognition.onerror = (event: any) => setVoiceError('Voice input error: ' + event.error)
    recognition.onend = () => setIsRecording(false)
    recognition.start()
    recognitionRef.current = recognition
    setIsRecording(true)
  }

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsRecording(false)
  }

  const handleAnalyze = async () => {
    if (!problemText.trim()) {
      setError('Please describe your business problem')
      return
    }
    setError('')
    setLoading(true)
    setResult(null)
    setActiveAgent(AGENT_ID)

    const message = `Mode: ${mode}\nLanguage: ${language}\nProblem: ${problemText.trim()}\n${uploadedFile ? 'Dataset uploaded - Data Mode' : 'No dataset uploaded - Strategy Mode'}`
    const options = uploadedAssets.length > 0 ? { assets: uploadedAssets } : undefined

    try {
      const res = await callAIAgent(message, AGENT_ID, options)
      if (res.success) {
        const data = res?.response?.result as IssueResolverData
        setResult(data ?? {})
        const title = data?.planner_output?.plan_title || problemText.slice(0, 60)
        onHistoryAdd({
          id: Date.now().toString(),
          type: 'issue-resolver',
          title,
          mode: data?.mode || mode,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          data: data ?? {}
        })
      } else {
        setError(res?.error || 'Analysis failed. Please try again.')
      }
    } catch {
      setError('An error occurred. Please try again.')
    }
    setLoading(false)
    setActiveAgent('')
  }

  const steps = Array.isArray(result?.planner_output?.steps) ? result.planner_output.steps : []
  const insights = Array.isArray(result?.analyst_output?.insights) ? result.analyst_output.insights : []
  const actions = Array.isArray(result?.execution_output?.actions) ? result.execution_output.actions : []
  const verifications = Array.isArray(result?.critic_output?.verifications) ? result.critic_output.verifications : []
  const totalActions = result?.execution_output?.total_actions ?? 0
  const completedCount = result?.execution_output?.completed_count ?? 0
  const qualityScore = result?.critic_output?.quality_score ?? 0
  const execProgress = totalActions > 0 ? Math.round((completedCount / totalActions) * 100) : 0

  return (
    <div className="p-4 md:p-6 lg:p-8 h-full">
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-semibold text-foreground tracking-tight">Issue Resolver</h1>
        <p className="text-sm text-muted-foreground mt-1">Analyze business problems with AI-powered planning, analysis, execution, and verification</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left panel - Inputs */}
        <div className="w-full lg:w-[40%] space-y-5">
          {/* Mode indicator */}
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${mode === 'Data Mode' ? 'bg-primary/10 text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
            <span className={`w-2 h-2 rounded-full ${mode === 'Data Mode' ? 'bg-primary' : 'bg-amber-500'}`} />
            {mode} Active
          </div>

          {/* File upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Upload Dataset (CSV, Excel, PDF)</Label>
            {uploadedFile ? (
              <div className="glass-panel rounded-[0.875rem] p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-[0.875rem] bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FiFile className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{uploadedFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(uploadedFile.size / 1024).toFixed(1)} KB</p>
                </div>
                <Button variant="ghost" size="icon" onClick={removeFile} className="flex-shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive">
                  <FiX className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => fileInputRef.current?.click()}
                className="glass-panel rounded-[0.875rem] p-6 text-center cursor-pointer border-2 border-dashed border-border hover:border-primary/40 transition-colors"
              >
                {isUploading ? (
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                    <p className="text-sm text-muted-foreground">Uploading...</p>
                  </div>
                ) : (
                  <>
                    <FiUploadCloud className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Drag & drop or click to upload</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">CSV, Excel, PDF supported</p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileUpload(f)
                  }}
                />
              </div>
            )}
          </div>

          {/* Problem description */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Describe Your Business Problem</Label>
            <div className="relative">
              <Textarea
                placeholder="Describe your business problem in detail. For example: Our customer retention has dropped 15% this quarter and we need to identify root causes and develop a recovery plan..."
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                className="min-h-[140px] pr-12 resize-none"
              />
              <button
                type="button"
                onClick={isRecording ? stopVoiceInput : startVoiceInput}
                className={`absolute right-3 bottom-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isRecording ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80'}`}
                title={isRecording ? 'Stop recording' : 'Voice input'}
              >
                {isRecording ? <FiMicOff className="w-4 h-4" /> : <FiMic className="w-4 h-4" />}
              </button>
            </div>
            {voiceError && <p className="text-xs text-destructive">{voiceError}</p>}
          </div>

          {/* Language */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(languageMap).map(lang => (
                  <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 rounded-[0.875rem] bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-start gap-2">
              <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* CTA */}
          <Button onClick={handleAnalyze} disabled={loading || !problemText.trim()} className="w-full h-11 text-sm font-medium">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                Analyzing...
              </span>
            ) : (
              'Analyze & Solve'
            )}
          </Button>

          {/* Agent status */}
          {activeAgent && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Issue Resolver Manager is working...
            </div>
          )}
        </div>

        {/* Right panel - Output */}
        <div className="w-full lg:w-[60%]">
          <ScrollArea className="h-[calc(100vh-180px)]">
            {loading && !result ? (
              <div className="space-y-4">
                {['Planning', 'Analyzing', 'Executing', 'Verifying'].map(label => (
                  <div key={label} className="glass-panel rounded-[0.875rem] p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <Skeleton className="h-5 w-5 rounded-full" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : result ? (
              <Accordion type="multiple" defaultValue={['plan', 'analysis', 'execution', 'verification']} className="space-y-3">
                {/* Plan Section */}
                <AccordionItem value="plan" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <FiCheckCircle className="w-5 h-5 text-primary" />
                      <span className="font-semibold text-sm">Plan</span>
                      {result?.planner_output?.plan_title && (
                        <span className="text-xs text-muted-foreground font-normal ml-2 hidden sm:inline">- {result.planner_output.plan_title}</span>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5">
                    {result?.planner_output?.plan_title && (
                      <h3 className="font-semibold text-base mb-3 text-foreground">{result.planner_output.plan_title}</h3>
                    )}
                    {steps.length > 0 ? (
                      <div className="space-y-3">
                        {steps.map((step, idx) => (
                          <div key={idx} className="flex gap-3 p-3 rounded-[0.875rem] bg-secondary/50">
                            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center">
                              {step.step_number ?? idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm text-foreground">{step.title ?? 'Step'}</span>
                                {step.priority && (
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${priorityColor(step.priority)}`}>
                                    {step.priority}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">{step.description ?? ''}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No planning steps available.</p>
                    )}
                    {result?.planner_output?.summary && (
                      <div className="mt-4 p-3 rounded-[0.875rem] bg-primary/5 border border-primary/10">
                        <p className="text-sm text-foreground">{renderMarkdown(result.planner_output.summary)}</p>
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Analysis Section */}
                <AccordionItem value="analysis" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <FiCheckCircle className="w-5 h-5 text-primary" />
                      <span className="font-semibold text-sm">Analysis</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5">
                    {(result?.mode ?? mode) === 'Strategy Mode' && !uploadedFile && (
                      <div className="mb-4 p-3 rounded-[0.875rem] bg-amber-50 border border-amber-200 text-amber-700 text-sm flex items-start gap-2">
                        <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>Dataset required for visual charts. Proceeding in Strategy Mode with conceptual insights.</span>
                      </div>
                    )}
                    {insights.length > 0 ? (
                      <div className="space-y-5">
                        {insights.map((insight, idx) => (
                          <div key={idx} className="p-4 rounded-[0.875rem] bg-secondary/30">
                            <h4 className="font-semibold text-sm mb-2 text-foreground">{insight.title ?? 'Insight'}</h4>
                            <div className="text-sm text-muted-foreground mb-3">{renderMarkdown(insight.description ?? '')}</div>
                            <InsightChart insight={insight} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No insights available.</p>
                    )}
                    {result?.analyst_output?.overall_summary && (
                      <div className="mt-4 p-3 rounded-[0.875rem] bg-primary/5 border border-primary/10">
                        <div className="text-sm text-foreground">{renderMarkdown(result.analyst_output.overall_summary)}</div>
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Execution Section */}
                <AccordionItem value="execution" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <FiCheckCircle className="w-5 h-5 text-primary" />
                      <span className="font-semibold text-sm">Execution</span>
                      {totalActions > 0 && (
                        <span className="text-xs text-muted-foreground font-normal ml-2">{completedCount}/{totalActions} completed</span>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5">
                    {result?.execution_output?.execution_summary && (
                      <div className="text-sm text-muted-foreground mb-4">{renderMarkdown(result.execution_output.execution_summary)}</div>
                    )}
                    {totalActions > 0 && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                          <span>Progress</span>
                          <span>{execProgress}%</span>
                        </div>
                        <Progress value={execProgress} className="h-2" />
                        <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Completed: {completedCount}</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Pending: {result?.execution_output?.pending_count ?? 0}</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Failed: {result?.execution_output?.failed_count ?? 0}</span>
                        </div>
                      </div>
                    )}
                    {actions.length > 0 ? (
                      <div className="space-y-3">
                        {actions.map((action, idx) => (
                          <div key={idx} className="p-3 rounded-[0.875rem] bg-secondary/30 flex items-start gap-3">
                            <StatusIcon status={action.status ?? ''} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium text-sm text-foreground">{action.action_name ?? 'Action'}</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(action.status ?? '')}`}>
                                  {action.status ?? 'pending'}
                                </span>
                                {(action.items_processed ?? 0) > 0 && (
                                  <span className="text-xs text-muted-foreground">{action.items_processed} items</span>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">{action.description ?? ''}</p>
                              {action.details && <p className="text-xs text-muted-foreground mt-1">{action.details}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No execution actions available.</p>
                    )}
                  </AccordionContent>
                </AccordionItem>

                {/* Verification Section */}
                <AccordionItem value="verification" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline">
                    <div className="flex items-center gap-3">
                      <FiCheckCircle className="w-5 h-5 text-primary" />
                      <span className="font-semibold text-sm">Verification</span>
                      {qualityScore > 0 && (
                        <span className="text-xs font-medium text-primary ml-2">Score: {qualityScore}/100</span>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5">
                    {qualityScore > 0 && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                          <span>Quality Score</span>
                          <span className="font-semibold text-primary">{qualityScore}/100</span>
                        </div>
                        <Progress value={qualityScore} className="h-2.5" />
                      </div>
                    )}
                    {result?.critic_output?.overall_status && (
                      <div className="mb-3 flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">Status:</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(result.critic_output.overall_status)}`}>
                          {result.critic_output.overall_status}
                        </span>
                      </div>
                    )}
                    {result?.critic_output?.mode_check && (
                      <p className="text-sm text-muted-foreground mb-3">{result.critic_output.mode_check}</p>
                    )}
                    {verifications.length > 0 ? (
                      <div className="space-y-3">
                        {verifications.map((v, idx) => (
                          <div key={idx} className="p-3 rounded-[0.875rem] bg-secondary/30 flex items-start gap-3">
                            <StatusIcon status={v.status ?? ''} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm text-foreground">{v.section ?? 'Section'}</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(v.status ?? '')}`}>
                                  {v.status ?? ''}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground">{v.findings ?? ''}</p>
                              {v.recommendation && (
                                <p className="text-xs text-primary mt-1">{v.recommendation}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No verifications available.</p>
                    )}
                    {result?.critic_output?.summary && (
                      <div className="mt-4 p-3 rounded-[0.875rem] bg-primary/5 border border-primary/10">
                        <div className="text-sm text-foreground">{renderMarkdown(result.critic_output.summary)}</div>
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ) : (
              <div className="glass-panel rounded-[0.875rem] p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <FiChevronDown className="w-8 h-8 text-primary/40" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Ready to Analyze</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Describe your business problem and optionally upload data. AI will plan, analyze, execute, and verify solutions.
                </p>
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
