import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { api } from '@/lib/api'

interface User {
  id: string
  username: string
  fullName: string
  avatar?: string
}

interface Post {
  id: string
  content: string
  user: User
  likes: number
  comments: number
  reposts: number
  createdAt: string
  updatedAt: string
  media?: string[]
  isLiked: boolean
  isReposted: boolean
  isBookmarked: boolean
}

interface PostsState {
  posts: Post[]
  trendingPosts: Post[]
  currentPost: Post | null
  loading: boolean
  loadingMore: boolean
  hasMore: boolean
  error: string | null
  page: number
}

interface FetchPostsParams {
  page: number
  limit?: number
}

interface CreatePostData {
  content: string
  media?: File[]
}

const initialState: PostsState = {
  posts: [],
  trendingPosts: [],
  currentPost: null,
  loading: false,
  loadingMore: false,
  hasMore: true,
  error: null,
  page: 1,
}

// Async thunks
export const fetchPosts = createAsyncThunk(
  'posts/fetchPosts',
  async ({ page = 1, limit = 20 }: FetchPostsParams, { rejectWithValue }) => {
    try {
      const response = await api.get<{ posts: Post[]; hasMore: boolean }>('/posts/feed', {
        params: { page, limit }
      })
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch posts')
    }
  }
)

export const fetchMorePosts = createAsyncThunk(
  'posts/fetchMorePosts',
  async ({ page, limit = 20 }: FetchPostsParams, { rejectWithValue }) => {
    try {
      const response = await api.get<{ posts: Post[]; hasMore: boolean }>('/posts/feed', {
        params: { page, limit }
      })
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch more posts')
    }
  }
)

export const fetchPostById = createAsyncThunk(
  'posts/fetchPostById',
  async (postId: string, { rejectWithValue }) => {
    try {
      const response = await api.get<Post>(`/posts/${postId}`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch post')
    }
  }
)

export const fetchTrendingPosts = createAsyncThunk(
  'posts/fetchTrendingPosts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get<Post[]>('/posts/trending')
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch trending posts')
    }
  }
)

export const fetchUserPosts = createAsyncThunk(
  'posts/fetchUserPosts',
  async (username: string, { rejectWithValue }) => {
    try {
      const response = await api.get<Post[]>(`/posts/user/${username}`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch user posts')
    }
  }
)

export const createPost = createAsyncThunk(
  'posts/createPost',
  async (postData: FormData, { rejectWithValue }) => {
    try {
      const response = await api.post<Post>('/posts', postData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create post')
    }
  }
)

export const likePost = createAsyncThunk(
  'posts/likePost',
  async (postId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<Post>(`/posts/${postId}/like`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to like post')
    }
  }
)

export const unlikePost = createAsyncThunk(
  'posts/unlikePost',
  async (postId: string, { rejectWithValue }) => {
    try {
      const response = await api.post<Post>(`/posts/${postId}/unlike`)
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to unlike post')
    }
  }
)

export const addComment = createAsyncThunk(
  'posts/addComment',
  async ({ postId, content }: { postId: string; content: string }, { rejectWithValue }) => {
    try {
      const response = await api.post<{ post: Post; comment: any }>(
        `/posts/${postId}/comments`,
        { content }
      )
      return response
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to add comment')
    }
  }
)

export const deletePost = createAsyncThunk(
  'posts/deletePost',
  async (postId: string, { rejectWithValue }) => {
    try {
      await api.delete(`/posts/${postId}`)
      return postId
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete post')
    }
  }
)

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    updatePostRealtime: (state, action: PayloadAction<Partial<Post> & { id: string }>) => {
      const index = state.posts.findIndex(post => post.id === action.payload.id)
      if (index !== -1) {
        state.posts[index] = { ...state.posts[index], ...action.payload }
      }
      if (state.currentPost?.id === action.payload.id) {
        state.currentPost = { ...state.currentPost, ...action.payload }
      }
    },
    addPost: (state, action: PayloadAction<Post>) => {
      state.posts.unshift(action.payload)
    },
    removePost: (state, action: PayloadAction<string>) => {
      state.posts = state.posts.filter(post => post.id !== action.payload)
    },
    clearPosts: (state) => {
      state.posts = []
      state.page = 1
      state.hasMore = true
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch posts
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false
        state.posts = action.payload.posts
        state.hasMore = action.payload.hasMore
        state.page = 1
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
      // Fetch more posts
      .addCase(fetchMorePosts.pending, (state) => {
        state.loadingMore = true
      })
      .addCase(fetchMorePosts.fulfilled, (state, action) => {
        state.loadingMore = false
        state.posts = [...state.posts, ...action.payload.posts]
        state.hasMore = action.payload.hasMore
        state.page += 1
      })
      .addCase(fetchMorePosts.rejected, (state, action) => {
        state.loadingMore = false
        state.error = action.payload as string
      })
      // Fetch post by ID
      .addCase(fetchPostById.fulfilled, (state, action) => {
        state.currentPost = action.payload
      })
      // Fetch trending posts
      .addCase(fetchTrendingPosts.fulfilled, (state, action) => {
        state.trendingPosts = action.payload
      })
      // Fetch user posts
      .addCase(fetchUserPosts.fulfilled, (state, action) => {
        state.posts = action.payload
        state.hasMore = false
      })
      // Create post
      .addCase(createPost.fulfilled, (state, action) => {
        state.posts.unshift(action.payload)
      })
      // Like post
      .addCase(likePost.fulfilled, (state, action) => {
        const index = state.posts.findIndex(post => post.id === action.payload.id)
        if (index !== -1) {
          state.posts[index] = action.payload
        }
        if (state.currentPost?.id === action.payload.id) {
          state.currentPost = action.payload
        }
      })
      // Unlike post
      .addCase(unlikePost.fulfilled, (state, action) => {
        const index = state.posts.findIndex(post => post.id === action.payload.id)
        if (index !== -1) {
          state.posts[index] = action.payload
        }
        if (state.currentPost?.id === action.payload.id) {
          state.currentPost = action.payload
        }
      })
      // Add comment
      .addCase(addComment.fulfilled, (state, action) => {
        const index = state.posts.findIndex(post => post.id === action.payload.post.id)
        if (index !== -1) {
          state.posts[index] = action.payload.post
        }
        if (state.currentPost?.id === action.payload.post.id) {
          state.currentPost = action.payload.post
        }
      })
      // Delete post
      .addCase(deletePost.fulfilled, (state, action) => {
        state.posts = state.posts.filter(post => post.id !== action.payload)
        if (state.currentPost?.id === action.payload) {
          state.currentPost = null
        }
      })
  },
})

export const {
  clearError,
  updatePostRealtime,
  addPost,
  removePost,
  clearPosts,
} = postsSlice.actions
export default postsSlice.reducer