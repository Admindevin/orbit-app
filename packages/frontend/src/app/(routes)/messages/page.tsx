'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { MessageList } from '@/components/message/MessageList'
import { ChatThread } from '@/components/message/ChatThread'
import { MessageForm } from '@/components/message/MessageForm'
import { UserSearch } from '@/components/message/UserSearch'
import { Button } from '@/components/ui/Button'
import { PlusIcon } from '@heroicons/react/24/outline'

interface Conversation {
  id: string
  user: {
    id: string
    username: string
    fullName: string
    avatar: string
    isOnline: boolean
    lastSeen?: string
  }
  lastMessage?: {
    content: string
    timestamp: string
    isRead: boolean
  }
  unreadCount: number
}

export default function MessagesPage() {
  const { user } = useAuth()
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [showNewChat, setShowNewChat] = useState(false)

  // Mock conversations data
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: '1',
      user: {
        id: '2',
        username: 'jane_smith',
        fullName: 'Jane Smith',
        avatar: '/api/placeholder/50/50',
        isOnline: true
      },
      lastMessage: {
        content: 'Hey there! How are you doing?',
        timestamp: '2 minutes ago',
        isRead: true
      },
      unreadCount: 0
    },
    {
      id: '2',
      user: {
        id: '3',
        username: 'john_doe',
        fullName: 'John Doe',
        avatar: '/api/placeholder/50/50',
        isOnline: false,
        lastSeen: '5 hours ago'
      },
      lastMessage: {
        content: 'Let\'s meet tomorrow!',
        timestamp: '1 hour ago',
        isRead: false
      },
      unreadCount: 3
    }
  ])

  const handleNewMessage = async (userId: string, message: string) => {
    // Handle sending new message
    console.log('Sending message to:', userId, message)
  }

  const handleStartConversation = async (userId: string) => {
    // Find or create conversation
    const existingConv = conversations.find(c => c.user.id === userId)
    if (existingConv) {
      setSelectedConversation(existingConv.id)
    } else {
      // Create new conversation
      const newConv: Conversation = {
        id: Date.now().toString(),
        user: {
          id: userId,
          username: 'new_user',
          fullName: 'New User',
          avatar: '/api/placeholder/50/50',
          isOnline: true
        },
        unreadCount: 0
      }
      setConversations(prev => [newConv, ...prev])
      setSelectedConversation(newConv.id)
    }
    setShowNewChat(false)
  }

  return (
    <div className="flex h-[calc(100vh-140px)] bg-white dark:bg-gray-800 rounded-lg shadow">
      {/* Conversations Sidebar */}
      <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Messages
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowNewChat(true)}
            >
              <PlusIcon className="h-5 w-5" />
            </Button>
          </div>
          
          {showNewChat && (
            <UserSearch
              onSelectUser={handleStartConversation}
              onCancel={() => setShowNewChat(false)}
            />
          )}
        </div>

        <MessageList
          conversations={conversations}
          selectedConversation={selectedConversation}
          onSelectConversation={setSelectedConversation}
        />
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            <ChatThread
              conversation={conversations.find(c => c.id === selectedConversation)!}
            />
            <MessageForm
              onSendMessage={(message) => handleNewMessage(selectedConversation, message)}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Select a conversation
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Choose a conversation from the list to start messaging
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}