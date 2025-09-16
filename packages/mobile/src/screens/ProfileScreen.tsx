import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator
} from 'react-native'
import { useAuth } from '@/hooks/useAuth'
import { usePosts } from '@/hooks/usePosts'
import { useUsers } from '@/hooks/useUsers'
import { ProfileHeader } from '@/components/ProfileHeader'
import { PostCard } from '@/components/PostCard'
import { ProfileStats } from '@/components/ProfileStats'
import { ProfileActions } from '@/components/ProfileActions'
import { TabView } from '@/components/TabView'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'
import { useNavigation } from '@react-navigation/native'

type ProfileTab = 'posts' | 'media' | 'likes' | 'reposts'

export const ProfileScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts')
  const [refreshing, setRefreshing] = useState(false)
  
  const { user: currentUser } = useAuth()
  const { user, loading: userLoading, error: userError, refreshUser } = useUsers()
  const { posts, loading: postsLoading, error: postsError, refreshUserPosts } = usePosts()
  
  const { theme } = useTheme()
  const navigation = useNavigation()

  const isOwnProfile = !user || user.id === currentUser?.id
  const profileUser = user || currentUser

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    await Promise.all([refreshUser(), refreshUserPosts()])
    setRefreshing(false)
  }, [refreshUser, refreshUserPosts])

  const handleEditProfile = useCallback(() => {
    navigation.navigate('EditProfile' as never)
  }, [navigation])

  const handleFollow = useCallback(async () => {
    // Follow logic would be implemented here
  }, [])

  const handleMessage = useCallback(() => {
    navigation.navigate('Conversation' as never, { userId: profileUser?.id })
  }, [navigation, profileUser])

  const renderContent = () => {
    if (userLoading || postsLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      )
    }

    if (userError || postsError) {
      return (
        <ErrorState
          message={userError || postsError || 'Failed to load profile'}
          onRetry={handleRefresh}
        />
      )
    }

    if (activeTab === 'posts') {
      if (posts.length === 0) {
        return (
          <EmptyState
            icon="post"
            title="No posts yet"
            message={isOwnProfile ? "You haven't posted anything yet" : "This user hasn't posted anything yet"}
          />
        )
      }

      return posts.map(post => (
        <PostCard
          key={post.id}
          post={post}
          onPress={() => navigation.navigate('PostDetail' as never, { postId: post.id })}
        />
      ))
    }

    // Other tabs would be implemented similarly
    return (
      <EmptyState
        icon="image"
        title="Coming soon"
        message="This section is under development"
      />
    )
  }

  if (!profileUser) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ErrorState
          message="User not found"
          onRetry={handleRefresh}
        />
      </View>
    )
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[theme.colors.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <ProfileHeader
        user={profileUser}
        isOwnProfile={isOwnProfile}
      />
      
      <ProfileStats
        posts={profileUser.posts}
        followers={profileUser.followers}
        following={profileUser.following}
      />
      
      <ProfileActions
        isOwnProfile={isOwnProfile}
        isFollowing={profileUser.isFollowing}
        onEditProfile={handleEditProfile}
        onFollow={handleFollow}
        onMessage={handleMessage}
      />
      
      <TabView
        tabs={[
          { label: 'Posts', value: 'posts' },
          { label: 'Media', value: 'media' },
          { label: 'Likes', value: 'likes' },
          { label: 'Reposts', value: 'reposts' },
        ]}
        value={activeTab}
        onChange={setActiveTab}
      />
      
      <View style={styles.content}>
        {renderContent()}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  content: {
    padding: 16,
  },
})