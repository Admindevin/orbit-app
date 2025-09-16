import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator
} from 'react-native'
import { useNotifications } from '@/hooks/useNotifications'
import { NotificationItem } from '@/components/NotificationItem'
import { SegmentedControl } from '@/components/SegmentedControl'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'

type NotificationFilter = 'all' | 'unread' | 'mentions' | 'follows'

export const NotificationScreen: React.FC = () => {
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const [refreshing, setRefreshing] = useState(false)
  
  const {
    notifications,
    loading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead
  } = useNotifications()
  
  const { theme } = useTheme()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await refreshNotifications()
    setRefreshing(false)
  }, [refreshNotifications])

  const handleMarkAllAsRead = useCallback(async () => {
    await markAllAsRead()
  }, [markAllAsRead])

  const filteredNotifications = notifications.filter(notification => {
    switch (filter) {
      case 'unread':
        return !notification.isRead
      case 'mentions':
        return notification.type === 'mention'
      case 'follows':
        return notification.type === 'follow'
      default:
        return true
    }
  })

  const renderFooter = () => {
    if (!loading) return null
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    )
  }

  const renderEmpty = () => {
    if (loading) return null
    if (error) {
      return (
        <ErrorState
          message={error}
          onRetry={refreshNotifications}
        />
      )
    }
    return (
      <EmptyState
        icon="bell"
        title="No notifications"
        message="You're all caught up!"
      />
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <SegmentedControl
          segments={[
            { label: 'All', value: 'all' },
            { label: 'Unread', value: 'unread' },
            { label: 'Mentions', value: 'mentions' },
            { label: 'Follows', value: 'follows' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      <FlatList
        data={filteredNotifications}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => markAsRead(item.id)}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
          />
        }
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
})