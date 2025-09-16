import { configureStore } from '@reduxjs/toolkit'
import authReducer, {
  login,
  register,
  logout,
  fetchCurrentUser,
  setUser,
  clearError
} from '@/store/slices/auth.slice'
import { api } from '@/lib/api'

// Mock the API
jest.mock('@/lib/api')

const mockApi = api as jest.Mocked<typeof api>

describe('auth slice', () => {
  let store: ReturnType<typeof configureStore>

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    })
    
    jest.clearAllMocks()
  })

  it('should handle initial state', () => {
    expect(store.getState().auth).toEqual({
      user: null,
      token: null,
      loading: false,
      error: null
    })
  })

  it('should handle login.pending', () => {
    store.dispatch(login.pending('', { email: 'test@example.com', password: 'password' }))
    
    const state = store.getState().auth
    expect(state.loading).toBe(true)
    expect(state.error).toBeNull()
  })

  it('should handle login.fulfilled', async () => {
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
    
    const mockResponse = {
      user: mockUser,
      token: 'test-token'
    }
    
    mockApi.post.mockResolvedValueOnce(mockResponse)
    
    await store.dispatch(login({ email: 'test@example.com', password: 'password' }))
    
    const state = store.getState().auth
    expect(state.user).toEqual(mockUser)
    expect(state.token).toBe('test-token')
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should handle login.rejected', async () => {
    const errorMessage = 'Login failed'
    mockApi.post.mockRejectedValueOnce(new Error(errorMessage))
    
    await store.dispatch(login({ email: 'test@example.com', password: 'password' }))
    
    const state = store.getState().auth
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
    expect(state.loading).toBe(false)
    expect(state.error).toBe(errorMessage)
  })

  it('should handle register.fulfilled', async () => {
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
    
    const mockResponse = {
      user: mockUser,
      token: 'test-token'
    }
    
    mockApi.post.mockResolvedValueOnce(mockResponse)
    
    await store.dispatch(register({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password',
      fullName: 'Test User'
    }))
    
    const state = store.getState().auth
    expect(state.user).toEqual(mockUser)
    expect(state.token).toBe('test-token')
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should handle logout.fulfilled', async () => {
    // First login to set state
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
    
    mockApi.post.mockResolvedValueOnce({
      user: mockUser,
      token: 'test-token'
    })
    
    await store.dispatch(login({ email: 'test@example.com', password: 'password' }))
    
    // Then logout
    mockApi.post.mockResolvedValueOnce({})
    await store.dispatch(logout())
    
    const state = store.getState().auth
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should handle fetchCurrentUser.fulfilled', async () => {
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
    
    mockApi.get.mockResolvedValueOnce(mockUser)
    
    await store.dispatch(fetchCurrentUser())
    
    const state = store.getState().auth
    expect(state.user).toEqual(mockUser)
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should handle setUser', () => {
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
    
    store.dispatch(setUser(mockUser))
    
    const state = store.getState().auth
    expect(state.user).toEqual(mockUser)
  })

  it('should handle clearError', () => {
    // First set an error
    store.dispatch(login.rejected(new Error('Test error'), '', {
      email: 'test@example.com',
      password: 'password'
    }))
    
    // Then clear it
    store.dispatch(clearError())
    
    const state = store.getState().auth
    expect(state.error).toBeNull()
  })

  it('should handle token expiration', async () => {
    // Mock token expiration error
    const error = new Error('Token expired')
    ;(error as any).status = 401
    
    mockApi.get.mockRejectedValueOnce(error)
    
    await store.dispatch(fetchCurrentUser())
    
    const state = store.getState().auth
    expect(state.user).toBeNull()
    expect(state.token).toBeNull()
  })
})