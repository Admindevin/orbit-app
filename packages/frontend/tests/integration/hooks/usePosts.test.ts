import { renderHook, act } from '@testing-library/react'
import { usePosts } from '@/hooks/usePosts'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  fetchPosts,
  createPost,
  likePost,
  addComment
} from '@/store/slices/posts.slice'

// Mock the store hooks
jest.mock('@/store/hooks')
jest.mock('@/store/slices/posts.slice')

const mockDispatch = jest.fn()
const mockUseAppDispatch = useAppDispatch as jest.MockedFunction<typeof useAppDispatch>
const mockUseAppSelector = useAppSelector as jest.MockedFunction<typeof useAppSelector>

describe('usePosts', () => {
  const mockPosts = [
    {
      id: '1',
      content: 'Test post 1',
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
  ]

  beforeEach(() => {
    mockUseAppDispatch.mockReturnValue(mockDispatch)
    mockUseAppSelector.mockReturnValue({
      posts: mockPosts,
      trendingPosts: [],
      currentPost: null,
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: null,
      page: 1
    })
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('should return posts from store', () => {
    const { result } = renderHook(() => usePosts())
    expect(result.current.posts).toEqual(mockPosts)
  })

  it('should call fetchPosts on mount', () => {
    const mockFetchPosts = fetchPosts as jest.MockedFunction<typeof fetchPosts>
    mockFetchPosts.mockReturnValue({ type: 'posts/fetchPosts' } as any)
    
    renderHook(() => usePosts())
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockFetchPosts).toHaveBeenCalledWith({ page: 1 })
  })

  it('should call createPost', async () => {
    const mockCreatePost = createPost as jest.MockedFunction<typeof createPost>
    mockCreatePost.mockReturnValue({ type: 'posts/createPost' } as any)
    
    const { result } = renderHook(() => usePosts())
    
    await act(async () => {
      await result.current.createPost('Test content')
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockCreatePost).toHaveBeenCalled()
  })

  it('should call likePost', async () => {
    const mockLikePost = likePost as jest.MockedFunction<typeof likePost>
    mockLikePost.mockReturnValue({ type: 'posts/likePost' } as any)
    
    const { result } = renderHook(() => usePosts())
    
    await act(async () => {
      await result.current.likePost('1')
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockLikePost).toHaveBeenCalledWith('1')
  })

  it('should call addComment', async () => {
    const mockAddComment = addComment as jest.MockedFunction<typeof addComment>
    mockAddComment.mockReturnValue({ type: 'posts/addComment' } as any)
    
    const { result } = renderHook(() => usePosts())
    
    await act(async () => {
      await result.current.commentOnPost('1', 'Test comment')
    })
    
    expect(mockDispatch).toHaveBeenCalled()
    expect(mockAddComment).toHaveBeenCalledWith({ postId: '1', content: 'Test comment' })
  })

  it('should load more posts', async () => {
    const { result } = renderHook(() => usePosts())
    
    await act(async () => {
      await result.current.loadMorePosts()
    })
    
    expect(mockDispatch).toHaveBeenCalled()
  })

  it('should refresh posts', async () => {
    const { result } = renderHook(() => usePosts())
    
    await act(async () => {
      await result.current.refreshPosts()
    })
    
    expect(mockDispatch).toHaveBeenCalled()
  })

  it('should handle loading states', () => {
    mockUseAppSelector.mockReturnValue({
      posts: mockPosts,
      trendingPosts: [],
      currentPost: null,
      loading: true,
      loadingMore: false,
      hasMore: true,
      error: null,
      page: 1
    })
    
    const { result } = renderHook(() => usePosts())
    expect(result.current.loading).toBe(true)
  })

  it('should handle error states', () => {
    const errorMessage = 'Failed to fetch posts'
    mockUseAppSelector.mockReturnValue({
      posts: mockPosts,
      trendingPosts: [],
      currentPost: null,
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: errorMessage,
      page: 1
    })
    
    const { result } = renderHook(() => usePosts())
    expect(result.current.error).toBe(errorMessage)
  })
})