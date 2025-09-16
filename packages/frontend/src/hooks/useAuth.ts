import { useState, useEffect, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/store/store'
import { login, logout, register, setUser, clearError } from '@/store/slices/auth.slice'
import { api } from '@/lib/api'

interface LoginCredentials {
  email: string
  password: string
}

interface RegisterData {
  username: string
  email: string
  password: string
  fullName: string
}

export const useAuth = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { user, loading, error } = useSelector((state: RootState) => state.auth)
  const [isInitialized, setIsInitialized] = useState(false)

  // Check if user is authenticated on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('authToken')
        if (token) {
          // Verify token and get user data
          const userData = await api.get('/auth/me')
          dispatch(setUser(userData))
        }
      } catch (error) {
        console.error('Auth check failed:', error)
        localStorage.removeItem('authToken')
      } finally {
        setIsInitialized(true)
      }
    }

    checkAuth()
  }, [dispatch])

  const handleLogin = useCallback(async (credentials: LoginCredentials) => {
    const result = await dispatch(login(credentials))
    if (login.fulfilled.match(result)) {
      localStorage.setItem('authToken', result.payload.token)
      return true
    }
    return false
  }, [dispatch])

  const handleRegister = useCallback(async (userData: RegisterData) => {
    const result = await dispatch(register(userData))
    if (register.fulfilled.match(result)) {
      localStorage.setItem('authToken', result.payload.token)
      return true
    }
    return false
  }, [dispatch])

  const handleLogout = useCallback(async () => {
    await dispatch(logout())
    localStorage.removeItem('authToken')
  }, [dispatch])

  const clearAuthError = useCallback(() => {
    dispatch(clearError())
  }, [dispatch])

  return {
    user,
    loading,
    error,
    isInitialized,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    clearError: clearAuthError
  }
}