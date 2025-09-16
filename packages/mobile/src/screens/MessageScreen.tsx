import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator
} from 'react-native'
import { RouteProp, useRoute } from '@react-navigation/native'
import { useMessages } from '@/hooks/useMessages'
import { MessageBubble } from '@/components/MessageBubble'
import { MessageInput } from '@/components/MessageInput'
import { ConversationHeader } from '@/components/ConversationHeader'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'
import { useAuth } from '@/hooks/useAuth'

type MessageScreenRouteProp = RouteProp<{ Conversation: { conversationId: string } }, 'Conversation'>

export const MessageScreen: React.FC = () => {
  const route = useRoute<MessageScreenRouteProp>()
  const { conversationId } = route.params
  
  const {
    messages,
    conversation,
    loading,
    error,
    sendMessage,
    markAsRead,
    loadMoreMessages
  } = useMessages()
  
  const { user } = useAuth()
  const { theme } = useTheme()

  const handleSendMessage = useCallback(async (content: string) => {
    if (!user) return
    
    try {
      await sendMessage(conversationId, content)
    } catch (err) {
      // Error handled by useMessages
    }
  }, [conversationId, sendMessage, user])

  const handleLoadMore = useCallback(() => {
    loadMoreMessages(conversationId)
  }, [conversationId, loadMoreMessages])

  React.useEffect(() => {
    if (conversationId) {
      markAsRead(conversationId)
    }
  }, [conversationId, markAsRead])

  if (loading && !conversation) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  if (error || !conversation) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ErrorState
          message={error || 'Conversation not found'}
          onRetry={() => {/* Retry logic */}}
        />
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ConversationHeader conversation={conversation} />
      
      <FlatList
        data={messages}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isOwn={item.sender.id === user?.id}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        inverted
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <EmptyState
            icon="message"
            title="No messages yet"
            message="Start a conversation by sending a message"
          />
        }
        showsVerticalScrollIndicator={false}
      />
      
      <MessageInput onSendMessage={handleSendMessage} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
})