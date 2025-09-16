import { useEffect, useRef, useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { AppDispatch } from '@/store/store'
import { socket } from '@/services/socket'
import { useAuth } from './useAuth'
import { useNotification } from '@/contexts/NotificationContext'
import {
  addMessage,
  updateMessageStatus,
  updateConversation
} from '@/store/slices/messages.slice'
import {
  addNotification,
  updateNotification
} from '@/store/slices/notifications.slice'
import {
  updatePostRealtime
} from '@/store/slices/posts.slice'

export const useSocket = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { user } = useAuth()
  const { showNotification } = useNotification()
  const socketRef = useRef<any>(null)

  const connect = useCallback(() => {
    if (user && !socketRef.current?.connected) {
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

    const handleConversationUpdate = (data: any) => {
      dispatch(updateConversation(data))
    }

    const handleNotification = (data: any) => {
      dispatch(addNotification(data))
      
      // Show push notification for important events
      if (data.type === 'mention' || data.type === 'message') {
        showNotification(data.message, 'info')
      }
    }

    const handleNotificationUpdate = (data: any) => {
      dispatch(updateNotification(data))
    }

    const handlePostUpdate = (data: any) => {
      dispatch(updatePostRealtime(data))
    }

    // Register event listeners
    socket.on('message', handleMessage)
    socket.on('message:update', handleMessageUpdate)
    socket.on('conversation:update', handleConversationUpdate)
    socket.on('notification', handleNotification)
    socket.on('notification:update', handleNotificationUpdate)
    socket.on('post:update', handlePostUpdate)

    return () => {
      // Clean up event listeners
      socket.off('message', handleMessage)
      socket.off('message:update', handleMessageUpdate)
      socket.off('conversation:update', handleConversationUpdate)
      socket.off('notification', handleNotification)
      socket.off('notification:update', handleNotificationUpdate)
      socket.off('post:update', handlePostUpdate)
      disconnect()
    }
  }, [user, connect, disconnect, dispatch, showNotification])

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

  const typingStart = useCallback((conversationId: string) => {
    emit('typing:start', conversationId)
  }, [emit])

  const typingStop = useCallback((conversationId: string) => {
    emit('typing:stop', conversationId)
  }, [emit])

  return {
    connected: socketRef.current?.connected || false,
    connect,
    disconnect,
    sendMessage,
    joinConversation,
    leaveConversation,
    markAsRead,
    typingStart,
    typingStop,
    emit
  }
}