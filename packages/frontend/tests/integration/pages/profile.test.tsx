import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useParams } from 'next/navigation'
import ProfilePage from '@/app/(routes)/profile/[username]/page'
import { usePosts } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'

// Mock dependencies
jest.mock('next/navigation')
jest.mock('@/hooks/usePosts')
jest.mock('@/hooks/useAuth')

const mockUseParams = useParams as jest.MockedFunction<typeof useParams>
const mockUsePosts = usePosts as jest.MockedFunction<typeof usePosts>
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>

describe('ProfilePage', () => {
  const mockUserPosts = [
    {
      id: '1',
      content: 'User post 1',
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
    mockUseParams.mockReturnValue({ username: 'testuser' } as any)
    
    mockUseAuth.mockReturnValue({
      user: {
        id: '1',
        username: 'testuser',
        email: 'test@example.com',
        fullName: 'Test User',
        followers: 100,
        following: 50,
        posts: 25,
        isVerified: true,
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
      posts: mockUserPosts,
      trendingPosts: [],
      currentPost: null,
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      createPost: jest.fn(),
      likePost: jest.fn(),
      commentOnPost: jest.fn(),
      deletePost: jest.fn(),
      getPost: jest.fn(),
      loadMorePosts: jest.fn(),
      loadUserPosts: jest.fn().mockResolvedValue(mockUserPosts),
      refreshPosts: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders profile information', async () => {
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByText('Test User')).toBeInTheDocument()
      expect(screen.getByText('@testuser')).toBeInTheDocument()
      expect(screen.getByText('100')).toBeInTheDocument() // Followers
      expect(screen.getByText('50')).toBeInTheDocument()  // Following
      expect(screen.getByText('25')).toBeInTheDocument()  // Posts
    })
  })

  it('renders user posts', async () => {
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByText('User post 1')).toBeInTheDocument()
    })
  })

  it('shows follow button for other users', async () => {
    mockUseParams.mockReturnValue({ username: 'otheruser' } as any)
    mockUseAuth.mockReturnValue({
      user: {
        id: '2',
        username: 'currentuser',
        email: 'current@example.com',
        fullName: 'Current User',
        followers: 10,
        following: 5,
        posts: 2,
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
    
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Follow' })).toBeInTheDocument()
    })
  })

  it('shows edit profile button for own profile', async () => {
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Edit Profile' })).toBeInTheDocument()
    })
  })

  it('shows loading state', async () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      loading: true
    } as any)
    
    render(<ProfilePage />)
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
  })

  it('shows error state', async () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      error: 'Failed to load profile'
    } as any)
    
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByText('Failed to load profile')).toBeInTheDocument()
    })
  })

  it('shows empty state when no posts', async () => {
    mockUsePosts.mockReturnValue({
      ...mockUsePosts(),
      posts: []
    } as any)
    
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByText('No posts yet')).toBeInTheDocument()
    })
  })

  it('handles tab navigation', async () => {
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByText('Posts')).toBeInTheDocument()
      expect(screen.getByText('Media')).toBeInTheDocument()
      expect(screen.getByText('Likes')).toBeInTheDocument()
    })
    
    fireEvent.click(screen.getByText('Media'))
    expect(screen.getByText('Media posts will appear here')).toBeInTheDocument()
    
    fireEvent.click(screen.getByText('Likes'))
    expect(screen.getByText('Liked posts will appear here')).toBeInTheDocument()
  })

  it('shows verified badge for verified users', async () => {
    render(<ProfilePage />)
    
    await waitFor(() => {
      expect(screen.getByTestId('verified-badge')).toBeInTheDocument()
    })
  })
})