import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { api } from '@/lib/api'

interface Notification {
  id: string
  type: 'like' | 'comment' | 'follow' | 'mention' | 'repost' | 'message' | 'system'
  title: string
  message: string
  userId: string
  user?: {
    id: string
    username: string
    fullName: string
    avatar?: string
  }
  targetId?: string
  targetType?: 'post' | 'comment' | 'user'
  isRead: boolean
  createdAt: string
}

interface NotificationsState {
  notifications: Notification[]
  loading: boolean
  error: string | null
  unreadCount: number
  settings: {
    email: boolean
    push: boolean
    inApp: boolean
    types: Record<string, boolean>
  }
}

const initialState: NotificationsState = {
  notifications: [],
  loading: false,
  error: null,
  unreadCount: 0,
  settings: {
    email: true,
    push: true,
    inApp: true,
    types: {
      like: true,
      comment: true,
      follow: true,
      mention: true,
      repost: true,
      message: true,
      system: true,
    },
  },
}

// Async thunks
export const fetchNotifications = createAsyncThunk(
  'notifications/fetchNotifications',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<Notification[]>('/notifications')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch notifications')
    }
  }
)

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationId: string, { rejectWithValue }) => {
    try {
      const response = await api.patch<Notification>(`/notifications/${notificationId}/read`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to mark notification as read')
    }
  }
)

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (_, { rejectWithValue }) => {
    try {
      await api.post('/notifications/read-all')
      return null
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to mark all notifications as read')
    }
  }
)

export const fetchNotificationSettings = createAsyncThunk(
  'notifications/fetchSettings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/notifications/settings')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch notification settings')
    }
  }
)

export const updateNotificationSettings = createAsyncThunk(
  'notifications/updateSettings',
  async (settings: Partial<NotificationsState['settings']>, { rejectWithValue }) => {
    try {
      const response = await api.patch('/notifications/settings', settings)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update notification settings')
    }
  }
)

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    addNotification: (state, action: PayloadAction<Notification>) => {
      state.notifications.unshift(action.payload)
      if (!action.payload.isRead) {
        state.unreadCount += 1
      }
    },
    updateNotificationRealtime: (state, action: PayloadAction<Partial<Notification> & { id: string }>) => {
      const index = state.notifications.findIndex(n => n.id === action.payload.id)
      if (index !== -1) {
        const wasRead = state.notifications[index].isRead
        state.notifications[index] = { ...state.notifications[index], ...action.payload }
        
        // Update unread count
        if (wasRead && !state.notifications[index].isRead) {
          state.unreadCount += 1
        } else if (!wasRead && state.notifications[index].isRead) {
          state.unreadCount = Math.max(0, state.unreadCount - 1)
        }
      }
    },
    clearNotifications: (state) => {
      state.notifications = []
      state.unreadCount = 0
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch notifications
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false
        state.notifications = action.payload
        state.unreadCount = action.payload.filter(n => !n.isRead).length
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Mark as read
      .addCase(markAsRead.fulfilled, (state, action) => {
        const index = state.notifications.findIndex(n => n.id === action.payload.id)
        if (index !== -1) {
          state.notifications[index] = action.payload
          if (action.payload.isRead) {
            state.unreadCount = Math.max(0, state.unreadCount - 1)
          }
        }
      })
      // Mark all as read
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.notifications = state.notifications.map(n => ({ ...n, isRead: true }))
        state.unreadCount = 0
      })
      // Fetch settings
      .addCase(fetchNotificationSettings.fulfilled, (state, action) => {
        state.settings = { ...state.settings, ...action.payload }
      })
      // Update settings
      .addCase(updateNotificationSettings.fulfilled, (state, action) => {
        state.settings = { ...state.settings, ...action.payload }
      })
  },
})

export const {
  clearError,
  addNotification,
  updateNotificationRealtime,
  clearNotifications,
} = notificationsSlice.actions
export default notificationsSlice.reducer