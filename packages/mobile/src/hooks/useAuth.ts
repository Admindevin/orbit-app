import { useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/store/store'
import { 
  login, 
  register, 
  logout, 
  setUser, 
  clearError 
} from '@/store/slices/auth.slice'
import { api } from '@/services/api'
import { useNotification } from '@/contexts/NotificationContext'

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
  const { showNotification } = useNotification()
  const [isInitialized, setIsInitialized] = useState(false)

  const initializeAuth = useCallback(async () => {
    try {
      const token = await api.getToken()
      if (token) {
        const userData = await api.get('/auth/me')
        dispatch(setUser(userData))
      }
    } catch (error) {
      console.error('Auth initialization failed:', error)
      await api.clearToken()
    } finally {
      setIsInitialized(true)
    }
  }, [dispatch])

  const handleLogin = useCallback(async (credentials: LoginCredentials) => {
    try {
      const result = await dispatch(login(credentials)).unwrap()
      await api.setToken(result.token)
      showNotification('Successfully logged in', 'success')
      return true
    } catch (error: any) {
      showNotification(error.message || 'Login failed', 'error')
      return false
    }
  }, [dispatch, showNotification])

  const handleRegister = useCallback(async (userData: RegisterData) => {
    try {
      const result = await dispatch(register(userData)).unwrap()
      await api.setToken(result.token)
      showNotification('Account created successfully', 'success')
      return true
    } catch (error: any) {
      showNotification(error.message || 'Registration failed', 'error')
      return false
    }
  }, [dispatch, showNotification])

  const handleLogout = useCallback(async () => {
    try {
      await dispatch(logout()).unwrap()
      await api.clearToken()
      showNotification('Logged out successfully', 'success')
    } catch (error: any) {
      showNotification(error.message || 'Logout failed', 'error')
    }
  }, [dispatch, showNotification])

  const clearAuthError = useCallback(() => {
    dispatch(clearError())
  }, [dispatch])

  const refreshUser = useCallback(async () => {
    try {
      const userData = await api.get('/auth/me')
      dispatch(setUser(userData))
    } catch (error) {
      console.error('Failed to refresh user:', error)
    }
  }, [dispatch])

  return {
    user,
    loading,
    error,
    isInitialized,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    clearError: clearAuthError,
    initializeAuth,
    refreshUser,
  }
}