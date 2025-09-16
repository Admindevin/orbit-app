import { io, Socket } from 'socket.io-client';

export interface SocketEventCallbacks {
  [event: string]: (...args: any[]) => void;
}

export interface SocketOptions {
  autoConnect?: boolean;
  reconnection?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
  auth?: {
    token?: string;
  };
}

class SocketService {
  private socket: Socket | null = null;
  private eventCallbacks: Map<string, Set<(...args: any[]) => void>> = new Map();
  private isConnected: boolean = false;

  constructor(private url: string, private options: SocketOptions = {}) {
    this.options = {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      ...options,
    };
  }

  public connect(token?: string): void {
    if (this.socket) {
      this.disconnect();
    }

    const auth = token ? { token } : this.options.auth;
    
    this.socket = io(this.url, {
      ...this.options,
      auth,
      transports: ['websocket', 'polling'],
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.emitEvent('connect');
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      this.emitEvent('disconnect', reason);
    });

    this.socket.on('error', (error) => {
      this.emitEvent('error', error);
    });

    this.socket.on('reconnect', (attempt) => {
      this.emitEvent('reconnect', attempt);
    });

    this.socket.on('reconnect_error', (error) => {
      this.emitEvent('reconnect_error', error);
    });

    this.socket.on('reconnect_failed', () => {
      this.emitEvent('reconnect_failed');
    });
  }

  private emitEvent(event: string, ...args: any[]): void {
    const callbacks = this.eventCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(...args));
    }
  }

  public on(event: string, callback: (...args: any[]) => void): void {
    if (!this.eventCallbacks.has(event)) {
      this.eventCallbacks.set(event, new Set());
    }
    this.eventCallbacks.get(event)!.add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  public off(event: string, callback?: (...args: any[]) => void): void {
    if (callback) {
      this.eventCallbacks.get(event)?.delete(callback);
      if (this.socket) {
        this.socket.off(event, callback);
      }
    } else {
      this.eventCallbacks.delete(event);
      if (this.socket) {
        this.socket.off(event);
      }
    }
  }

  public emit(event: string, data?: any): void {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.eventCallbacks.clear();
    }
  }

  public getSocketId(): string | null {
    return this.socket?.id || null;
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public reconnect(): void {
    if (this.socket) {
      this.socket.connect();
    }
  }
}

// Create a singleton instance
export const socketService = new SocketService(
  process.env.REACT_APP_SOCKET_URL || 'http://localhost:3001',
  {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  }
);

export default socketService;