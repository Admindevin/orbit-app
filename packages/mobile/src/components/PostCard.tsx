import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { formatRelativeTime, formatNumber } from '@/utils/helpers'
import { useTheme } from '@/contexts/ThemeContext'
import { Icon } from './Icon'
import { MediaGrid } from './MediaGrid'
import { UserAvatar } from './UserAvatar'

interface PostCardProps {
  post: any
  expanded?: boolean
  onPress?: () => void
  onLike?: () => void
  onComment?: () => void
  onRepost?: () => void
  onShare?: () => void
  style?: any
  showTrendingBadge?: boolean
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  expanded = false,
  onPress,
  onLike,
  onComment,
  onRepost,
  onShare,
  style,
  showTrendingBadge = false
}) => {
  const [imageError, setImageError] = useState(false)
  const { likePost, deletePost } = usePosts()
  const { user: currentUser } = useAuth()
  const { theme } = useTheme()
  const navigation = useNavigation()

  const isOwnPost = post.user.id === currentUser?.id

  const handleLike = async () => {
    try {
      await likePost(post.id)
      onLike?.()
    } catch (error) {
      console.error('Failed to like post:', error)
    }
  }

  const handleComment = () => {
    if (onComment) {
      onComment()
    } else {
      navigation.navigate('PostDetail' as never, { postId: post.id })
    }
  }

  const handleRepost = () => {
    onRepost?.()
    // Implement repost logic
  }

  const handleShare = () => {
    onShare?.()
    // Implement share logic
  }

  const handleDelete = () => {
    Alert.alert(
      'Delete Post',
      'Are you sure you want to delete this post?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePost(post.id)
            } catch (error) {
              console.error('Failed to delete post:', error)
            }
          }
        }
      ]
    )
  }

  const handleUserPress = () => {
    navigation.navigate('Profile' as never, { userId: post.user.id })
  }

  const handleImageError = () => {
    setImageError(true)
  }

  const renderContent = () => {
    if (post.media && post.media.length > 0 && !imageError) {
      return (
        <MediaGrid
          media={post.media}
          onError={handleImageError}
          style={styles.media}
        />
      )
    }

    return (
      <Text
        style={[styles.content, { color: theme.colors.text }]}
        numberOfLines={expanded ? undefined : 3}
      >
        {post.content}
      </Text>
    )
  }

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }, style]}
      onPress={onPress}
      activeOpacity={0.95}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={handleUserPress} style={styles.userInfo}>
          <UserAvatar user={post.user} size={40} />
          <View style={styles.userDetails}>
            <Text style={[styles.userName, { color: theme.colors.text }]}>
              {post.user.fullName}
            </Text>
            <Text style={[styles.userHandle, { color: theme.colors.textSecondary }]}>
              @{post.user.username}
              {' · '}
              {formatRelativeTime(new Date(post.createdAt))}
            </Text>
          </View>
        </TouchableOpacity>

        {showTrendingBadge && (
          <View style={[styles.trendingBadge, { backgroundColor: theme.colors.primary }]}>
            <Icon name="trending-up" size={12} color="#fff" />
            <Text style={styles.trendingText}>Trending</Text>
          </View>
        )}

        {isOwnPost && (
          <TouchableOpacity onPress={handleDelete} style={styles.moreButton}>
            <Icon name="more-horizontal" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.body}>
        {renderContent()}
        
        {post.tags && post.tags.length > 0 && (
          <View style={styles.tags}>
            {post.tags.map((tag: string) => (
              <Text key={tag} style={[styles.tag, { color: theme.colors.primary }]}>
                #{tag}
              </Text>
            ))}
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.actionButton, post.isLiked && styles.actionButtonActive]}
          onPress={handleLike}
        >
          <Icon
            name={post.isLiked ? 'heart' : 'heart-outline'}
            size={20}
            color={post.isLiked ? theme.colors.error : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.actionCount,
              { color: post.isLiked ? theme.colors.error : theme.colors.textSecondary }
            ]}
          >
            {formatNumber(post.likes)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleComment}
        >
          <Icon
            name="message-circle"
            size={20}
            color={theme.colors.textSecondary}
          />
          <Text style={[styles.actionCount, { color: theme.colors.textSecondary }]}>
            {formatNumber(post.comments)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, post.isReposted && styles.actionButtonActive]}
          onPress={handleRepost}
        >
          <Icon
            name="repeat"
            size={20}
            color={post.isReposted ? theme.colors.success : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.actionCount,
              { color: post.isReposted ? theme.colors.success : theme.colors.textSecondary }
            ]}
          >
            {formatNumber(post.reposts)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleShare}
        >
          <Icon
            name="share"
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userDetails: {
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  userHandle: {
    fontSize: 14,
  },
  trendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  trendingText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  moreButton: {
    padding: 4,
    marginLeft: 8,
  },
  body: {
    marginBottom: 16,
  },
  content: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 12,
  },
  media: {
    marginBottom: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  tag: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  actionButtonActive: {
    // Additional styles for active state
  },
  actionCount: {
    fontSize: 14,
    marginLeft: 4,
    minWidth: 20,
    textAlign: 'center',
  },
})