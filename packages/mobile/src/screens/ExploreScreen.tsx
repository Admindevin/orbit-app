import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator
} from 'react-native'
import { useExplore } from '@/hooks/useExplore'
import { UserCard } from '@/components/UserCard'
import { TrendingTopicCard } from '@/components/TrendingTopicCard'
import { SearchBar } from '@/components/SearchBar'
import { SegmentedControl } from '@/components/SegmentedControl'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'

type ExploreTab = 'trending' | 'users' | 'topics'

export const ExploreScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ExploreTab>('trending')
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  
  const {
    trendingTopics,
    suggestedUsers,
    loading,
    error,
    refreshExplore,
    followUser,
    unfollowUser
  } = useExplore()
  
  const { theme } = useTheme()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await refreshExplore()
    setRefreshing(false)
  }, [refreshExplore])

  const handleFollow = useCallback(async (userId: string) => {
    await followUser(userId)
  }, [followUser])

  const handleUnfollow = useCallback(async (userId: string) => {
    await unfollowUser(userId)
  }, [unfollowUser])

  const filteredUsers = suggestedUsers.filter(user =>
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredTopics = trendingTopics.filter(topic =>
    topic.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const renderContent = () => {
    if (loading && !refreshing) {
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
          onRetry={refreshExplore}
        />
      )
    }

    switch (activeTab) {
      case 'trending':
        return (
          <FlatList
            data={filteredTopics}
            renderItem={({ item, index }) => (
              <TrendingTopicCard
                topic={item}
                rank={index + 1}
                onPress={() => {/* Handle topic press */}}
              />
            )}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )
      
      case 'users':
        return (
          <FlatList
            data={filteredUsers}
            renderItem={({ item }) => (
              <UserCard
                user={item}
                onFollow={handleFollow}
                onUnfollow={handleUnfollow}
                onPress={() => {/* Handle user profile press */}}
              />
            )}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )
      
      default:
        return (
          <EmptyState
            icon="search"
            title="Nothing here yet"
            message="Try searching for something else"
          />
        )
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search people or topics..."
          style={styles.searchBar}
        />
        
        <SegmentedControl
          segments={[
            { label: 'Trending', value: 'trending' },
            { label: 'People', value: 'users' },
            { label: 'Topics', value: 'topics' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          style={styles.segmentedControl}
        />
      </View>

      {renderContent()}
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
  searchBar: {
    marginBottom: 16,
  },
  segmentedControl: {
    marginBottom: 8,
  },
  listContent: {
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
})