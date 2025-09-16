import { io, Socket } from 'socket.io-client'

class SocketService {
  private socket: Socket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000

  connect() {
    if (this.socket?.connected) return

    const token = localStorage.getItem('authToken')
    const serverURL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001'

    this.socket = io(serverURL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
      timeout: 20000,
    })

    this.setupEventListeners()
  }

  private setupEventListeners() {
    if (!this.socket) return

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id)
      this.reconnectAttempts = 0
    })

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
    })

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
      this.handleReconnect()
    })

    this.socket.on('reconnect_attempt', (attempt) => {
      this.reconnectAttempts = attempt
      console.log(`Reconnection attempt ${attempt}`)
    })

    this.socket.on('reconnect_failed', () => {
      console.error('Reconnection failed after maximum attempts')
    })
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        this.connect()
      }, this.reconnectDelay * Math.pow(2, this.reconnectAttempts))
    }
  }

  emit(event: string, data: any) {
    if (this.socket?.connected) {
      this.socket.emit(event, data)
    } else {
      console.warn('Socket not connected. Cannot emit event:', event)
    }
  }

  on(event: string, callback: (data: any) => void) {
    this.socket?.on(event, callback)
  }

  off(event: string, callback?: (data: any) => void) {
    if (callback) {
      this.socket?.off(event, callback)
    } else {
      this.socket?.off(event)
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  get connected(): boolean {
    return this.socket?.connected || false
  }

  get id(): string | undefined {
    return this.socket?.id
  }

  // Join room/channel
  joinRoom(room: string) {
    this.emit('join:room', room)
  }

  // Leave room/channel
  leaveRoom(room: string) {
    this.emit('leave:room', room)
  }

  // Subscribe to specific events with acknowledgement
  subscribe(event: string, callback: (data: any) => void, ack?: (response: any) => void) {
    this.on(event, callback)
    if (ack) {
      this.emit('subscribe', event, ack)
    }
  }

  // Unsubscribe from events
  unsubscribe(event: string, callback?: (data: any) => void) {
    this.off(event, callback)
    this.emit('unsubscribe', event)
  }
}

export const socket = new SocketService()