import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { formatRelativeTime } from '@/utils/helpers'
import { useTheme } from '@/contexts/ThemeContext'
import { UserAvatar } from './UserAvatar'
import { Icon } from './Icon'
import { Button } from './Button'

interface CommentSectionProps {
  postId: string
  onCommentPress?: () => void
  expanded?: boolean
  maxComments?: number
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  postId,
  onCommentPress,
  expanded = false,
  maxComments = 3
}) => {
  const [showAll, setShowAll] = useState(expanded)
  const { comments, loading, error, loadComments } = usePosts()
  const { user } = useAuth()
  const { theme } = useTheme()

  const postComments = comments[postId] || []
  const displayedComments = showAll ? postComments : postComments.slice(0, maxComments)
  const hasMoreComments = postComments.length > maxComments

  const handleLoadMore = useCallback(() => {
    if (!showAll) {
      setShowAll(true)
    } else {
      loadComments(postId)
    }
  }, [showAll, loadComments, postId])

  const handleCommentPress = useCallback(() => {
    if (onCommentPress) {
      onCommentPress()
    } else if (user) {
      // Default behavior: focus comment input
    } else {
      // Navigate to login
    }
  }, [onCommentPress, user])

  const renderComment = useCallback(({ item }: { item: any }) => (
    <View style={[styles.comment, { borderBottomColor: theme.colors.border }]}>
      <UserAvatar user={item.user} size={32} />
      
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={[styles.userName, { color: theme.colors.text }]}>
            {item.user.fullName}
          </Text>
          <Text style={[styles.timestamp, { color: theme.colors.textSecondary }]}>
            {formatRelativeTime(new Date(item.createdAt))}
          </Text>
        </View>
        
        <Text style={[styles.commentText, { color: theme.colors.text }]}>
          {item.content}
        </Text>
        
        <View style={styles.commentActions}>
          <TouchableOpacity style={styles.commentAction}>
            <Icon name="heart-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.actionCount, { color: theme.colors.textSecondary }]}>
              {item.likes}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.commentAction}>
            <Icon name="message-circle" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.actionCount, { color: theme.colors.textSecondary }]}>
              {item.replies}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  ), [theme])

  if (loading && postComments.length === 0) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    )
  }

  if (error && postComments.length === 0) {
    return (
      <View style={styles.error}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>
          Failed to load comments
        </Text>
        <Button
          title="Retry"
          onPress={() => loadComments(postId)}
          size="sm"
          variant="outline"
        />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {postComments.length > 0 && (
        <FlatList
          data={displayedComments}
          renderItem={renderComment}
          keyExtractor={(item) => item.id}
          scrollEnabled={expanded}
          style={expanded ? styles.expandedList : styles.collapsedList}
        />
      )}
      
      <View style={styles.footer}>
        {hasMoreComments && !showAll && (
          <TouchableOpacity onPress={() => setShowAll(true)}>
            <Text style={[styles.showMore, { color: theme.colors.primary }]}>
              View {postComments.length - maxComments} more comments
            </Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.commentButton, { backgroundColor: theme.colors.background }]}
          onPress={handleCommentPress}
        >
          <UserAvatar user={user} size={32} />
          <Text style={[styles.commentPrompt, { color: theme.colors.textSecondary }]}>
            Write a comment...
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  loading: {
    padding: 16,
    alignItems: 'center',
  },
  error: {
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  expandedList: {
    maxHeight: 300,
  },
  collapsedList: {
    maxHeight: 150,
  },
  comment: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
  },
  commentContent: {
    flex: 1,
    marginLeft: 12,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  timestamp: {
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentActions: {
    flexDirection: 'row',
    gap: 16,
  },
  commentAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionCount: {
    fontSize: 12,
  },
  footer: {
    padding: 12,
    gap: 12,
  },
  showMore: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  commentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 24,
    gap: 12,
  },
  commentPrompt: {
    fontSize: 14,
    flex: 1,
  },
})