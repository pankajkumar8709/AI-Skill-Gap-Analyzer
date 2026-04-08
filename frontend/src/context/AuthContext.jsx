import { useEffect, useMemo, useState } from 'react'
import { clearStoredToken, getCurrentUser, getStoredToken, login as loginRequest, onTokenChange, setStoredToken, signup as signupRequest } from '../api'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)

  useEffect(() => {
    let active = true

    const syncAuth = async () => {
      const token = getStoredToken()
      if (!token) {
        if (active) {
          setUser(null)
          setBootstrapping(false)
        }
        return
      }

      try {
        const currentUser = await getCurrentUser()
        if (active) setUser(currentUser)
      } catch {
        clearStoredToken()
        if (active) setUser(null)
      } finally {
        if (active) setBootstrapping(false)
      }
    }

    syncAuth()
    const unsubscribe = onTokenChange(syncAuth)

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    bootstrapping,
    async login(email, password) {
      const data = await loginRequest(email, password)
      setStoredToken(data.access_token)
      setUser(data.user)
      return data.user
    },
    async signup(name, email, password) {
      const data = await signupRequest(name, email, password)
      setStoredToken(data.access_token)
      setUser(data.user)
      return data.user
    },
    logout() {
      clearStoredToken()
      setUser(null)
    },
  }), [bootstrapping, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
