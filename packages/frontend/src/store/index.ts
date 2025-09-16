import { configureStore } from '@reduxjs/toolkit'
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist'
import storage from 'redux-persist/lib/storage'
import { combineReducers } from 'redux'

// Import slices
import authReducer from './slices/auth.slice'
import postsReducer from './slices/posts.slice'
import usersReducer from './slices/user.slice'
import notificationsReducer from './slices/notification.slice'
import messagesReducer from './slices/message.slice'
import exploreReducer from './slices/explore.slice'

// Persist configuration
const persistConfig = {
  key: 'root',
  version: 1,
  storage,
  whitelist: ['auth'], // Only persist auth state
  blacklist: ['posts', 'notifications', 'messages', 'explore'] // Don't persist these
}

// Auth-specific persist config
const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['user', 'token']
}

const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, authReducer),
  posts: postsReducer,
  users: usersReducer,
  notifications: notificationsReducer,
  messages: messagesReducer,
  explore: exploreReducer,
})

const persistedReducer = persistReducer(persistConfig, rootReducer)

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
  devTools: process.env.NODE_ENV !== 'production',
})

export const persistor = persistStore(store)

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch