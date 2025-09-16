import { useEffect, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { Avatar } from '@/components/user/Avatar'

interface Message {
  id: string
  content: string
  sender: {
    id: string
    username: string
    fullName: string
    avatar?: string
  }
  timestamp: string
  isOwn: boolean
}

interface ChatThreadProps {
  conversation: {
    id: string
    user: {
      id: string
      username: string
      fullName: string
      avatar?: string
      isOnline: boolean
    }
  }
  messages?: Message[]
}

export const ChatThread = ({ conversation, messages = [] }: ChatThreadProps) => {
  const { user } = useAuth()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Mock messages for demonstration
  const mockMessages: Message[] = [
    {
      id: '1',
      content: 'Hey there! How are you doing?',
      sender: conversation.user,
      timestamp: '2:30 PM',
      isOwn: false
    },
    {
      id: '2',
      content: 'I\'m doing great! Thanks for asking. How about you?',
      sender: { id: user?.id || '', username: user?.username || '', fullName: user?.fullName || '' },
      timestamp: '2:32 PM',
      isOwn: true
    },
    {
      id: '3',
      content: 'I\'m good too! Just working on some exciting projects.',
      sender: conversation.user,
      timestamp: '2:35 PM',
      isOwn: false
    }
  ]

  const displayMessages = messages.length > 0 ? messages : mockMessages

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {/* Chat header */}
      <div className="flex items-center space-x-3 pb-4 border-b border-gray-200 dark:border-gray-700">
        <Avatar user={conversation.user} size="md" />
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">
            {conversation.user.fullName}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {conversation.user.isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>

      {/* Messages */}
      {displayMessages.map((message) => (
        <div
          key={message.id}
          className={`flex ${message.isOwn ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
              message.isOwn
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-white'
            }`}
          >
            <p className="text-sm">{message.content}</p>
            <p
              className={`text-xs mt-1 ${
                message.isOwn ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {message.timestamp}
            </p>
          </div>
        </div>
      ))}

      <div ref={messagesEndRef} />
    </div>
  )
}