import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { api } from '@/lib/api'

interface TrendingTopic {
  id: string
  name: string
  count: number
  url: string
}

interface SuggestedUser {
  id: string
  username: string
  fullName: string
  avatar?: string
  bio?: string
  followers: number
  isFollowing: boolean
}

interface ExploreState {
  trendingTopics: TrendingTopic[]
  suggestedUsers: SuggestedUser[]
  loading: boolean
  error: string | null
}

const initialState: ExploreState = {
  trendingTopics: [],
  suggestedUsers: [],
  loading: false,
  error: null,
}

// Async thunks
export const fetchTrendingTopics = createAsyncThunk(
  'explore/fetchTrendingTopics',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<TrendingTopic[]>('/explore/trending')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch trending topics')
    }
  }
)

export const fetchSuggestedUsers = createAsyncThunk(
  'explore/fetchSuggestedUsers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<SuggestedUser[]>('/explore/suggested-users')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch suggested users')
    }
  }
)

export const followSuggestedUser = createAsyncThunk(
  'explore/followSuggestedUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<SuggestedUser>(`/users/${userId}/follow`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to follow user')
    }
  }
)

export const unfollowSuggestedUser = createAsyncThunk(
  'explore/unfollowSuggestedUser',
  async (userId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<SuggestedUser>(`/users/${userId}/unfollow`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to unfollow user')
    }
  }
)

const exploreSlice = createSlice({
  name: 'explore',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearExplore: (state) => {
      state.trendingTopics = []
      state.suggestedUsers = []
    },
    updateSuggestedUser: (state, action: PayloadAction<Partial<SuggestedUser> & { id: string }>) => {
      const index = state.suggestedUsers.findIndex(user => user.id === action.payload.id)
      if (index !== -1) {
        state.suggestedUsers[index] = { ...state.suggestedUsers[index], ...action.payload }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch trending topics
      .addCase(fetchTrendingTopics.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchTrendingTopics.fulfilled, (state, action) => {
        state.loading = false
        state.trendingTopics = action.payload
      })
      .addCase(fetchTrendingTopics.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Fetch suggested users
      .addCase(fetchSuggestedUsers.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchSuggestedUsers.fulfilled, (state, action) => {
        state.loading = false
        state.suggestedUsers = action.payload
      })
      .addCase(fetchSuggestedUsers.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Follow suggested user
      .addCase(followSuggestedUser.fulfilled, (state, action) => {
        const index = state.suggestedUsers.findIndex(user => user.id === action.payload.id)
        if (index !== -1) {
          state.suggestedUsers[index] = action.payload
        }
      })
      // Unfollow suggested user
      .addCase(unfollowSuggestedUser.fulfilled, (state, action) => {
        const index = state.suggestedUsers.findIndex(user => user.id === action.payload.id)
        if (index !== -1) {
          state.suggestedUsers[index] = action.payload
        }
      })
  },
})

export const { clearError, clearExplore, updateSuggestedUser } = exploreSlice.actions
export default exploreSlice.reducer