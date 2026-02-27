'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { FiUploadCloud, FiX, FiFile, FiCheckCircle, FiAlertCircle, FiClock, FiZap } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'

const AGENT_ID = '69a188f5db8e0879c3c8f36e'

interface SubTask { task_name: string; description: string; items_processed: number; status: string; details: string }
interface TaskReview { task_name: string; status: string; findings: string; recommendation: string }

interface ActionExecutorData {
  action_title?: string
  execution_result?: {
    execution_summary?: string
    sub_tasks?: SubTask[]
    total_tasks?: number
    completed_count?: number
    failed_count?: number
  }
  verification_result?: {
    verification_status?: string
    tasks_verified?: number
    tasks_passed?: number
    tasks_failed?: number
    task_reviews?: TaskReview[]
    overall_assessment?: string
    requires_retry?: boolean
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

function StatusIcon({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'passed' || s === 'verified') return <FiCheckCircle className="w-4 h-4 text-green-600" />
  if (s === 'failed' || s === 'error') return <FiAlertCircle className="w-4 h-4 text-destructive" />
  return <FiClock className="w-4 h-4 text-amber-500" />
}

function statusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'passed' || s === 'verified') return 'bg-green-100 text-green-700 border-green-200'
  if (s === 'failed' || s === 'error') return 'bg-red-100 text-red-700 border-red-200'
  return 'bg-amber-100 text-amber-700 border-amber-200'
}

const PLACEHOLDER_EXAMPLES = [
  'Send promotional emails to our top 50 customers...',
  'Generate a monthly financial report for Q4...',
  'Organize customer support tickets by priority...',
  'Create a social media content calendar for next month...',
  'Audit our inventory and flag items below threshold...'
]

interface ActionExecutorPageProps {
  onHistoryAdd: (entry: { id: string; type: 'action-executor'; title: string; date: string; data: ActionExecutorData }) => void
}

