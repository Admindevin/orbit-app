import { socket } from '@/lib/socket'
import io from 'socket.io-client'

// Mock socket.io-client
jest.mock('socket.io-client')

const mockedIo = io as jest.MockedFunction<typeof io>

describe('Socket Service', () => {
  const mockSocket = {
    connect: jest.fn(),
    disconnect: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    connected: false,
    auth: {}
  }

  beforeEach(() => {
    mockedIo.mockReturnValue(mockSocket as any)
    jest.clearAllMocks()
    localStorage.clear()
  })

  it('connects with correct configuration', () => {
    localStorage.setItem('authToken', 'test-token')
    
    socket.connect()
    
    expect(mockedIo).toHaveBeenCalledWith('http://localhost:3001', {
      auth: { token: 'test-token' },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 20000
    })
  })

  it('emits events when connected', () => {
    mockSocket.connected = true
    socket.connect()
    
    socket.emit('test-event', { data: 'test' })
    
    expect(mockSocket.emit).toHaveBeenCalledWith('test-event', { data: 'test' })
  })

  it('does not emit events when not connected', () => {
    mockSocket.connected = false
    socket.connect()
    
    socket.emit('test-event', { data: 'test' })
    
    expect(mockSocket.emit).not.toHaveBeenCalled()
  })

  it('handles event listeners', () => {
    socket.connect()
    
    const callback = jest.fn()
    socket.on('test-event', callback)
    socket.off('test-event', callback)
    
    expect(mockSocket.on).toHaveBeenCalledWith('test-event', callback)
    expect(mockSocket.off).toHaveBeenCalledWith('test-event', callback)
  })

  it('joins and leaves rooms', () => {
    socket.connect()
    
    socket.joinRoom('test-room')
    socket.leaveRoom('test-room')
    
    expect(mockSocket.emit).toHaveBeenCalledWith('join:room', 'test-room')
    expect(mockSocket.emit).toHaveBeenCalledWith('leave:room', 'test-room')
  })

  it('subscribes and unsubscribes from events', () => {
    socket.connect()
    
    const callback = jest.fn()
    const ack = jest.fn()
    
    socket.subscribe('test-event', callback, ack)
    socket.unsubscribe('test-event', callback)
    
    expect(mockSocket.on).toHaveBeenCalledWith('test-event', callback)
    expect(mockSocket.emit).toHaveBeenCalledWith('subscribe', 'test-event', ack)
    expect(mockSocket.off).toHaveBeenCalledWith('test-event', callback)
    expect(mockSocket.emit).toHaveBeenCalledWith('unsubscribe', 'test-event')
  })

  it('handles connection events', () => {
    socket.connect()
    
    // Simulate connection event
    const connectHandler = mockSocket.on.mock.calls.find(
      call => call[0] === 'connect'
    )?.[1]
    
    connectHandler?.()
    expect(mockSocket.reconnectAttempts).toBe(0)
    
    // Simulate connection error
    const connectErrorHandler = mockSocket.on.mock.calls.find(
      call => call[0] === 'connect_error'
    )?.[1]
    
    connectErrorHandler?.(new Error('Connection failed'))
  })

  it('disconnects correctly', () => {
    socket.connect()
    socket.disconnect()
    
    expect(mockSocket.disconnect).toHaveBeenCalled()
  })

  it('returns connection status', () => {
    socket.connect()
    
    mockSocket.connected = true
    expect(socket.connected).toBe(true)
    
    mockSocket.connected = false
    expect(socket.connected).toBe(false)
  })

  it('returns socket ID', () => {
    mockSocket.id = 'test-socket-id'
    socket.connect()
    
    expect(socket.id).toBe('test-socket-id')
  })
})