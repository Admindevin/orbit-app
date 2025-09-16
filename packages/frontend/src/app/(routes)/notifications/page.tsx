'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { NotificationItem } from '@/components/notification/NotificationItem'
import { Button } from '@/components/ui/Button'
import { BellIcon, ChatBubbleLeftIcon, HeartIcon, UserPlusIcon } from '@heroicons/react/24/outline'

type NotificationType = 'all' | 'mentions' | 'follows' | 'likes' | 'comments'

interface Notification {
  id: string
  type: 'follow' | 'like' | 'comment' | 'mention' | 'repost'
  user: {
    id: string
    username: string
    fullName: string
    avatar: string
  }
  target?: {
    type: 'post' | 'comment'
    id: string
    preview?: string
  }
  timestamp: string
  isRead: boolean
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<NotificationType>('all')
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'follow',
      user: {
        id: '2',
        username: 'jane_smith',
        fullName: 'Jane Smith',
        avatar: '/api/placeholder/40/40'
      },
      timestamp: '2 minutes ago',
      isRead: false
    },
    {
      id: '2',
      type: 'like',
      user: {
        id: '3',
        username: 'john_doe',
        fullName: 'John Doe',
        avatar: '/api/placeholder/40/40'
      },
      target: {
        type: 'post',
        id: '123',
        preview: 'Loved your latest post about photography!'
      },
      timestamp: '1 hour ago',
      isRead: false
    },
    {
      id: '3',
      type: 'comment',
      user: {
        id: '4',
        username: 'sarah_williams',
        fullName: 'Sarah Williams',
        avatar: '/api/placeholder/40/40'
      },
      target: {
        type: 'post',
        id: '456',
        preview: 'Great points! I completely agree with your perspective.'
      },
      timestamp: '3 hours ago',
      isRead: true
    }
  ])

  const filterNotifications = (type: NotificationType): Notification[] => {
    if (type === 'all') return notifications
    return notifications.filter(notification => {
      switch (type) {
        case 'mentions':
          return notification.type === 'mention'
        case 'follows':
          return notification.type === 'follow'
        case 'likes':
          return notification.type === 'like'
        case 'comments':
          return notification.type === 'comment'
        default:
          return true
      }
    })
  }

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
  }

  const filteredNotifications = filterNotifications(activeTab)

  const getTabIcon = (tab: NotificationType) => {
    switch (tab) {
      case 'all':
        return BellIcon
      case 'mentions':
        return ChatBubbleLeftIcon
      case 'follows':
        return UserPlusIcon
      case 'likes':
        return HeartIcon
      case 'comments':
        return ChatBubbleLeftIcon
      default:
        return BellIcon
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <BellIcon className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Notifications
              </h1>
              <p className="text-gray-500 dark:text-gray-400">
                Stay updated with your activity
              </p>
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={markAllAsRead}
            disabled={notifications.every(n => n.isRead)}
          >
            Mark all as read
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          {(['all', 'mentions', 'follows', 'likes', 'comments'] as NotificationType[]).map(tab => {
            const Icon = getTabIcon(tab)
            return (
              <Button
                key={tab}
                variant={activeTab === tab ? 'primary' : 'ghost'}
                size="sm"
                className="flex-1 justify-center"
                onClick={() => setActiveTab(tab)}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Button>
            )
          })}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map(notification => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkAsRead={(id) => {
                setNotifications(prev => prev.map(n => 
                  n.id === id ? { ...n, isRead: true } : n
                ))
              }}
            />
          ))
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <BellIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No notifications
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              You're all caught up! New notifications will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}