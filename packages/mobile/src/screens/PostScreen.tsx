import React, { useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator
} from 'react-native'
import { RouteProp, useRoute } from '@react-navigation/native'
import { usePosts } from '@/hooks/usePosts'
import { PostCard } from '@/components/PostCard'
import { CommentSection } from '@/components/CommentSection'
import { CommentInput } from '@/components/CommentInput'
import { ErrorState } from '@/components/ErrorState'
import { useTheme } from '@/contexts/ThemeContext'
import { useAuth } from '@/hooks/useAuth'

type PostScreenRouteProp = RouteProp<{ PostDetail: { postId: string } }, 'PostDetail'>

export const PostScreen: React.FC = () => {
  const route = useRoute<PostScreenRouteProp>()
  const { postId } = route.params
  
  const [commenting, setCommenting] = useState(false)
  
  const { currentPost, loading, error, getPost, addComment } = usePosts()
  const { user } = useAuth()
  const { theme } = useTheme()

  const handleCommentSubmit = useCallback(async (content: string) => {
    if (!user) return
    
    try {
      await addComment(postId, content)
      setCommenting(false)
    } catch (err) {
      // Error handled by usePosts
    }
  }, [postId, addComment, user])

  const handleRetry = useCallback(() => {
    getPost(postId)
  }, [postId, getPost])

  React.useEffect(() => {
    getPost(postId)
  }, [postId, getPost])

  if (loading && !currentPost) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  if (error || !currentPost) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ErrorState
          message={error || 'Post not found'}
          onRetry={handleRetry}
        />
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <PostCard
          post={currentPost}
          expanded
          style={styles.postCard}
        />
        
        <CommentSection
          postId={postId}
          onCommentPress={() => setCommenting(true)}
        />
      </ScrollView>
      
      {user && (
        <CommentInput
          visible={commenting}
          onClose={() => setCommenting(false)}
          onSubmit={handleCommentSubmit}
          placeholder="Write a comment..."
          user={user}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  postCard: {
    marginBottom: 0,
  },
})