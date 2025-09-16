import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useMessages } from '@/hooks/useMessages'
import { formatRelativeTime } from '@/utils/helpers'
import { useTheme } from '@/contexts/ThemeContext'
import { UserAvatar } from './UserAvatar'
import { Icon } from './Icon'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'

export const MessageList: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false)
  const { conversations, loading, error, refreshConversations } = useMessages()
  const { theme } = useTheme()
  const navigation = useNavigation()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await refreshConversations()
    setRefreshing(false)
  }, [refreshConversations])

  const handleConversationPress = useCallback((conversationId: string) => {
    navigation.navigate('Conversation' as never, { conversationId })
  }, [navigation])

  const renderConversation = useCallback(({ item }: { item: any }) => {
    const otherUser = item.participants.find((p: any) => p.id !== item.currentUserId)
    const lastMessage = item.lastMessage
    const unreadCount = item.unreadCount

    return (
      <TouchableOpacity
        style={[styles.conversation, { backgroundColor: theme.colors.surface }]}
        onPress={() => handleConversationPress(item.id)}
      >
        <UserAvatar user={otherUser} size={56} />
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={[styles.userName, { color: theme.colors.text }]}>
              {otherUser.fullName}
            </Text>
            {lastMessage && (
              <Text style={[styles.timestamp, { color: theme.colors.textSecondary }]}>
                {formatRelativeTime(new Date(lastMessage.createdAt))}
              </Text>
            )}
          </View>
          
          {lastMessage ? (
            <View style={styles.lastMessage}>
              <Text
                style={[styles.messageText, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
              >
                {lastMessage.content}
              </Text>
              {unreadCount > 0 && (
                <View
                  style={[
                    styles.unreadBadge,
                    { backgroundColor: theme.colors.primary }
                  ]}
                >
                  <Text style={styles.unreadCount}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <Text style={[styles.noMessages, { color: theme.colors.textSecondary }]}>
              No messages yet
            </Text>
          )}
        </View>
      </TouchableOpacity>
    )
  }, [theme, handleConversationPress])

  if (loading && conversations.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={refreshConversations}
      />
    )
  }

  return (
    <FlatList
      data={conversations}
      renderItem={renderConversation}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
        />
      }
      ListEmptyComponent={
        <EmptyState
          icon="message-circle"
          title="No conversations"
          message="Start a conversation by messaging someone"
        />
      }
      showsVerticalScrollIndicator={false}
    />
  )
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    flexGrow: 1,
  },
  conversation: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  conversationContent: {
    flex: 1,
    marginLeft: 16,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
  },
  lastMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  messageText: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  noMessages: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
})