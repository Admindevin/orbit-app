import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FeedPage from '@/app/(routes)/feed/page'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'

// Mock dependencies
jest.mock('@/hooks/usePosts')
jest.mock('@/hooks/useAuth')

const mockUsePosts = usePosts as jest.MockedFunction<typeof usePosts>
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>

describe('FeedPage', () => {
  const mockPosts = [
    {
      id: '1',
      content: 'First test post',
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
    },
    {
      id: '2',
      content: 'Second test post',
      user: {
        id: '2',
        username: 'johndoe',
        fullName: 'John Doe',
        avatar: '/john.jpg',
        isVerified: false
      },
      likes: 5,
      comments: 2,
      reposts: 1,
      views: 50,
      createdAt: '2023-01-02T00:00:00Z',
      updatedAt: '2023-01-02T00:00:00Z',
      media: [],
      tags: ['test'],
      mentions: [],
      isLiked: true,
      isReposted: false,
      isBookmarked: false,
      isEdited: false,
      privacy: 'public',
      url: '/post/2'
    }
  ]

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: {
        id: '1',
        username: 'testuser',
        email: 'test@example.com',
        fullName: 'Test User',
        followers: 0,
        following: 0,
        posts: 0,
        isVerified: false,
        isPrivate: false,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z'
      },
      loading: false,
      error: null,
      isInitialized: true,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn(),
      clearError: jest.fn()
    } as any)

    mockUsePosts.mockReturnValue({
      posts: mockPosts,
      trendingPosts: [],
      currentPost: null,
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: null,
      createPost: jest.fn().mockResolvedValue({}),
      likePost: jest.fn(),
      commentOnPost: jest.fn(),
      deletePost: jest.fn(),
      getPost: jest.fn(),
      loadMorePosts: jest.fn(),
      loadUserPosts: jest.fn(),
      refreshPosts: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders feed with posts', () => {
    render(<FeedPage />)
    
    expect(screen.getByText('First test post')).toBeInTheDocument()
    expect(screen.getByText('Second test post')).toBeInTheDocument()
    expect(screen.getByText('Test User')).toBeInTheDocument()
    expect(screen.getByText('John Doe')).toBeInTheDocument()
  })

  it('renders post creation form', () => {
    render(<FeedPage />)
    
    expect(screen.getByPlaceholderText("What's happening?")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Post' })).toBeInTheDocument()
  })

  it('creates a new post', async () => {
    const mockCreatePost = jest.fn().mockResolvedValue({})
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      createPost: mockCreatePost
    } as any)
    
    render(<FeedPage />)
    
    const postContent = 'New test post content'
    
    fireEvent.input(screen.getByPlaceholderText("What's happening?"), {
      target: { value: postContent }
    })
    
    fireEvent.click(screen.getByRole('button', { name: 'Post' }))
    
    await waitFor(() => {
      expect(mockCreatePost).toHaveBeenCalledWith(postContent, undefined)
    })
  })

  it('likes a post', async () => {
    const mockLikePost = jest.fn()
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      likePost: mockLikePost
    } as any)
    
    render(<FeedPage />)
    
    const likeButtons = screen.getAllByTestId('like-button')
    fireEvent.click(likeButtons[0])
    
    expect(mockLikePost).toHaveBeenCalledWith('1')
  })

  it('shows loading state', () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      loading: true
    } as any)
    
    render(<FeedPage />)
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
  })

  it('shows error state', () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      error: 'Failed to load posts'
    } as any)
    
    render(<FeedPage />)
    
    expect(screen.getByText('Failed to load posts')).toBeInTheDocument()
  })

  it('shows empty state when no posts', () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      posts: []
    } as any)
    
    render(<FeedPage />)
    
    expect(screen.getByText('No posts yet')).toBeInTheDocument()
    expect(screen.getByText('Be the first to share something!')).toBeInTheDocument()
  })

  it('loads more posts when scrolling', async () => {
    const mockLoadMorePosts = jest.fn()
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      loadMorePosts: mockLoadMorePosts,
      hasMore: true
    } as any)
    
    render(<FeedPage />)
    
    // Simulate scroll to bottom
    fireEvent.scroll(window, { target: { scrollY: 1000 } })
    
    await waitFor(() => {
      expect(mockLoadMorePosts).toHaveBeenCalled()
    })
  })

  it('displays post metrics correctly', () => {
    render(<FeedPage />)
    
    expect(screen.getByTestId('like-count-1')).toHaveTextContent('10')
    expect(screen.getByTestId('comment-count-1')).toHaveTextContent('5')
    expect(screen.getByTestId('repost-count-1')).toHaveTextContent('2')
    
    expect(screen.getByTestId('like-count-2')).toHaveTextContent('5')
    expect(screen.getByTestId('comment-count-2')).toHaveTextContent('2')
    expect(screen.getByTestId('repost-count-2')).toHaveTextContent('1')
  })
})