import { useState, useCallback, useEffect } from 'react'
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
  fetchUserPosts
} from '@/store/slices/posts.slice'
import { api } from '@/lib/api'

interface CreatePostData {
  content: string
  media?: File[]
}

interface CommentData {
  postId: string
  content: string
}

export const usePosts = () => {
  const dispatch = useDispatch<AppDispatch>()
  const {
    posts,
    trendingPosts,
    currentPost,
    loading,
    loadingMore,
    hasMore,
    error
  } = useSelector((state: RootState) => state.posts)

  const [page, setPage] = useState(1)

  // Load initial posts
  useEffect(() => {
    dispatch(fetchPosts({ page: 1 }))
    dispatch(fetchTrendingPosts())
  }, [dispatch])

  const loadMorePosts = useCallback(() => {
    if (hasMore && !loadingMore) {
      const nextPage = page + 1
      dispatch(fetchMorePosts({ page: nextPage }))
      setPage(nextPage)
    }
  }, [dispatch, page, hasMore, loadingMore])

  const createNewPost = useCallback(async (content: string, mediaFiles?: File[]) => {
    const formData = new FormData()
    formData.append('content', content)
    
    if (mediaFiles) {
      mediaFiles.forEach(file => {
        formData.append('media', file)
      })
    }

    const result = await dispatch(createPost(formData))
    return result
  }, [dispatch])

  const handleLikePost = useCallback(async (postId: string) => {
    const post = posts.find(p => p.id === postId)
    if (post?.isLiked) {
      await dispatch(unlikePost(postId))
    } else {
      await dispatch(likePost(postId))
    }
  }, [dispatch, posts])

  const handleAddComment = useCallback(async (postId: string, content: string) => {
    const result = await dispatch(addComment({ postId, content }))
    return result
  }, [dispatch])

  const handleDeletePost = useCallback(async (postId: string) => {
    const result = await dispatch(deletePost(postId))
    return result
  }, [dispatch])

  const getPostById = useCallback(async (postId: string) => {
    const result = await dispatch(fetchPostById(postId))
    return result
  }, [dispatch])

  const loadUserPosts = useCallback(async (username: string) => {
    const result = await dispatch(fetchUserPosts(username))
    return result
  }, [dispatch])

  // Infinite scroll handler
  const handleScroll = useCallback(() => {
    if (window.innerHeight + document.documentElement.scrollTop !== 
        document.documentElement.offsetHeight || loadingMore) {
      return
    }
    loadMorePosts()
  }, [loadMorePosts, loadingMore])

  // Add scroll event listener for infinite scroll
  useEffect(() => {
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  return {
    posts,
    trendingPosts,
    currentPost,
    loading,
    loadingMore,
    hasMore,
    error,
    createPost: createNewPost,
    likePost: handleLikePost,
    commentOnPost: handleAddComment,
    deletePost: handleDeletePost,
    getPost: getPostById,
    loadMorePosts,
    loadUserPosts,
    refreshPosts: () => dispatch(fetchPosts({ page: 1 }))
  }
}