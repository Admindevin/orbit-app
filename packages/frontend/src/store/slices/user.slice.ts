import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { api } from '@/lib/api'

interface User {
  id: string
  username: string
  email: string
  fullName: string
  avatar?: string
  bio?: string
  website?: string
  location?: string
  followers: number
  following: number
  posts: number
  isVerified: boolean
  isFollowing: boolean
  isPrivate: boolean
  createdAt: string
}

interface UsersState {
  users: User[]
  currentUser: User | null
  loading: boolean
  error: string | null
  followers: Record<string, User[]>
  following: Record<string, User[]>
}

const initialState: UsersState = {
  users: [],
  currentUser: null,
  loading: false,
  error: null,
  followers: {},
  following: {},
}

// Async thunks
export const fetchUser = createAsyncThunk(
  'users/fetchUser',
  async (username: string, { rejectWithValue }) => {
    try {
      const response = await api.get<User>(`/users/${username}`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch user')
    }
  }
)

export const followUser = createAsyncThunk(
  'users/followUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<User>(`/users/${userId}/follow`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to follow user')
    }
  }
)

export const unfollowUser = createAsyncThunk(
  'users/unfollowUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<User>(`/users/${userId}/unfollow`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to unfollow user')
    }
  }
)

export const fetchFollowers = createAsyncThunk(
  'users/fetchFollowers',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.get<User[]>(`/users/${userId}/followers`)
      return { userId, followers: response }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch followers')
    }
  }
)

export const fetchFollowing = createAsyncThunk(
  'users/fetchFollowing',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.get<User[]>(`/users/${userId}/following`)
      return { userId, following: response }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch following')
    }
  }
)

export const searchUsers = createAsyncThunk(
  'users/searchUsers',
  async (query: string, { rejectWithValue }) => {
    try {
      const response = await api.get<User[]>(`/users/search?q=${query}`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to search users')
    }
  }
)

export const updateProfile = createAsyncThunk(
  'users/updateProfile',
  async (userData: Partial<User>, { rejectWithValue }) => {
    try {
      const response = await api.patch<User>('/users/profile', userData)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update profile')
    }
  }
)

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearUsers: (state) => {
      state.users = []
    },
    updateUserRealtime: (state, action: PayloadAction<Partial<User> & { id: string }>) => {
      const index = state.users.findIndex(user => user.id === action.payload.id)
      if (index !== -1) {
        state.users[index] = { ...state.users[index], ...action.payload }
      }
      if (state.currentUser?.id === action.payload.id) {
        state.currentUser = { ...state.currentUser, ...action.payload }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch user
      .addCase(fetchUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.loading = false
        state.currentUser = action.payload
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Follow user
      .addCase(followUser.fulfilled, (state, action) => {
        const index = state.users.findIndex(user => user.id === action.payload.id)
        if (index !== -1) {
          state.users[index] = action.payload
        }
        if (state.currentUser?.id === action.payload.id) {
          state.currentUser = action.payload
        }
      })
      // Unfollow user
      .addCase(unfollowUser.fulfilled, (state, action) => {
        const index = state.users.findIndex(user => user.id === action.payload.id)
        if (index !== -1) {
          state.users[index] = action.payload
        }
        if (state.currentUser?.id === action.payload.id) {
          state.currentUser = action.payload
        }
      })
      // Fetch followers
      .addCase(fetchFollowers.fulfilled, (state, action) => {
        state.followers[action.payload.userId] = action.payload.followers
      })
      // Fetch following
      .addCase(fetchFollowing.fulfilled, (state, action) => {
        state.following[action.payload.userId] = action.payload.following
      })
      // Search users
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.users = action.payload
      })
      // Update profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.currentUser = action.payload
        // Update in users list if exists
        const index = state.users.findIndex(user => user.id === action.payload.id)
        if (index !== -1) {
          state.users[index] = action.payload
        }
      })
  },
})

export const { clearError, clearUsers, updateUserRealtime } = usersSlice.actions
export default usersSlice.reducer