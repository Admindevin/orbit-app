import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { api } from '@/lib/api'

interface User {
  id: string
  username: string
  fullName: string
  avatar?: string
  isOnline: boolean
  lastSeen?: string
}

interface Message {
  id: string
  content: string
  sender: User
  conversationId: string
  isRead: boolean
  createdAt: string
  updatedAt: string
}

interface Conversation {
  id: string
  participants: User[]
  lastMessage?: Message
  unreadCount: number
  createdAt: string
  updatedAt: string
}

interface MessagesState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Record<string, Message[]>
  loading: boolean
  error: string | null
  hasMore: Record<string, boolean>
}

const initialState: MessagesState = {
  conversations: [],
  currentConversation: null,
  messages: {},
  loading: false,
  error: null,
  hasMore: {},
}

// Async thunks
export const fetchConversations = createAsyncThunk(
  'messages/fetchConversations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<Conversation[]>('/messages/conversations')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch conversations')
    }
  }
)

export const fetchConversation = createAsyncThunk(
  'messages/fetchConversation',
  async (conversationId: string, { rejectWithValue }) => {
    try {
      const response = await api.get<Conversation>(`/messages/conversations/${conversationId}`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch conversation')
    }
  }
)

export const fetchMessages = createAsyncThunk(
  'messages/fetchMessages',
  async ({ conversationId, page = 1 }: { conversationId: string; page?: number }, { rejectWithValue }) => {
    try {
      const response = await api.get<{ messages: Message[]; hasMore: boolean }>(
        `/messages/conversations/${conversationId}/messages`,
        { params: { page } }
      )
      return { conversationId, ...response }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch messages')
    }
  }
)

export const sendMessage = createAsyncThunk(
  'messages/sendMessage',
  async ({ conversationId, content }: { conversationId: string; content: string }, { rejectWithValue }) => {
    try {
      const response = await api.post<Message>(`/messages/conversations/${conversationId}/messages`, {
        content
      })
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to send message')
    }
  }
)

export const markAsRead = createAsyncThunk(
  'messages/markAsRead',
  async (conversationId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<Conversation>(`/messages/conversations/${conversationId}/read`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to mark messages as read')
    }
  }
)

export const createConversation = createAsyncThunk(
  'messages/createConversation',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<Conversation>('/messages/conversations', {
        participantId: userId
      })
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create conversation')
    }
  }
)

const messagesSlice = createSlice({
  name: 'messages',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const { conversationId } = action.payload
      
      // Add to messages list
      if (!state.messages[conversationId]) {
        state.messages[conversationId] = []
      }
      state.messages[conversationId].push(action.payload)

      // Update conversation last message
      const conversationIndex = state.conversations.findIndex(conv => conv.id === conversationId)
      if (conversationIndex !== -1) {
        state.conversations[conversationIndex].lastMessage = action.payload
        state.conversations[conversationIndex].unreadCount += 1
      }

      // Update current conversation if active
      if (state.currentConversation?.id === conversationId) {
        state.currentConversation.lastMessage = action.payload
      }
    },
    updateMessageStatus: (state, action: PayloadAction<{ messageId: string; isRead: boolean }>) => {
      // Find and update message status
      for (const conversationId in state.messages) {
        const messageIndex = state.messages[conversationId].findIndex(msg => msg.id === action.payload.messageId)
        if (messageIndex !== -1) {
          state.messages[conversationId][messageIndex].isRead = action.payload.isRead
          break
        }
      }
    },
    updateConversationRealtime: (state, action: PayloadAction<Partial<Conversation> & { id: string }>) => {
      const index = state.conversations.findIndex(conv => conv.id === action.payload.id)
      if (index !== -1) {
        state.conversations[index] = { ...state.conversations[index], ...action.payload }
      }
      if (state.currentConversation?.id === action.payload.id) {
        state.currentConversation = { ...state.currentConversation, ...action.payload }
      }
    },
    setCurrentConversation: (state, action: PayloadAction<string | null>) => {
      if (action.payload === null) {
        state.currentConversation = null
      } else {
        state.currentConversation = state.conversations.find(conv => conv.id === action.payload) || null
      }
    },
    clearMessages: (state) => {
      state.messages = {}
      state.conversations = []
      state.currentConversation = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch conversations
      .addCase(fetchConversations.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.loading = false
        state.conversations = action.payload
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Fetch conversation
      .addCase(fetchConversation.fulfilled, (state, action) => {
        state.currentConversation = action.payload
      })
      // Fetch messages
      .addCase(fetchMessages.fulfilled, (state, action) => {
        const { conversationId, messages, hasMore } = action.payload
        if (!state.messages[conversationId]) {
          state.messages[conversationId] = []
        }
        state.messages[conversationId] = [...messages, ...state.messages[conversationId]]
        state.hasMore[conversationId] = hasMore
      })
      // Send message
      .addCase(sendMessage.fulfilled, (state, action) => {
        const { conversationId } = action.payload
        if (!state.messages[conversationId]) {
          state.messages[conversationId] = []
        }
        state.messages[conversationId].push(action.payload)
      })
      // Mark as read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const index = state.conversations.findIndex(conv => conv.id === action.payload.id)
        if (index !== -1) {
          state.conversations[index] = action.payload
        }
        if (state.currentConversation?.id === action.payload.id) {
          state.currentConversation = action.payload
        }
      })
      // Create conversation
      .addCase(createConversation.fulfilled, (state, action) => {
        state.conversations.unshift(action.payload)
        state.currentConversation = action.payload
      })
  },
})

export const {
  clearError,
  addMessage,
  updateMessageStatus,
  updateConversationRealtime,
  setCurrentConversation,
  clearMessages,
} = messagesSlice.actions
export default messagesSlice.reducer