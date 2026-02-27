'use client'

import React, { useState, useEffect, useCallback } from 'react'
import AuthPage from '@/components/bizagent/AuthPage'
import Sidebar from '@/components/bizagent/Sidebar'
import type { PageName } from '@/components/bizagent/Sidebar'
import DashboardPage from '@/components/bizagent/DashboardPage'
import IssueResolverPage from '@/components/bizagent/IssueResolverPage'
import ActionExecutorPage from '@/components/bizagent/ActionExecutorPage'
import HistoryPage from '@/components/bizagent/HistoryPage'
import ProfilePage from '@/components/bizagent/ProfilePage'

interface UserData {
  name: string
  email: string
  phone: string
  business: string
}

interface HistoryEntry {
  id: string
  type: 'issue-resolver' | 'action-executor'
  title: string
  mode?: string
  date: string
  data?: any
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<UserData | null>(null)
  const [currentPage, setCurrentPage] = useState<PageName>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const storedUser = localStorage.getItem('bizagent_user')
      if (storedUser) {
        const parsed = JSON.parse(storedUser)
        if (parsed?.email) {
          setUser(parsed)
          setIsAuthenticated(true)
        }
      }
      const storedHistory = localStorage.getItem('bizagent_history')
      if (storedHistory) {
        const parsed = JSON.parse(storedHistory)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  const handleLogin = useCallback((userData: UserData) => {
    setUser(userData)
    setIsAuthenticated(true)
    localStorage.setItem('bizagent_user', JSON.stringify(userData))
  }, [])

  const handleLogout = useCallback(() => {
    setUser(null)
    setIsAuthenticated(false)
    setCurrentPage('dashboard')
    localStorage.removeItem('bizagent_user')
  }, [])

  const handleNavigate = useCallback((page: PageName) => {
    setCurrentPage(page)
  }, [])

  const handleDashboardNavigate = useCallback((page: 'issue-resolver' | 'action-executor') => {
    setCurrentPage(page)
  }, [])

  const handleHistoryAdd = useCallback((entry: HistoryEntry) => {
    setHistory(prev => {
      const updated = [entry, ...prev].slice(0, 50)
      try {
        localStorage.setItem('bizagent_history', JSON.stringify(updated))
      } catch {
        // ignore storage errors
      }
      return updated
    })
  }, [])

  const handleUpdateUser = useCallback((updatedUser: UserData) => {
    setUser(updatedUser)
  }, [])

  if (!mounted) {
    return (
      <div className="gradient-bg min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <ErrorBoundary>
        <AuthPage onLogin={handleLogin} />
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <div className="gradient-bg min-h-screen flex">
        <Sidebar
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          userName={user?.name ?? 'User'}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
        />
        <main className="flex-1 min-w-0 overflow-y-auto h-screen">
          {currentPage === 'dashboard' && (
            <DashboardPage
              onNavigate={handleDashboardNavigate}
              userName={user?.name ?? 'User'}
            />
          )}
          {currentPage === 'issue-resolver' && (
            <IssueResolverPage
              onHistoryAdd={handleHistoryAdd}
            />
          )}
          {currentPage === 'action-executor' && (
            <ActionExecutorPage
              onHistoryAdd={handleHistoryAdd}
            />
          )}
          {currentPage === 'history' && (
            <HistoryPage history={history} />
          )}
          {currentPage === 'profile' && user && (
            <ProfilePage user={user} onUpdateUser={handleUpdateUser} />
          )}
        </main>
      </div>
    </ErrorBoundary>
  )
}
