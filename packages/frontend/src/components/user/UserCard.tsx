import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Avatar } from './Avatar'

interface User {
  id: string
  username: string
  fullName: string
  bio?: string
  followers: number
  following: number
  isFollowing?: boolean
  avatar?: string
}

interface UserCardProps {
  user: User
  showFollowButton?: boolean
  onFollow?: (userId: string) => void
  onUnfollow?: (userId: string) => void
}

export const UserCard = ({
  user,
  showFollowButton = true,
  onFollow,
  onUnfollow
}: UserCardProps) => {
  const handleFollow = () => {
    if (user.isFollowing) {
      onUnfollow?.(user.id)
    } else {
      onFollow?.(user.id)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between">
        <Link 
          href={`/profile/${user.username}`}
          className="flex items-center space-x-3 flex-1"
        >
          <Avatar user={user} size="lg" />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-white truncate">
              {user.fullName}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 truncate">
              @{user.username}
            </p>
            {user.bio && (
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">
                {user.bio}
              </p>
            )}
          </div>
        </Link>

        {showFollowButton && (
          <Button
            variant={user.isFollowing ? 'outline' : 'primary'}
            size="sm"
            onClick={handleFollow}
          >
            {user.isFollowing ? 'Following' : 'Follow'}
          </Button>
        )}
      </div>

      <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
        <span>
          <strong className="text-gray-900 dark:text-white">{user.followers}</strong> followers
        </span>
        <span>
          <strong className="text-gray-900 dark:text-white">{user.following}</strong> following
        </span>
      </div>
    </div>
  )
}