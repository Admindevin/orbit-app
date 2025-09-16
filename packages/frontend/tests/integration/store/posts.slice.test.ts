import { configureStore } from '@reduxjs/toolkit'
import postsReducer, {
  fetchPosts,
  createPost,
  likePost,
  addComment,
  deletePost,
  updatePostRealtime
} from '@/store/slices/posts.slice'
import { api } from '@/lib/api'

// Mock the API
jest.mock('@/lib/api')

const mockApi = api as jest.Mocked<typeof api>

describe('posts slice', () => {
  let store: ReturnType<typeof configureStore>

  const mockPost = {
    id: '1',
    content: 'Test post',
    user: {
      id: '1',
      username: 'testuser',
      fullName: 'Test User',
      avatar: '/avatar.jpg',
      isVerified: true
    },
    likes: 10,
    comments: 5,
    reposts: 2,
    views: 100,
    createdAt: '2023-01-01T00:00:00Z',
    updatedAt: '2023-01-01T00:00:00Z',
    media: [],
    tags: ['test'],
    mentions: [],
    isLiked: false,
    isReposted: false,
    isBookmarked: false,
    isEdited: false,
    privacy: 'public',
    url: '/post/1'
  }

  beforeEach(() => {
    store = configureStore({
      reducer: {
        posts: postsReducer
      }
    })
    
    jest.clearAllMocks()
  })

  it('should handle initial state', () => {
    expect(store.getState().posts).toEqual({
      posts: [],
      trendingPosts: [],
      currentPost: null,
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: null,
      page: 1
    })
  })

  it('should handle fetchPosts.fulfilled', async () => {
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    
    await store.dispatch(fetchPosts({ page: 1 }))
    
    const state = store.getState().posts
    expect(state.posts).toEqual([mockPost])
    expect(state.hasMore).toBe(true)
    expect(state.loading).toBe(false)
    expect(state.page).toBe(1)
  })

  it('should handle createPost.fulfilled', async () => {
    const formData = new FormData()
    formData.append('content', 'New post')
    
    mockApi.post.mockResolvedValueOnce(mockPost)
    
    await store.dispatch(createPost(formData))
    
    const state = store.getState().posts
    expect(state.posts).toEqual([mockPost])
  })

  it('should handle likePost.fulfilled', async () => {
    // First add a post
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    await store.dispatch(fetchPosts({ page: 1 }))
    
    // Then like it
    const likedPost = { ...mockPost, isLiked: true, likes: 11 }
    mockApi.post.mockResolvedValueOnce(likedPost)
    
    await store.dispatch(likePost('1'))
    
    const state = store.getState().posts
    expect(state.posts[0].isLiked).toBe(true)
    expect(state.posts[0].likes).toBe(11)
  })

  it('should handle addComment.fulfilled', async () => {
    // First add a post
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    await store.dispatch(fetchPosts({ page: 1 }))
    
    // Then add comment
    const commentedPost = { ...mockPost, comments: 6 }
    mockApi.post.mockResolvedValueOnce({
      post: commentedPost,
      comment: {
        id: '1',
        content: 'Test comment',
        user: mockPost.user,
        postId: '1',
        likes: 0,
        replies: 0,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
        isLiked: false,
        isEdited: false,
        parentId: undefined,
        mentions: []
      }
    })
    
    await store.dispatch(addComment({ postId: '1', content: 'Test comment' }))
    
    const state = store.getState().posts
    expect(state.posts[0].comments).toBe(6)
  })

  it('should handle deletePost.fulfilled', async () => {
    // First add a post
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    await store.dispatch(fetchPosts({ page: 1 }))
    
    // Then delete it
    mockApi.delete.mockResolvedValueOnce({})
    
    await store.dispatch(deletePost('1'))
    
    const state = store.getState().posts
    expect(state.posts).toEqual([])
  })

  it('should handle updatePostRealtime', () => {
    // First add a post
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    await store.dispatch(fetchPosts({ page: 1 }))
    
    // Then update it in realtime
    store.dispatch(updatePostRealtime({
      id: '1',
      likes: 15,
      isLiked: true
    }))
    
    const state = store.getState().posts
    expect(state.posts[0].likes).toBe(15)
    expect(state.posts[0].isLiked).toBe(true)
  })

  it('should handle fetchPosts.rejected', async () => {
    const errorMessage = 'Failed to fetch posts'
    mockApi.get.mockRejectedValueOnce(new Error(errorMessage))
    
    await store.dispatch(fetchPosts({ page: 1 }))
    
    const state = store.getState().posts
    expect(state.error).toBe(errorMessage)
    expect(state.loading).toBe(false)
  })

  it('should handle loading states', async () => {
    // Test pending state
    store.dispatch(fetchPosts.pending('', { page: 1 }))
    
    let state = store.getState().posts
    expect(state.loading).toBe(true)
    
    // Test fulfilled state
    const mockResponse = {
      posts: [mockPost],
      hasMore: true
    }
    
    mockApi.get.mockResolvedValueOnce(mockResponse)
    await store.dispatch(fetchPosts({ page: 1 }))
    
    state = store.getState().posts
    expect(state.loading).toBe(false)
  })

  it('should handle pagination correctly', async () => {
    const firstPagePosts = [{ ...mockPost, id: '1' }]
    const secondPagePosts = [{ ...mockPost, id: '2' }]
    
    // First page
    mockApi.get.mockResolvedValueOnce({
      posts: firstPagePosts,
      hasMore: true
    })
    
    await store.dispatch(fetchPosts({ page: 1 }))
    
    let state = store.getState().posts
    expect(state.posts).toEqual(firstPagePosts)
    expect(state.page).toBe(1)
    expect(state.hasMore).toBe(true)
    
    // Second page
    mockApi.get.mockResolvedValueOnce({
      posts: secondPagePosts,
      hasMore: false
    })
    
    await store.dispatch(fetchPosts({ page: 2 }))
    
    state = store.getState().posts
    expect(state.posts).toEqual([...firstPagePosts, ...secondPagePosts])
    expect(state.page).toBe(2)
    expect(state.hasMore).toBe(false)
  })
})