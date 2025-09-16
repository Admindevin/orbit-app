import { useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/store/store'
import {
  fetchPosts,
  fetchMorePosts,
  createPost,
  likePost,
  unlikePost,
  addComment,
  deletePost,
  fetchPostById,
  fetchTrendingPosts,
  fetchUserPosts,
  fetchComments
} from '@/store/slices/posts.slice'
import { api } from '@/services/api'
import { useNotification } from '@/contexts/NotificationContext'

export const usePosts = () => {
  const dispatch = useDispatch<AppDispatch>()
  const {
    posts,
    trendingPosts,
    currentPost,
    comments,
    loading,
    loadingMore,
    hasMore,
    error
  } = useSelector((state: RootState) => state.posts)
  
  const { showNotification } = useNotification()
  const [uploadProgress, setUploadProgress] = useState(0)

  const loadPosts = useCallback(async (page = 1) => {
    try {
      await dispatch(fetchPosts({ page })).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to load posts', 'error')
    }
  }, [dispatch, showNotification])

  const loadMore = useCallback(async () => {
    if (hasMore && !loadingMore) {
      try {
        await dispatch(fetchMorePosts()).unwrap()
      } catch (error: any) {
        showNotification(error.message || 'Failed to load more posts', 'error')
      }
    }
  }, [dispatch, hasMore, loadingMore, showNotification])

  const loadTrendingPosts = useCallback(async () => {
    try {
      await dispatch(fetchTrendingPosts()).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to load trending posts', 'error')
    }
  }, [dispatch, showNotification])

  const loadUserPosts = useCallback(async (userId: string) => {
    try {
      await dispatch(fetchUserPosts(userId)).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to load user posts', 'error')
    }
  }, [dispatch, showNotification])

  const loadPost = useCallback(async (postId: string) => {
    try {
      await dispatch(fetchPostById(postId)).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to load post', 'error')
    }
  }, [dispatch, showNotification])

  const loadComments = useCallback(async (postId: string) => {
    try {
      await dispatch(fetchComments(postId)).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to load comments', 'error')
    }
  }, [dispatch, showNotification])

  const createNewPost = useCallback(async (content: string, media: any[] = []) => {
    try {
      const formData = new FormData()
      formData.append('content', content)
      
      media.forEach((file, index) => {
        formData.append('media', {
          uri: file.uri,
          type: file.type,
          name: file.fileName || `media-${index}.jpg`
        } as any)
      })

      await dispatch(createPost(formData)).unwrap()
      showNotification('Post created successfully', 'success')
      return true
    } catch (error: any) {
      showNotification(error.message || 'Failed to create post', 'error')
      return false
    }
  }, [dispatch, showNotification])

  const handleLike = useCallback(async (postId: string) => {
    try {
      await dispatch(likePost(postId)).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to like post', 'error')
    }
  }, [dispatch, showNotification])

  const handleUnlike = useCallback(async (postId: string) => {
    try {
      await dispatch(unlikePost(postId)).unwrap()
    } catch (error: any) {
      showNotification(error.message || 'Failed to unlike post', 'error')
    }
  }, [dispatch, showNotification])

  const handleAddComment = useCallback(async (postId: string, content: string) => {
    try {
      await dispatch(addComment({ postId, content })).unwrap()
      showNotification('Comment added', 'success')
      return true
    } catch (error: any) {
      showNotification(error.message || 'Failed to add comment', 'error')
      return false
    }
  }, [dispatch, showNotification])

  const handleDeletePost = useCallback(async (postId: string) => {
    try {
      await dispatch(deletePost(postId)).unwrap()
      showNotification('Post deleted', 'success')
      return true
    } catch (error: any) {
      showNotification(error.message || 'Failed to delete post', 'error')
      return false
    }
  }, [dispatch, showNotification])

  const refreshPosts = useCallback(async () => {
    await loadPosts(1)
  }, [loadPosts])

  return {
    // State
    posts,
    trendingPosts,
    currentPost,
    comments,
    loading,
    loadingMore,
    hasMore,
    error,
    uploadProgress,
    
    // Actions
    loadPosts,
    loadMore,
    loadTrendingPosts,
    loadUserPosts,
    loadPost,
    loadComments,
    createPost: createNewPost,
    likePost: handleLike,
    unlikePost: handleUnlike,
    addComment: handleAddComment,
    deletePost: handleDeletePost,
    refreshPosts,
    
    // Utilities
    setUploadProgress,
  }
}