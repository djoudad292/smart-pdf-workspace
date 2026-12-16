'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch, clearTokens, setTokens, getStoredWorkspace, setStoredWorkspace, getApiUrl } from '@/lib/api'

interface AuthContextType {
  user: any
  workspace: any
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string, companyName: string) => Promise<void>
  logout: () => Promise<void>
  isOwner: boolean
  /** False until the stored workspace has been read on the client after mount. */
  authReady: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  // Start logged-out on BOTH server and first client render. Reading
  // localStorage in the useState initializer made a returning visitor's
  // first client render diverge from the SSR HTML (pages that render
  // user/workspace then fail hydration: React #418/#423 in production).
  // The stored workspace is loaded in the mount effect below instead;
  // consumers must treat `authReady === false` as "not known yet", not
  // as "logged out" (see app/dashboard/page.tsx).
  const [user, setUser] = useState<any>(null)
  const [workspace, setWorkspace] = useState<any>(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    const stored = getStoredWorkspace()
    if (stored?.user) setUser(stored.user)
    if (stored?.company) setWorkspace(stored.company)
    setAuthReady(true)
  }, [])

  const applyWorkspace = useCallback((data: any) => {
    const next = { user: data.user, company: data.company }
    setStoredWorkspace(next)
    setUser(data.user)
    setWorkspace(data.company)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setTokens(data.accessToken, data.refreshToken)
      applyWorkspace(data)
      try {
        const company = await apiFetch('/companies/profile')
        setStoredWorkspace({ user: data.user, company })
        setWorkspace(company)
      } catch {}
    },
    [applyWorkspace]
  )

  const register = useCallback(
    async (name: string, email: string, password: string, companyName: string) => {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, companyName }),
      })
      setTokens(data.accessToken, data.refreshToken)
      applyWorkspace(data)
    },
    [applyWorkspace]
  )

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {}
    clearTokens()
    setUser(null)
    setWorkspace(null)
    router.push('/login')
  }, [router])

  const isOwner = !!user?.isOwner

  return (
    <AuthContext.Provider value={{ user, workspace, login, register, logout, isOwner, authReady }}>
      {children}
    </AuthContext.Provider>
  )
}

export { getApiUrl }
