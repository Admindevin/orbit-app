import { render, screen, fireEvent } from '@testing-library/react'
import { PostCard } from '@/components/post/PostCard'
import { Post } from '@/types/post.types'

const mockPost: Post = {
  id: '1',
  content: 'This is a test post content',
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

describe('PostCard', () => {
  it('renders post content correctly', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByText(mockPost.content)).toBeInTheDocument()
  })

  it('renders user information', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByText(mockPost.user.fullName)).toBeInTheDocument()
    expect(screen.getByText(`@${mockPost.user.username}`)).toBeInTheDocument()
  })

  it('handles like action', () => {
    const handleLike = jest.fn()
    render(<PostCard post={mockPost} onLike={handleLike} />)
    
    fireEvent.click(screen.getByTestId('like-button'))
    expect(handleLike).toHaveBeenCalledWith(mockPost.id)
  })

  it('handles comment action', () => {
    const handleComment = jest.fn()
    render(<PostCard post={mockPost} onComment={handleComment} />)
    
    fireEvent.click(screen.getByTestId('comment-button'))
    expect(handleComment).toHaveBeenCalledWith(mockPost.id)
  })

  it('shows like count', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByTestId('like-count')).toHaveTextContent(mockPost.likes.toString())
  })

  it('shows comment count', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByTestId('comment-count')).toHaveTextContent(mockPost.comments.toString())
  })

  it('shows repost count', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByTestId('repost-count')).toHaveTextContent(mockPost.reposts.toString())
  })

  it('displays media when available', () => {
    const postWithMedia = {
      ...mockPost,
      media: [
        {
          id: '1',
          type: 'image' as const,
          url: '/test-image.jpg',
          altText: 'Test image'
        }
      ]
    }
    
    render(<PostCard post={postWithMedia} />)
    expect(screen.getByAltText('Test image')).toBeInTheDocument()
  })

  it('shows verified badge for verified users', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByTestId('verified-badge')).toBeInTheDocument()
  })

  it('formats date correctly', () => {
    render(<PostCard post={mockPost} />)
    expect(screen.getByTestId('post-date')).toHaveTextContent(/Jan 1, 2023/)
  })

  it('handles post options menu', () => {
    render(<PostCard post={mockPost} />)
    
    fireEvent.click(screen.getByTestId('options-button'))
    expect(screen.getByText('Delete')).toBeInTheDocument()
    expect(screen.getByText('Edit')).toBeInTheDocument()
    expect(screen.getByText('Report')).toBeInTheDocument()
  })
})