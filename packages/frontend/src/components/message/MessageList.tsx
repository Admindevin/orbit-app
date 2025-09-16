import { Avatar } from '@/components/user/Avatar'

interface Conversation {
  id: string
  user: {
    id: string
    username: string
    fullName: string
    avatar?: string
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

interface MessageListProps {
  conversations: Conversation[]
  selectedConversation: string | null
  onSelectConversation: (conversationId: string) => void
}

export const MessageList = ({
  conversations,
  selectedConversation,
  onSelectConversation
}: MessageListProps) => {
  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation) => (
        <div
          key={conversation.id}
          className={`p-4 border-b border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${
            selectedConversation === conversation.id
              ? 'bg-blue-50 dark:bg-blue-900/20'
              : ''
          }`}
          onClick={() => onSelectConversation(conversation.id)}
        >
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Avatar user={conversation.user} size="md" />
              {conversation.user.isOnline && (
                <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-white dark:border-gray-800" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-gray-900 dark:text-white truncate">
                  {conversation.user.fullName}
                </h4>
                {conversation.lastMessage && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {conversation.lastMessage.timestamp}
                  </span>
                )}
              </div>
              {conversation.lastMessage && (
                <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                  {conversation.lastMessage.content}
                </p>
              )}
              {conversation.unreadCount > 0 && (
                <div className="flex justify-end">
                  <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                    {conversation.unreadCount}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}