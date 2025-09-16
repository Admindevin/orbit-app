import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Avatar } from '@/components/user/Avatar'
import { 
  HeartIcon, 
  ArrowUturnLeftIcon 
} from '@heroicons/react/24/outline'
import { 
  HeartIcon as HeartIconSolid 
} from '@heroicons/react/24/solid'

interface Comment {
  id: string
  content: string
  user: {
    id: string
    username: string
    fullName: string
    avatar?: string
  }
  likes: number
  createdAt: string
  isLiked?: boolean
}

interface CommentSectionProps {
  postId: string
  comments?: Comment[]
  onAddComment?: (postId: string, content: string) => void
  onLikeComment?: (commentId: string) => void
}

export const CommentSection = ({
  postId,
  comments = [],
  onAddComment,
  onLikeComment
}: CommentSectionProps) => {
  const [newComment, setNewComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { user } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    setIsSubmitting(true)
    try {
      await onAddComment?.(postId, newComment)
      setNewComment('')
    } catch (error) {
      console.error('Failed to add comment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLikeComment = (commentId: string) => {
    onLikeComment?.(commentId)
  }

  return (
    <div className="space-y-6">
      {/* Comment form */}
      {user && (
        <form onSubmit={handleSubmit} className="flex space-x-3">
          <Avatar user={user} size="sm" />
          <div className="flex-1">
            <Input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1"
            />
            <div className="flex justify-end mt-2">
              <Button
                type="submit"
                size="sm"
                loading={isSubmitting}
                disabled={!newComment.trim()}
              >
                Comment
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Comments list */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="flex space-x-3">
            <Avatar user={comment.user} size="sm" />
            <div className="flex-1">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {comment.user.fullName}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    @{comment.user.username}
                  </span>
                </div>
                <p className="text-gray-900 dark:text-white">
                  {comment.content}
                </p>
              </div>
              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                <button
                  onClick={() => handleLikeComment(comment.id)}
                  className={`flex items-center space-x-1 ${
                    comment.isLiked ? 'text-red-600' : 'hover:text-red-600'
                  }`}
                >
                  {comment.isLiked ? (
                    <HeartIconSolid className="h-4 w-4" />
                  ) : (
                    <HeartIcon className="h-4 w-4" />
                  )}
                  <span>{comment.likes}</span>
                </button>
                <button className="flex items-center space-x-1 hover:text-blue-600">
                  <ArrowUturnLeftIcon className="h-4 w-4" />
                  <span>Reply</span>
                </button>
                <span className="text-xs">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        ))}

        {comments.length === 0 && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <ArrowUturnLeftIcon className="h-12 w-12 mx-auto mb-2" />
            <p>No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>
    </div>
  )
}