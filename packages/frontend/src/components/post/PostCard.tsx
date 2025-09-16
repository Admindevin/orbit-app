import { useState } from 'react'
import Link from 'next/link'
import { Avatar } from '@/components/user/Avatar'
import { Button } from '@/components/ui/Button'
import { MediaCarousel } from '@/components/media/MediaCarousel'
import { RepostButton } from './RepostButton'
import { 
  HeartIcon, 
  ChatBubbleLeftIcon, 
  ArrowPathIcon, 
  EllipsisHorizontalIcon 
} from '@heroicons/react/24/outline'
import { 
  HeartIcon as HeartIconSolid 
} from '@heroicons/react/24/solid'

interface Post {
  id: string
  content: string
  user: {
    id: string
    username: string
    fullName: string
    avatar?: string
  }
  likes: number
  comments: number
  reposts: number
  createdAt: string
  media?: string[]
  isLiked?: boolean
  isReposted?: boolean
}

interface PostCardProps {
  post: Post
  showUserInfo?: boolean
  showFullContent?: boolean
  onLike?: (postId: string) => void
  onComment?: (postId: string) => void
  onRepost?: (postId: string) => void
}

export const PostCard = ({
  post,
  showUserInfo = true,
  showFullContent = false,
  onLike,
  onComment,
  onRepost
}: PostCardProps) => {
  const [isLiked, setIsLiked] = useState(post.isLiked || false)
  const [likesCount, setLikesCount] = useState(post.likes)
  const [showOptions, setShowOptions] = useState(false)

  const handleLike = () => {
    setIsLiked(!isLiked)
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1)
    onLike?.(post.id)
  }

  const handleComment = () => {
    onComment?.(post.id)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const content = showFullContent 
    ? post.content 
    : post.content.length > 200 
      ? `${post.content.substring(0, 200)}...` 
      : post.content

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      {/* User info */}
      {showUserInfo && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Link href={`/profile/${post.user.username}`}>
              <Avatar
                user={post.user}
                size="md"
              />
            </Link>
            <div>
              <Link 
                href={`/profile/${post.user.username}`}
                className="font-medium text-gray-900 dark:text-white hover:underline"
              >
                {post.user.fullName}
              </Link>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                @{post.user.username} · {formatDate(post.createdAt)}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowOptions(!showOptions)}
          >
            <EllipsisHorizontalIcon className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Post content */}
      <div className="mb-4">
        <p className="text-gray-900 dark:text-white whitespace-pre-wrap">
          {content}
        </p>
        {!showFullContent && post.content.length > 200 && (
          <Link 
            href={`/post/${post.id}`}
            className="text-blue-600 hover:text-blue-500 text-sm"
          >
            Read more
          </Link>
        )}
      </div>

      {/* Media */}
      {post.media && post.media.length > 0 && (
        <div className="mb-4">
          <MediaCarousel media={post.media} />
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between text-gray-500 dark:text-gray-400">
        <div className="flex items-center space-x-4">
          {/* Like button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            className={`flex items-center space-x-1 ${
              isLiked ? 'text-red-600' : 'hover:text-red-600'
            }`}
          >
            {isLiked ? (
              <HeartIconSolid className="h-5 w-5" />
            ) : (
              <HeartIcon className="h-5 w-5" />
            )}
            <span>{likesCount}</span>
          </Button>

          {/* Comment button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleComment}
            className="flex items-center space-x-1 hover:text-blue-600"
          >
            <ChatBubbleLeftIcon className="h-5 w-5" />
            <span>{post.comments}</span>
          </Button>

          {/* Repost button */}
          <RepostButton
            postId={post.id}
            reposts={post.reposts}
            isReposted={post.isReposted}
            onRepost={onRepost}
          />
        </div>

        {/* Share button */}
        <Button
          variant="ghost"
          size="sm"
          className="hover:text-blue-600"
        >
          <ArrowPathIcon className="h-5 w-5" />
        </Button>
      </div>
    </div>
  )
}