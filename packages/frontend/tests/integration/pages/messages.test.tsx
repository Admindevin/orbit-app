import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import MessagesPage from '@/app/(routes)/messages/page'
import { useAuth } from '@/hooks/useAuth'
import { useSocket } from '@/hooks/useSocket'

// Mock dependencies
jest.mock('@/hooks/useAuth')
jest.mock('@/hooks/useSocket')

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>
const mockUseSocket = useSocket as jest.MockedFunction<typeof useSocket>

describe('MessagesPage', () => {
  const mockConversations = [
    {
      id: '1',
      participants: [
        {
          id: '2',
          username: 'johndoe',
          fullName: 'John Doe',
          avatar: '/john.jpg',
          isOnline: true,
          lastSeen: undefined
        }
      ],
      lastMessage: {
        id: '1',
        content: 'Hello there!',
        sender: {
          id: '2',
          username: 'johndoe',
          fullName: 'John Doe',
          avatar: '/john.jpg',
          isOnline: true,
          lastSeen: undefined
        },
        conversationId: '1',
        isRead: false,
        createdAt: '2023-01-01T10:00:00Z',
        updatedAt: '2023-01-01T10:00:00Z',
        type: 'text' as const,
        deleted: false
      },
      unreadCount: 1,
      createdAt: '2023-01-01T00:00:00Z',
      updatedAt: '2023-01-01T10:00:00Z',
      isGroup: false,
      settings: {
        mute: false,
        archive: false,
        disappear: false
      }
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

    mockUseSocket.mockReturnValue({
      connected: true,
      connect: jest.fn(),
      disconnect: jest.fn(),
      sendMessage: jest.fn(),
      joinConversation: jest.fn(),
      leaveConversation: jest.fn(),
      markAsRead: jest.fn(),
      emit: jest.fn()
    } as any)
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it('renders conversations list', () => {
    render(<MessagesPage />)
    
    expect(screen.getByText('Messages')).toBeInTheDocument()
    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('Hello there!')).toBeInTheDocument()
    expect(screen.getByTestId('unread-count')).toHaveTextContent('1')
  })

  it('selects a conversation', () => {
    render(<MessagesPage />)
    
    fireEvent.click(screen.getByText('John Doe'))
    
    expect(screen.getByText('Hello there!')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Type a message...')).toBeInTheDocument()
  })

  it('sends a message', async () => {
    const mockSendMessage = jest.fn()
    mockUseSocket.mockReturnValue({
      ...mockUseSocket(),
      sendMessage: mockSendMessage
    } as any)
    
    render(<MessagesPage />)
    
    // Select conversation
    fireEvent.click(screen.getByText('John Doe'))
    
    // Send message
    const messageInput = screen.getByPlaceholderText('Type a message...')
    const sendButton = screen.getByRole('button', { name: 'Send' })
    
    fireEvent.change(messageInput, { target: { value: 'Test message' } })
    fireEvent.click(sendButton)
    
    await waitFor(() => {
      expect(mockSendMessage).toHaveBeenCalledWith('1', 'Test message')
    })
    
    expect(messageInput).toHaveValue('')
  })

  it('shows empty state when no conversations', () => {
    // Mock empty conversations
    const emptyProps = {
      conversations: [],
      currentConversation: null,
      messages: {},
      loading: false,
      error: null,
      hasMore: {}
    }
    
    render(<MessagesPage {...emptyProps} />)
    
    expect(screen.getByText('No conversations yet')).toBeInTheDocument()
    expect(screen.getByText('Start a conversation to see messages here')).toBeInTheDocument()
  })

  it('shows loading state', () => {
    render(<MessagesPage loading={true} />)
    
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
  })

  it('shows connection status', () => {
    mockUseSocket.mockReturnValue({
      ...mockUseSocket(),
      connected: false
    } as any)
    
    render(<MessagesPage />)
    
    expect(screen.getByText('Connecting...')).toBeInTheDocument()
  })

  it('starts new conversation', () => {
    render(<MessagesPage />)
    
    fireEvent.click(screen.getByTestId('new-conversation'))
    
    expect(screen.getByPlaceholderText('Search users...')).toBeInTheDocument()
  })

  it('searches conversations', () => {
    render(<MessagesPage />)
    
    const searchInput = screen.getByPlaceholderText('Search conversations...')
    fireEvent.change(searchInput, { target: { value: 'john' } })
    
    expect(screen.getByText('John Doe')).toBeInTheDocument()
  })

  it('shows message timestamps', () => {
    render(<MessagesPage />)
    
    expect(screen.getByText('10:00 AM')).toBeInTheDocument()
  })

  it('handles message sending errors', async () => {
    const mockSendMessage = jest.fn().mockRejectedValue(new Error('Send failed'))
    mockUseSocket.mockReturnValue({
      ...mockUseSocket(),
      sendMessage: mockSendMessage
    } as any)
    
    render(<MessagesPage />)
    
    // Select conversation and try to send
    fireEvent.click(screen.getByText('John Doe'))
    
    const messageInput = screen.getByPlaceholderText('Type a message...')
    const sendButton = screen.getByRole('button', { name: 'Send' })
    
    fireEvent.change(messageInput, { target: { value: 'Test message' } })
    fireEvent.click(sendButton)
    
    await waitFor(() => {
      expect(screen.getByText('Failed to send message')).toBeInTheDocument()
    })
  })
})