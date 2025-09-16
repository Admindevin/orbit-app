'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { BellIcon } from '@heroicons/react/24/outline'
import { BellAlertIcon } from '@heroicons/react/24/solid'

export const NotificationBell = () => {
  const [hasUnread, setHasUnread] = useState(true)
  const [showNotifications, setShowNotifications] = useState(false)

  // Mock notifications data
  const notifications = [
    {
      id: '1',
      type: 'like',
      message: 'John Doe liked your post',
      timestamp: '2 minutes ago',
      isRead: false
    },
    {
      id: '2',
      type: 'follow',
      message: 'Jane Smith started following you',
      timestamp: '1 hour ago',
      isRead: true
    },
    {
      id: '3',
      type: 'comment',
      message: 'Sarah Johnson commented on your post',
      timestamp: '3 hours ago',
      isRead: true
    }
  ]

  const unreadCount = notifications.filter(n => !n.isRead).length

  const markAllAsRead = () => {
    setHasUnread(false)
    // API call to mark all as read would go here
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowNotifications(true)}
        className="relative"
      >
        {hasUnread ? (
          <BellAlertIcon className="h-6 w-6 text-blue-600" />
        ) : (
          <BellIcon className="h-6 w-6" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
            {unreadCount}
          </span>
        )}
      </Button>

      <Modal
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        title="Notifications"
        size="md"
      >
        <div className="max-h-96 overflow-y-auto">
          {notifications.length > 0 ? (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg ${
                    notification.isRead
                      ? 'bg-white dark:bg-gray-800'
                      : 'bg-blue-50 dark:bg-blue-900/20'
                  }`}
                >
                  <p className="text-sm text-gray-900 dark:text-white">
                    {notification.message}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {notification.timestamp}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <BellIcon className="h-12 w-12 mx-auto mb-2" />
              <p>No notifications yet</p>
            </div>
          )}

          {unreadCount > 0 && (
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={markAllAsRead}
              >
                Mark all as read
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}