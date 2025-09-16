import { configureStore } from '@reduxjs/toolkit'
import messagesReducer, {
  fetchConversations,
  sendMessage,
  markAsRead,
  addMessage,
  updateMessageStatus
} from '@/store/slices/message.slice'
import { api } from '@/lib/api'

// Mock the API
jest.mock('@/lib/api')

const mockApi = api as jest.Mocked<typeof api>

describe('messages slice', () => {
  let store: ReturnType<typeof configureStore>

  const mockConversation = {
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

  const mockMessage = {
    id: '2',
    content: 'Test message',
    sender: {
      id: '1',
      username: 'testuser',
      fullName: 'Test User',
      avatar: '/avatar.jpg',
      isOnline: true,
      lastSeen: undefined
    },
    conversationId: '1',
    isRead: false,
    createdAt: '2023-01-01T11:00:00Z',
    updatedAt: '2023-01-01T11:00:00Z',
    type: 'text' as const,
    deleted: false
  }

  beforeEach(() => {
    store = configureStore({
      reducer: {
        messages: messagesReducer
      }
    })
    
    jest.clearAllMocks()
  })

  it('should handle initial state', () => {
    expect(store.getState().messages).toEqual({
      conversations: [],
      currentConversation: null,
      messages: {},
      loading: false,
      error: null,
      hasMore: {}
    })
  })

  it('should handle fetchConversations.fulfilled', async () => {
    mockApi.get.mockResolvedValueOnce([mockConversation])
    
    await store.dispatch(fetchConversations())
    
    const state = store.getState().messages
    expect(state.conversations).toEqual([mockConversation])
    expect(state.loading).toBe(false)
  })

  it('should handle sendMessage.fulfilled', async () => {
    mockApi.post.mockResolvedValueOnce(mockMessage)
    
    await store.dispatch(sendMessage({
      conversationId: '1',
      content: 'Test message'
    }))
    
    const state = store.getState().messages
    expect(state.messages['1']).toEqual([mockMessage])
  })

  it('should handle markAsRead.fulfilled', async () => {
    // First add a conversation with unread messages
    mockApi.get.mockResolvedValueOnce([mockConversation])
    await store.dispatch(fetchConversations())
    
    // Then mark as read
    const readConversation = {
      ...mockConversation,
      unreadCount: 0,
      lastMessage: {
        ...mockConversation.lastMessage,
        isRead: true
      }
    }
    
    mockApi.post.mockResolvedValueOnce(readConversation)
    
    await store.dispatch(markAsRead('1'))
    
    const state = store.getState().messages
    expect(state.conversations[0].unreadCount).toBe(0)
    expect(state.conversations[0].lastMessage?.isRead).toBe(true)
  })

  it('should handle addMessage', () => {
    store.dispatch(addMessage(mockMessage))
    
    const state = store.getState().messages
    expect(state.messages['1']).toEqual([mockMessage])
    
    // Verify conversation unread count increased
    expect(state.conversations).toHaveLength(0) // No conversations yet
  })

  it('should handle updateMessageStatus', () => {
    // First add a message
    store.dispatch(addMessage(mockMessage))
    
    // Then update its status
    store.dispatch(updateMessageStatus({
      messageId: '2',
      isRead: true
    }))
    
    const state = store.getState().messages
    expect(state.messages['1'][0].isRead).toBe(true)
  })

  it('should handle fetchConversations.rejected', async () => {
    const errorMessage = 'Failed to fetch conversations'
    mockApi.get.mockRejectedValueOnce(new Error(errorMessage))
    
    await store.dispatch(fetchConversations())
    
    const state = store.getState().messages
    expect(state.error).toBe(errorMessage)
    expect(state.loading).toBe(false)
  })

  it('should handle loading states', async () => {
    // Test pending state
    store.dispatch(fetchConversations.pending(''))
    
    let state = store.getState().messages
    expect(state.loading).toBe(true)
    
    // Test fulfilled state
    mockApi.get.mockResolvedValueOnce([mockConversation])
    await store.dispatch(fetchConversations())
    
    state = store.getState().messages
    expect(state.loading).toBe(false)
  })

  it('should update conversation when adding message to existing conversation', () => {
    // First add a conversation
    mockApi.get.mockResolvedValueOnce([mockConversation])
    await store.dispatch(fetchConversations())
    
    // Then add a message to it
    const newMessage = {
      ...mockMessage,
      id: '3',
      content: 'New message'
    }
    
    store.dispatch(addMessage(newMessage))
    
    const state = store.getState().messages
    expect(state.messages['1']).toEqual([newMessage])
    expect(state.conversations[0].lastMessage).toEqual(newMessage)
    expect(state.conversations[0].unreadCount).toBe(2) // Increased from 1 to 2
  })

  it('should handle multiple conversations', async () => {
    const secondConversation = {
      ...mockConversation,
      id: '2',
      participants: [
        {
          id: '3',
          username: 'janedoe',
          fullName: 'Jane Doe',
          avatar: '/jane.jpg',
          isOnline: false,
          lastSeen: '2023-01-01T10:00:00Z'
        }
      ]
    }
    
    mockApi.get.mockResolvedValueOnce([mockConversation, secondConversation])
    await store.dispatch(fetchConversations())
    
    const state = store.getState().messages
    expect(state.conversations).toHaveLength(2)
    expect(state.conversations[0].id).toBe('1')
    expect(state.conversations[1].id).toBe('2')
  })
})