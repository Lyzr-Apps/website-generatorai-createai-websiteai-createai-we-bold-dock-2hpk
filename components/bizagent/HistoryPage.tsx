'use client'

import React, { useState, useMemo } from 'react'
import { FiSearch, FiZap, FiClock, FiFilter, FiCheckCircle, FiAlertCircle } from 'react-icons/fi'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
interface HistoryEntry {
  id: string
  type: 'issue-resolver' | 'action-executor'
  title: string
  mode?: string
  date: string
  data?: any
}

interface HistoryPageProps {
  history: HistoryEntry[]
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

function StatusIcon({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'verified' || s === 'passed') return <FiCheckCircle className="w-3.5 h-3.5 text-green-600" />
  if (s === 'failed' || s === 'error') return <FiAlertCircle className="w-3.5 h-3.5 text-destructive" />
  return <FiClock className="w-3.5 h-3.5 text-amber-500" />
}

export default function HistoryPage({ history }: HistoryPageProps) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null)

  const filteredHistory = useMemo(() => {
    const items = Array.isArray(history) ? history : []
    return items.filter(item => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      if (search && !(item.title ?? '').toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [history, search, typeFilter])

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-semibold text-foreground tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground mt-1">View and review your past analyses and actions</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search history..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <FiFilter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="issue-resolver">Issue Resolver</SelectItem>
            <SelectItem value="action-executor">Action Executor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* History list */}
      <ScrollArea className="h-[calc(100vh-280px)]">
        {filteredHistory.length === 0 ? (
          <div className="glass-panel rounded-[0.875rem] p-8 text-center">
            <FiClock className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <h3 className="font-semibold text-foreground mb-2">
              {(Array.isArray(history) ? history : []).length === 0 ? 'No history yet' : 'No results found'}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {(Array.isArray(history) ? history : []).length === 0
                ? 'Run your first analysis or action to see results here.'
                : 'Try adjusting your search or filter criteria.'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHistory.map(entry => (
              <button
                key={entry.id}
                onClick={() => setSelectedEntry(entry)}
                className="glass-panel rounded-[0.875rem] p-5 text-left hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${entry.type === 'issue-resolver' ? 'bg-primary/10' : 'bg-amber-500/10'}`}>
                    {entry.type === 'issue-resolver' ? (
                      <FiSearch className="w-4 h-4 text-primary" />
                    ) : (
                      <FiZap className="w-4 h-4 text-amber-600" />
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{entry.date}</span>
                </div>
                <h3 className="font-medium text-sm text-foreground mb-2 line-clamp-2">{entry.title ?? 'Untitled'}</h3>
                <div className="flex gap-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${entry.type === 'issue-resolver' ? 'bg-primary/10 text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
                    {entry.type === 'issue-resolver' ? 'Issue Resolver' : 'Action Executor'}
                  </span>
                  {entry.mode && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${entry.mode === 'Data Mode' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                      {entry.mode}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Detail dialog */}
      <Dialog open={!!selectedEntry} onOpenChange={(open) => { if (!open) setSelectedEntry(null) }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg">{selectedEntry?.title ?? 'Details'}</DialogTitle>
            <DialogDescription className="flex gap-2 items-center mt-1">
              <span className={`text-xs px-2 py-0.5 rounded-full ${selectedEntry?.type === 'issue-resolver' ? 'bg-primary/10 text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
                {selectedEntry?.type === 'issue-resolver' ? 'Issue Resolver' : 'Action Executor'}
              </span>
              {selectedEntry?.mode && (
                <span className="text-xs text-muted-foreground">{selectedEntry.mode}</span>
              )}
              <span className="text-xs text-muted-foreground">{selectedEntry?.date}</span>
            </DialogDescription>
          </DialogHeader>

          {selectedEntry?.type === 'issue-resolver' && selectedEntry?.data && (
            <div className="space-y-4 mt-4">
              {selectedEntry.data?.planner_output?.plan_title && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2">Plan: {selectedEntry.data.planner_output.plan_title}</h4>
                  {Array.isArray(selectedEntry.data?.planner_output?.steps) && selectedEntry.data.planner_output.steps.map((step: any, idx: number) => (
                    <div key={idx} className="flex gap-2 items-start mb-2 text-sm text-muted-foreground">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center flex-shrink-0">{step?.step_number ?? idx + 1}</span>
                      <span><strong className="text-foreground">{step?.title ?? ''}</strong>: {step?.description ?? ''}</span>
                    </div>
                  ))}
                </div>
              )}
              {selectedEntry.data?.analyst_output?.overall_summary && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">Analysis Summary</h4>
                  <div className="text-sm text-muted-foreground">{renderMarkdown(selectedEntry.data.analyst_output.overall_summary)}</div>
                </div>
              )}
              {selectedEntry.data?.execution_output?.execution_summary && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">Execution Summary</h4>
                  <div className="text-sm text-muted-foreground">{renderMarkdown(selectedEntry.data.execution_output.execution_summary)}</div>
                </div>
              )}
              {selectedEntry.data?.critic_output && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">
                    Verification {selectedEntry.data.critic_output?.quality_score ? `(Score: ${selectedEntry.data.critic_output.quality_score}/100)` : ''}
                  </h4>
                  <div className="text-sm text-muted-foreground">{renderMarkdown(selectedEntry.data.critic_output?.summary ?? '')}</div>
                </div>
              )}
            </div>
          )}

          {selectedEntry?.type === 'action-executor' && selectedEntry?.data && (
            <div className="space-y-4 mt-4">
              {selectedEntry.data?.execution_result?.execution_summary && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">Execution Summary</h4>
                  <div className="text-sm text-muted-foreground">{renderMarkdown(selectedEntry.data.execution_result.execution_summary)}</div>
                </div>
              )}
              {Array.isArray(selectedEntry.data?.execution_result?.sub_tasks) && selectedEntry.data.execution_result.sub_tasks.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2">Sub-Tasks</h4>
                  {selectedEntry.data.execution_result.sub_tasks.map((task: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-2 mb-2 text-sm">
                      <StatusIcon status={task?.status ?? ''} />
                      <span className="text-muted-foreground"><strong className="text-foreground">{task?.task_name ?? ''}</strong>: {task?.description ?? ''}</span>
                    </div>
                  ))}
                </div>
              )}
              {selectedEntry.data?.verification_result?.overall_assessment && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">Verification Assessment</h4>
                  <div className="text-sm text-muted-foreground">{renderMarkdown(selectedEntry.data.verification_result.overall_assessment)}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
