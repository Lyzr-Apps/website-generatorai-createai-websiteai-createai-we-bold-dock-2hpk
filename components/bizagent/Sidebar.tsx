'use client'

import React from 'react'
import { FiHome, FiSearch, FiZap, FiClock, FiUser, FiLogOut, FiChevronLeft, FiChevronRight, FiBriefcase } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export type PageName = 'dashboard' | 'issue-resolver' | 'action-executor' | 'history' | 'profile'

interface SidebarProps {
  currentPage: PageName
  onNavigate: (page: PageName) => void
  onLogout: () => void
  userName: string
  collapsed: boolean
  onToggleCollapse: () => void
}

const navItems: { page: PageName; label: string; icon: React.ReactNode }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <FiHome className="w-5 h-5" /> },
  { page: 'issue-resolver', label: 'Issue Resolver', icon: <FiSearch className="w-5 h-5" /> },
  { page: 'action-executor', label: 'Action Executor', icon: <FiZap className="w-5 h-5" /> },
  { page: 'history', label: 'History', icon: <FiClock className="w-5 h-5" /> },
  { page: 'profile', label: 'Profile', icon: <FiUser className="w-5 h-5" /> },
]

export default function Sidebar({ currentPage, onNavigate, onLogout, userName, collapsed, onToggleCollapse }: SidebarProps) {
  const initials = userName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div
      className={`h-screen flex flex-col glass-panel border-r border-border/50 transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}
    >
      <div className={`flex items-center gap-3 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex-shrink-0 w-9 h-9 rounded-[0.875rem] bg-primary flex items-center justify-center">
          <FiBriefcase className="w-5 h-5 text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground tracking-tight truncate">BizAgent AI</h2>
          </div>
        )}
      </div>

      <Separator className="mx-3 w-auto" />

      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(item => {
          const isActive = currentPage === item.page
          return (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[0.875rem] transition-all duration-200 text-sm font-medium ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'} ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="px-2 pb-2">
        <button
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[0.875rem] text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors text-sm"
        >
          {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>

      <Separator className="mx-3 w-auto" />

      <div className={`px-3 py-4 flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
        <div className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center text-primary font-semibold text-sm">
          {initials}
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{userName}</p>
          </div>
        )}
        {!collapsed && (
          <Button variant="ghost" size="icon" onClick={onLogout} className="flex-shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive">
            <FiLogOut className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