export default function ActionExecutorPage({ onHistoryAdd }: ActionExecutorPageProps) {
  const [actionText, setActionText] = useState('')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadedAssets, setUploadedAssets] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ActionExecutorData | null>(null)
  const [activeAgent, setActiveAgent] = useState('')
  const [placeholderIdx, setPlaceholderIdx] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx(prev => (prev + 1) % PLACEHOLDER_EXAMPLES.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  const handleFileUpload = useCallback(async (file: File) => {
    setIsUploading(true)
    setError('')
    try {
      const res = await uploadFiles(file)
      if (res.success && res.asset_ids.length > 0) {
        setUploadedFile(file)
        setUploadedAssets(res.asset_ids)
      } else {
        setError('File upload failed.')
      }
    } catch {
      setError('File upload failed.')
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

  const handleExecute = async () => {
    if (!actionText.trim()) {
      setError('Please describe the action you want to execute')
      return
    }
    setError('')
    setLoading(true)
    setResult(null)
    setActiveAgent(AGENT_ID)

    const message = `Action Request: ${actionText.trim()}${uploadedFile ? '\nDataset uploaded for reference.' : ''}`
    const options = uploadedAssets.length > 0 ? { assets: uploadedAssets } : undefined

    try {
      const res = await callAIAgent(message, AGENT_ID, options)
      if (res.success) {
        const data = res?.response?.result as ActionExecutorData
        setResult(data ?? {})
        const title = data?.action_title || actionText.slice(0, 60)
        onHistoryAdd({
          id: Date.now().toString(),
          type: 'action-executor',
          title,
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          data: data ?? {}
        })
      } else {
        setError(res?.error || 'Execution failed. Please try again.')
      }
    } catch {
      setError('An error occurred. Please try again.')
    }
    setLoading(false)
    setActiveAgent('')
  }

  const subTasks = Array.isArray(result?.execution_result?.sub_tasks) ? result.execution_result.sub_tasks : []
  const taskReviews = Array.isArray(result?.verification_result?.task_reviews) ? result.verification_result.task_reviews : []
  const totalTasks = result?.execution_result?.total_tasks ?? 0
  const completedCount = result?.execution_result?.completed_count ?? 0
  const execProgress = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0

  return (
    <div className="p-4 md:p-6 lg:p-8 h-full">
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-semibold text-foreground tracking-tight">Action Executor</h1>
        <p className="text-sm text-muted-foreground mt-1">Execute business actions with AI-powered task breakdown and verification</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left panel - Inputs */}
        <div className="w-full lg:w-[40%] space-y-5">
          {/* File upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Attach File (Optional)</Label>
            {uploadedFile ? (
              <div className="glass-panel rounded-[0.875rem] p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-[0.875rem] bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                  <FiFile className="w-5 h-5 text-amber-600" />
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
                className="glass-panel rounded-[0.875rem] p-6 text-center cursor-pointer border-2 border-dashed border-border hover:border-amber-400/40 transition-colors"
              >
                {isUploading ? (
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin mx-auto" />
                    <p className="text-sm text-muted-foreground">Uploading...</p>
                  </div>
                ) : (
                  <>
                    <FiUploadCloud className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Drag & drop or click to upload</p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleFileUpload(f)
                  }}
                />
              </div>
            )}
          </div>

          {/* Action description */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Describe Your Action Request</Label>
            <Textarea
              placeholder={PLACEHOLDER_EXAMPLES[placeholderIdx]}
              value={actionText}
              onChange={(e) => setActionText(e.target.value)}
              className="min-h-[160px] resize-none"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="p-3 rounded-[0.875rem] bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-start gap-2">
              <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* CTA */}
          <Button onClick={handleExecute} disabled={loading || !actionText.trim()} className="w-full h-11 text-sm font-medium bg-amber-500 hover:bg-amber-600 text-white">
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Executing...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <FiZap className="w-4 h-4" />
                Execute Action
              </span>
            )}
          </Button>

          {/* Agent status */}
          {activeAgent && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Action Executor Manager is working...
            </div>
          )}
        </div>

        {/* Right panel - Output */}
        <div className="w-full lg:w-[60%]">
          <ScrollArea className="h-[calc(100vh-180px)]">
            {loading && !result ? (
              <div className="space-y-4">
                {['Executing Tasks', 'Verifying Results'].map(label => (
                  <div key={label} className="glass-panel rounded-[0.875rem] p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <Skeleton className="h-5 w-5 rounded-full" />
                      <Skeleton className="h-5 w-32" />
                    </div>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : result ? (
              <div className="space-y-3">
                {/* Title */}
                {result?.action_title && (
                  <div className="glass-panel rounded-[0.875rem] p-5">
                    <h2 className="font-semibold text-lg text-foreground">{result.action_title}</h2>
                  </div>
                )}

                <Accordion type="multiple" defaultValue={['execution', 'verification']} className="space-y-3">
                  {/* Execution Results */}
                  <AccordionItem value="execution" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-3">
                        <FiZap className="w-5 h-5 text-amber-500" />
                        <span className="font-semibold text-sm">Execution Results</span>
                        {totalTasks > 0 && (
                          <span className="text-xs text-muted-foreground font-normal ml-2">{completedCount}/{totalTasks} tasks</span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5">
                      {result?.execution_result?.execution_summary && (
                        <div className="text-sm text-muted-foreground mb-4">{renderMarkdown(result.execution_result.execution_summary)}</div>
                      )}
                      {totalTasks > 0 && (
                        <div className="mb-4">
                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                            <span>Task Progress</span>
                            <span>{execProgress}%</span>
                          </div>
                          <Progress value={execProgress} className="h-2" />
                          <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Completed: {completedCount}</span>
                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Failed: {result?.execution_result?.failed_count ?? 0}</span>
                          </div>
                        </div>
                      )}
                      {subTasks.length > 0 ? (
                        <div className="space-y-3">
                          {subTasks.map((task, idx) => (
                            <div key={idx} className="p-3 rounded-[0.875rem] bg-secondary/30 flex items-start gap-3">
                              <StatusIcon status={task.status ?? ''} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <span className="font-medium text-sm text-foreground">{task.task_name ?? 'Task'}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(task.status ?? '')}`}>
                                    {task.status ?? 'pending'}
                                  </span>
                                  {(task.items_processed ?? 0) > 0 && (
                                    <span className="text-xs text-muted-foreground">{task.items_processed} items</span>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">{task.description ?? ''}</p>
                                {task.details && <p className="text-xs text-muted-foreground mt-1">{task.details}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No sub-tasks available.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  {/* Verification */}
                  <AccordionItem value="verification" className="glass-panel rounded-[0.875rem] border-0 overflow-hidden">
                    <AccordionTrigger className="px-5 py-4 hover:no-underline">
                      <div className="flex items-center gap-3">
                        <FiCheckCircle className="w-5 h-5 text-green-600" />
                        <span className="font-semibold text-sm">Verification</span>
                        {result?.verification_result?.verification_status && (
                          <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(result.verification_result.verification_status)}`}>
                            {result.verification_result.verification_status}
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5">
                      {(result?.verification_result?.tasks_verified ?? 0) > 0 && (
                        <div className="mb-4 flex gap-4 text-xs text-muted-foreground">
                          <span>Verified: {result?.verification_result?.tasks_verified ?? 0}</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Passed: {result?.verification_result?.tasks_passed ?? 0}</span>
                          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Failed: {result?.verification_result?.tasks_failed ?? 0}</span>
                        </div>
                      )}
                      {taskReviews.length > 0 ? (
                        <div className="space-y-3">
                          {taskReviews.map((review, idx) => (
                            <div key={idx} className="p-3 rounded-[0.875rem] bg-secondary/30 flex items-start gap-3">
                              <StatusIcon status={review.status ?? ''} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-sm text-foreground">{review.task_name ?? 'Task'}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor(review.status ?? '')}`}>
                                    {review.status ?? ''}
                                  </span>
                                </div>
                                <p className="text-sm text-muted-foreground">{review.findings ?? ''}</p>
                                {review.recommendation && (
                                  <p className="text-xs text-primary mt-1">{review.recommendation}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No task reviews available.</p>
                      )}
                      {result?.verification_result?.overall_assessment && (
                        <div className="mt-4 p-3 rounded-[0.875rem] bg-primary/5 border border-primary/10">
                          <div className="text-sm text-foreground">{renderMarkdown(result.verification_result.overall_assessment)}</div>
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            ) : (
              <div className="glass-panel rounded-[0.875rem] p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                  <FiZap className="w-8 h-8 text-amber-500/40" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">Ready to Execute</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  Describe your business action and AI will break it into tasks, execute them, and verify the results.
                </p>
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
