'use client'

import React, { useState, useEffect } from 'react'
import { FiSearch, FiZap, FiClock, FiArrowRight, FiActivity } from 'react-icons/fi'

interface HistoryEntry {
  id: string
  type: 'issue-resolver' | 'action-executor'
  title: string
  mode?: string
  date: string
}

interface DashboardPageProps {
  onNavigate: (page: 'issue-resolver' | 'action-executor') => void
  userName: string
}

export default function DashboardPage({ onNavigate, userName }: DashboardPageProps) {
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('bizagent_history')
      if (stored) {
        const all: HistoryEntry[] = JSON.parse(stored)
        setRecentHistory(Array.isArray(all) ? all.slice(0, 3) : [])
      }
    } catch {
      // ignore
    }
  }, [])

  const firstName = userName?.split(' ')[0] || 'there'

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-semibold text-foreground tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="text-muted-foreground mt-1">What would you like to accomplish today?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <button
          onClick={() => onNavigate('issue-resolver')}
          className="glass-panel rounded-[0.875rem] p-6 text-left shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-[0.875rem] bg-primary/10 flex items-center justify-center">
              <FiSearch className="w-6 h-6 text-primary" />
            </div>
            <FiArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">Issue Resolver</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Facing a business problem? Upload your data or describe your challenge and let AI analyze, plan, and solve it step by step.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">Data Mode</span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 text-xs font-medium">Strategy Mode</span>
          </div>
        </button>

        <button
          onClick={() => onNavigate('action-executor')}
          className="glass-panel rounded-[0.875rem] p-6 text-left shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-[0.875rem] bg-amber-500/10 flex items-center justify-center">
              <FiZap className="w-6 h-6 text-amber-600" />
            </div>
            <FiArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-amber-600 group-hover:translate-x-1 transition-all" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">Action Executor</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Need help executing business actions? Describe what you need done and AI will break it into tasks, execute, and verify results.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 text-xs font-medium">Execute</span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 text-xs font-medium">Verify</span>
          </div>
        </button>
      </div>

      <div className="glass-panel rounded-[0.875rem] p-6 shadow-md">
        <div className="flex items-center gap-2 mb-4">
          <FiClock className="w-5 h-5 text-muted-foreground" />
          <h3 className="text-base font-semibold text-foreground">Recent Activity</h3>
        </div>
        {recentHistory.length === 0 ? (
          <div className="text-center py-8">
            <FiActivity className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No activity yet. Run your first analysis to see results here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentHistory.map(item => (
              <div key={item.id} className="flex items-center gap-3 p-3 rounded-[0.875rem] bg-secondary/50 hover:bg-secondary transition-colors">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${item.type === 'issue-resolver' ? 'bg-primary/10' : 'bg-amber-500/10'}`}>
                  {item.type === 'issue-resolver' ? (
                    <FiSearch className="w-4 h-4 text-primary" />
                  ) : (
                    <FiZap className="w-4 h-4 text-amber-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.date}</p>
                </div>
                {item.mode && (
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${item.mode === 'Data Mode' ? 'bg-primary/10 text-primary' : 'bg-amber-500/10 text-amber-600'}`}>
                    {item.mode}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 glass-panel rounded-[0.875rem] p-4 shadow-sm">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Powered by AI Agents</h4>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-xs text-secondary-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            Issue Resolver Manager
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-xs text-secondary-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            Action Executor Manager
          </span>
        </div>
      </div>
    </div>
  )
}
