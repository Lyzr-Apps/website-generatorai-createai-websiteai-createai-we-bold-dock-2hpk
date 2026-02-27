'use client'

import React, { useState, useEffect } from 'react'
import { FiUser, FiMail, FiPhone, FiBriefcase, FiGlobe, FiCheck } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface ProfilePageProps {
  user: { name: string; email: string; phone: string; business: string }
  onUpdateUser: (user: { name: string; email: string; phone: string; business: string }) => void
}

const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali']

export default function ProfilePage({ user, onUpdateUser }: ProfilePageProps) {
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    business: user?.business ?? '',
    language: 'English'
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('bizagent_profile_language')
    if (stored) {
      setForm(prev => ({ ...prev, language: stored }))
    }
  }, [])

  const handleSave = () => {
    const updatedUser = { name: form.name, email: form.email, phone: form.phone, business: form.business }
    localStorage.setItem('bizagent_user', JSON.stringify(updatedUser))
    localStorage.setItem('bizagent_profile_language', form.language)
    onUpdateUser(updatedUser)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const initials = (form.name || 'U')
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl md:text-2xl font-semibold text-foreground tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account settings</p>
      </div>

      <div className="glass-panel rounded-[0.875rem] p-6 md:p-8 shadow-md">
        {/* Avatar */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full bg-primary/15 flex items-center justify-center text-primary text-2xl font-semibold">
            {initials}
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="profile-name" className="text-sm font-medium">Full Name</Label>
            <div className="relative">
              <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="profile-name"
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email" className="text-sm font-medium">Email (read-only)</Label>
            <div className="relative">
              <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="profile-email"
                value={form.email}
                readOnly
                className="pl-10 bg-muted cursor-not-allowed"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone" className="text-sm font-medium">Phone</Label>
            <div className="relative">
              <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="profile-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-business" className="text-sm font-medium">Business Name</Label>
            <div className="relative">
              <FiBriefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="profile-business"
                value={form.business}
                onChange={(e) => setForm(prev => ({ ...prev, business: e.target.value }))}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">Language Preference</Label>
            <Select value={form.language} onValueChange={(val) => setForm(prev => ({ ...prev, language: val }))}>
              <SelectTrigger className="w-full">
                <FiGlobe className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map(lang => (
                  <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="pt-2">
            <Button onClick={handleSave} className="w-full h-11">
              Save Changes
            </Button>
            {saved && (
              <div className="mt-3 flex items-center justify-center gap-2 text-sm text-green-600">
                <FiCheck className="w-4 h-4" />
                <span>Profile updated successfully</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
