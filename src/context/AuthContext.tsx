import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { UsuarioActual } from '../types'
import { authApi } from '../api/auth'

interface AuthState {
  user: UsuarioActual | null
  token: string | null
  isAuthenticated: boolean
  loading: boolean
}

interface AuthActions {
  login: (token: string, user: UsuarioActual) => void
  logout: () => void
}

const AuthContext = createContext<AuthState & AuthActions>({} as AuthState & AuthActions)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null, token: localStorage.getItem('token'), isAuthenticated: false, loading: true
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) { setState(s => ({ ...s, loading: false })); return }
    authApi.me()
      .then(r => setState({ user: r.data, token, isAuthenticated: true, loading: false }))
      .catch(() => { localStorage.removeItem('token'); setState({ user: null, token: null, isAuthenticated: false, loading: false }) })
  }, [])

  const login = useCallback((token: string, user: UsuarioActual) => {
    localStorage.setItem('token', token)
    setState({ user, token, isAuthenticated: true, loading: false })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setState({ user: null, token: null, isAuthenticated: false, loading: false })
  }, [])

  return <AuthContext.Provider value={{ ...state, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
