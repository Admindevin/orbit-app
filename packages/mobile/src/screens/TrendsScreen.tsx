import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator
} from 'react-native'
import { usePosts } from '@/hooks/usePosts'
import { PostCard } from '@/components/PostCard'
import { TimeFilter } from '@/components/TimeFilter'
import { CategoryFilter } from '@/components/CategoryFilter'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'
import { useNavigation } from '@react-navigation/native'

type TimeFilter = 'today' | 'week' | 'month' | 'all'
type Category = 'all' | 'technology' | 'sports' | 'entertainment' | 'politics' | 'science'

export const TrendsScreen: React.FC = () => {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today')
  const [category, setCategory] = useState<Category>('all')
  const [refreshing, setRefreshing] = useState(false)
  
  const { trendingPosts, loading, error, refreshTrendingPosts } = usePosts()
  const { theme } = useTheme()
  const navigation = useNavigation()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await refreshTrendingPosts()
    setRefreshing(false)
  }, [refreshTrendingPosts])

  const filteredPosts = trendingPosts.filter(post => {
    // Apply time filter (this would be more sophisticated in real implementation)
    const postDate = new Date(post.createdAt)
    const now = new Date()
    
    if (timeFilter === 'today') {
      return postDate.toDateString() === now.toDateString()
    } else if (timeFilter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      return postDate >= weekAgo
    } else if (timeFilter === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      return postDate >= monthAgo
    }
    return true
  }).filter(post => {
    // Apply category filter
    if (category === 'all') return true
    return post.tags.includes(category)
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
          onRetry={refreshTrendingPosts}
        />
      )
    }
    return (
      <EmptyState
        icon="trending-up"
        title="No trending posts"
        message="Check back later for trending content"
      />
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.filters}>
        <TimeFilter
          value={timeFilter}
          onChange={setTimeFilter}
          options={[
            { label: 'Today', value: 'today' },
            { label: 'Week', value: 'week' },
            { label: 'Month', value: 'month' },
            { label: 'All', value: 'all' },
          ]}
        />
        
        <CategoryFilter
          value={category}
          onChange={setCategory}
          categories={[
            { label: 'All', value: 'all' },
            { label: 'Tech', value: 'technology' },
            { label: 'Sports', value: 'sports' },
            { label: 'Entertainment', value: 'entertainment' },
            { label: 'Politics', value: 'politics' },
            { label: 'Science', value: 'science' },
          ]}
        />
      </View>

      <FlatList
        data={filteredPosts}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={() => navigation.navigate('PostDetail' as never, { postId: item.id })}
            showTrendingBadge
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
  filters: {
    padding: 16,
    gap: 12,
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