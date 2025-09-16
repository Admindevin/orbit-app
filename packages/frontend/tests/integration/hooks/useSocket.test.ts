import { renderHook, act } from '@testing-library/react'
import { useSocket } from '@/hooks/useSocket'
import { socket } from '@/lib/socket'
import { useAuth } from '@/hooks/useAuth'

// Mock dependencies
jest.mock('@/lib/socket')
jest.mock('@/hooks/useAuth')
jest.mock('@/store/hooks', () => ({
  useAppDispatch: () => jest.fn()
}))

const mockSocket = {
  connect: jest.fn(),
  disconnect: jest.fn(),
  on: jest.fn(),
  off: jest.fn(),
  emit: jest.fn(),
  connected: false,
  auth: {}
}

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>

describe('useSocket', () => {
  beforeEach(() => {
    ;(socket as any) = mockSocket
    mockUseAuth.mockReturnValue({
      user: {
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
      },
      loading: false,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should connect when user is authenticated', () => {
    renderHook(() => useSocket())
    
    expect(mockSocket.connect).toHaveBeenCalled()
    expect(mockSocket.auth).toEqual({ token: null }) // localStorage mock returns null
  })

  it('should not connect when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)
    
    renderHook(() => useSocket())
    
    expect(mockSocket.connect).not.toHaveBeenCalled()
  })

  it('should disconnect on unmount', () => {
    const { unmount } = renderHook(() => useSocket())
    
    unmount()
    
    expect(mockSocket.disconnect).toHaveBeenCalled()
  })

  it('should send messages', () => {
    const { result } = renderHook(() => useSocket())
    
    act(() => {
      result.current.sendMessage('convo-1', 'Hello world')
    })
    
    expect(mockSocket.emit).toHaveBeenCalledWith('message:send', {
      conversationId: 'convo-1',
      content: 'Hello world'
    })
  })

  it('should join conversations', () => {
    const { result } = renderHook(() => useSocket())
    
    act(() => {
      result.current.joinConversation('convo-1')
    })
    
    expect(mockSocket.emit).toHaveBeenCalledWith('conversation:join', 'convo-1')
  })

  it('should leave conversations', () => {
    const { result } = renderHook(() => useSocket())
    
    act(() => {
      result.current.leaveConversation('convo-1')
    })
    
    expect(mockSocket.emit).toHaveBeenCalledWith('conversation:leave', 'convo-1')
  })

  it('should mark messages as read', () => {
    const { result } = renderHook(() => useSocket())
    
    act(() => {
      result.current.markAsRead('msg-1')
    })
    
    expect(mockSocket.emit).toHaveBeenCalledWith('message:read', 'msg-1')
  })

  it('should return connection status', () => {
    mockSocket.connected = true
    const { result } = renderHook(() => useSocket())
    
    expect(result.current.connected).toBe(true)
  })

  it('should handle socket events', () => {
    renderHook(() => useSocket())
    
    // Verify event listeners are set up
    expect(mockSocket.on).toHaveBeenCalledWith('message', expect.any(Function))
    expect(mockSocket.on).toHaveBeenCalledWith('message:update', expect.any(Function))
    expect(mockSocket.on).toHaveBeenCalledWith('notification', expect.any(Function))
    expect(mockSocket.on).toHaveBeenCalledWith('post:update', expect.any(Function))
  })
})