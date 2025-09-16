import { useEffect, useRef, useCallback } from 'react'
import { useAuth } from './useAuth'
import { socketCluster } from '@/lib/socket-cluster'
import { useDispatch } from 'react-redux'
import { AppDispatch } from '@/store/store'
import { addMessage, updateMessageStatus } from '@/store/slices/messages.slice'
import { addNotification } from '@/store/slices/notifications.slice'
import { updatePostRealtime } from '@/store/slices/posts.slice'

export const useSocketCluster = () => {
  const { user } = useAuth()
  const dispatch = useDispatch<AppDispatch>()
  const socketRef = useRef<any>(null)

  const connect = useCallback(async () => {
    if (user && !socketRef.current) {
      try {
        const socket = await socketCluster.connect({
          token: localStorage.getItem('authToken')
        })
        socketRef.current = socket
      } catch (error) {
        console.error('Socket cluster connection failed:', error)
      }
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

  const subscribe = useCallback((channel: string, callback: (data: any) => void) => {
    if (socketRef.current) {
      return socketRef.current.subscribe(channel, callback)
    }
  }, [])

  const unsubscribe = useCallback((subscription: any) => {
    if (subscription) {
      subscription.unsubscribe()
    }
  }, [])

  // Handle socket events for cluster
  useEffect(() => {
    if (!user) return

    connect()

    const handleClusterMessage = (data: any) => {
      dispatch(addMessage(data))
    }

    const handleClusterNotification = (data: any) => {
      dispatch(addNotification(data))
    }

    const handleClusterPostUpdate = (data: any) => {
      dispatch(updatePostRealtime(data))
    }

    let messageSubscription: any = null
    let notificationSubscription: any = null
    let postSubscription: any = null

    if (socketRef.current) {
      messageSubscription = subscribe(`user:${user.id}:messages`, handleClusterMessage)
      notificationSubscription = subscribe(`user:${user.id}:notifications`, handleClusterNotification)
      postSubscription = subscribe('global:posts', handleClusterPostUpdate)
    }

    return () => {
      unsubscribe(messageSubscription)
      unsubscribe(notificationSubscription)
      unsubscribe(postSubscription)
      disconnect()
    }
  }, [user, connect, disconnect, dispatch, subscribe, unsubscribe])

  const sendMessage = useCallback((conversationId: string, content: string) => {
    emit('message:send', {
      conversationId,
      content,
      cluster: true // Flag for cluster processing
    })
  }, [emit])

  const joinConversationCluster = useCallback((conversationId: string) => {
    emit('conversation:join:cluster', conversationId)
  }, [emit])

  const publishToChannel = useCallback((channel: string, data: any) => {
    emit('publish', { channel, data })
  }, [emit])

  return {
    connected: !!socketRef.current,
    connect,
    disconnect,
    sendMessage,
    joinConversation: joinConversationCluster,
    publish: publishToChannel,
    subscribe,
    unsubscribe,
    emit
  }
}