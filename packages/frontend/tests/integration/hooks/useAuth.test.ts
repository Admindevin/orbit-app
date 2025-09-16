import { renderHook, act } from '@testing-library/react'
import { useAuth } from '@/hooks/useAuth'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { login, register, logout } from '@/store/slices/auth.slice'

// Mock the store hooks
jest.mock('@/store/hooks')
jest.mock('@/store/slices/auth.slice')

const mockDispatch = jest.fn()
const mockUseAppDispatch = useAppDispatch as jest.MockedFunction<typeof useAppDispatch>
const mockUseAppSelector = useAppSelector as jest.MockedFunction<typeof useAppSelector>

describe('useAuth', () => {
  beforeEach(() => {
    mockUseAppDispatch.mockReturnValue(mockDispatch)
    mockUseAppSelector.mockReturnValue({
      user: null,
      token: null,
      loading: false,
      error: null
    })
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useAuth())
    
    expect(result.current.user).toBeNull()
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('should call login action', async () => {
    const mockLoginAction = login as jest.MockedFunction<typeof login>
    mockLoginAction.mockReturnValue({ type: 'auth/login' } as any)
    
    const { result } = renderHook(() => useAuth())
    
    await act(async () => {
      await result.current.login({ email: 'test@example.com', password: 'password' })
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockLoginAction).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password'
    })
  })

  it('should call register action', async () => {
    const mockRegisterAction = register as jest.MockedFunction<typeof register>
    mockRegisterAction.mockReturnValue({ type: 'auth/register' } as any)
    
    const { result } = renderHook(() => useAuth())
    
    await act(async () => {
      await result.current.register({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password',
        fullName: 'Test User'
      })
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockRegisterAction).toHaveBeenCalledWith({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password',
      fullName: 'Test User'
    })
  })

  it('should call logout action', async () => {
    const mockLogoutAction = logout as jest.MockedFunction<typeof logout>
    mockLogoutAction.mockReturnValue({ type: 'auth/logout' } as any)
    
    const { result } = renderHook(() => useAuth())
    
    await act(async () => {
      await result.current.logout()
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockLogoutAction).toHaveBeenCalled()
  })

  it('should clear error', () => {
    const { result } = renderHook(() => useAuth())
    
    act(() => {
      result.current.clearError()
    })
    
    expect(mockDispatch).toHaveBeenCalled()
  })

  it('should return loading state', () => {
    mockUseAppSelector.mockReturnValue({
      user: null,
      token: null,
      loading: true,
      error: null
    })
    
    const { result } = renderHook(() => useAuth())
    expect(result.current.loading).toBe(true)
  })

  it('should return error state', () => {
    const errorMessage = 'Login failed'
    mockUseAppSelector.mockReturnValue({
      user: null,
      token: null,
      loading: false,
      error: errorMessage
    })
    
    const { result } = renderHook(() => useAuth())
    expect(result.current.error).toBe(errorMessage)
  })

  it('should return user state when authenticated', () => {
    const mockUser = {
      id: '1',
      username: 'testuser',
      email: 'test@example.com',
      fullName: 'Test User',
      followers: 0,
      following: 0,
      posts: 0,
      isVerified: false,
      isPrivate: false,
      createdAt: '2023-01-01T00:00:00Z',
      updatedAt: '2023-01-01T00:00:00Z'
    }
    
    mockUseAppSelector.mockReturnValue({
      user: mockUser,
      token: 'test-token',
      loading: false,
      error: null
    })
    
    const { result } = renderHook(() => useAuth())
    expect(result.current.user).toEqual(mockUser)
  })
})