import { useEffect, useRef, useCallback } from 'react'
import { useAuth } from './useAuth'
import { socket } from '@/lib/socket'
import { useDispatch } from 'react-redux'
import { AppDispatch } from '@/store/store'
import { addMessage, updateMessageStatus } from '@/store/slices/messages.slice'
import { addNotification } from '@/store/slices/notifications.slice'
import { updatePostRealtime } from '@/store/slices/posts.slice'

interface SocketEvent {
  type: string
  data: any
}

export const useSocket = () => {
  const { user } = useAuth()
  const dispatch = useDispatch<AppDispatch>()
  const socketRef = useRef<any>(null)

  const connect = useCallback(() => {
    if (user && !socketRef.current?.connected) {
      socket.auth = { token: localStorage.getItem('authToken') }
      socket.connect()
      socketRef.current = socket
    }
  }, [user])

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
  }, [])

  const emit = useCallback((event: string, data: any) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data)
    }
  }, [])

  // Handle socket events
  useEffect(() => {
    if (!user) return

    connect()

    const handleMessage = (data: any) => {
      dispatch(addMessage(data))
    }

    const handleMessageUpdate = (data: any) => {
      dispatch(updateMessageStatus(data))
    }

    const handleNotification = (data: any) => {
      dispatch(addNotification(data))
    }

    const handlePostUpdate = (data: any) => {
      dispatch(updatePostRealtime(data))
    }

    socket.on('message', handleMessage)
    socket.on('message:update', handleMessageUpdate)
    socket.on('notification', handleNotification)
    socket.on('post:update', handlePostUpdate)

    return () => {
      socket.off('message', handleMessage)
      socket.off('message:update', handleMessageUpdate)
      socket.off('notification', handleNotification)
      socket.off('post:update', handlePostUpdate)
      disconnect()
    }
  }, [user, connect, disconnect, dispatch])

  const sendMessage = useCallback((conversationId: string, content: string) => {
    emit('message:send', { conversationId, content })
  }, [emit])

  const joinConversation = useCallback((conversationId: string) => {
    emit('conversation:join', conversationId)
  }, [emit])

  const leaveConversation = useCallback((conversationId: string) => {
    emit('conversation:leave', conversationId)
  }, [emit])

  const markAsRead = useCallback((messageId: string) => {
    emit('message:read', messageId)
  }, [emit])

  return {
    connected: socketRef.current?.connected || false,
    connect,
    disconnect,
    sendMessage,
    joinConversation,
    leaveConversation,
    markAsRead,
    emit
  }
}