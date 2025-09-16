import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator
} from 'react-native'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { PostCard } from '@/components/PostCard'
import { CreatePostModal } from '@/components/CreatePostModal'
import { FloatingActionButton } from '@/components/FloatingActionButton'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'
import { useNavigation } from '@react-navigation/native'

export const FeedScreen: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false)
  const [createModalVisible, setCreateModalVisible] = useState(false)
  
  const { posts, loading, error, hasMore, loadMorePosts, refreshPosts } = usePosts()
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigation = useNavigation()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await refreshPosts()
    setRefreshing(false)
  }, [refreshPosts])

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadMorePosts()
    }
  }, [hasMore, loading, loadMorePosts])

  const handlePostCreated = useCallback(() => {
    setCreateModalVisible(false)
    refreshPosts()
  }, [refreshPosts])

  const renderFooter = () => {
    if (!loading || !hasMore) return null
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
          onRetry={refreshPosts}
        />
      )
    }
    return (
      <EmptyState
        icon="post"
        title="No posts yet"
        message="Be the first to share something with your followers!"
        actionLabel="Create Post"
        onAction={() => setCreateModalVisible(true)}
      />
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => navigation.navigate('PostDetail' as never, { postId: item.id })}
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
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />
      
      <FloatingActionButton
        icon="plus"
        onPress={() => setCreateModalVisible(true)}
        style={styles.fab}
      />
      
      <CreatePostModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onPostCreated={handlePostCreated}
        user={user}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
})