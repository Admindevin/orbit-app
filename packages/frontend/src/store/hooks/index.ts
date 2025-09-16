import { useDispatch, useSelector, useStore } from 'react-redux'
import type { TypedUseSelectorHook } from 'react-redux'
import type { RootState, AppDispatch } from '../index'

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector
export const useAppStore = useStore

// Custom hooks for specific state selections
export const useAuth = () => useAppSelector((state) => state.auth)
export const usePosts = () => useAppSelector((state) => state.posts)
export const useUsers = () => useAppSelector((state) => state.users)
export const useNotifications = () => useAppSelector((state) => state.notifications)
export const useMessages = () => useAppSelector((state) => state.messages)
export const useExplore = () => useAppSelector((state) => state.explore)

// Selector hooks for derived data
export const useCurrentUser = () => useAppSelector((state) => state.auth.user)
export const usePostById = (postId: string) => 
  useAppSelector((state) => state.posts.posts.find(post => post.id === postId))

export const useUnreadNotificationsCount = () => 
  useAppSelector((state) => state.notifications.notifications.filter(n => !n.isRead).length)

export const useUnreadMessagesCount = () =>
  useAppSelector((state) => state.messages.conversations.reduce(
    (total, conv) => total + conv.unreadCount, 0
  ))

export const useTrendingPosts = () =>
  useAppSelector((state) => state.posts.trendingPosts)

export const useUserPosts = (userId: string) =>
  useAppSelector((state) => state.posts.posts.filter(post => post.user.id === userId))

export const useConversation = (conversationId: string) =>
  useAppSelector((state) => state.messages.conversations.find(conv => conv.id === conversationId))