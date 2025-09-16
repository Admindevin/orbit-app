import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { ArrowPathIcon as ArrowPathIconSolid } from '@heroicons/react/24/solid'

interface RepostButtonProps {
  postId: string
  reposts: number
  isReposted?: boolean
  onRepost?: (postId: string) => void
}

export const RepostButton = ({
  postId,
  reposts,
  isReposted = false,
  onRepost
}: RepostButtonProps) => {
  const [isRepostedState, setIsReposted] = useState(isReposted)
  const [repostsCount, setRepostsCount] = useState(reposts)
  const [showRepostModal, setShowRepostModal] = useState(false)

  const handleRepost = () => {
    setIsReposted(true)
    setRepostsCount(prev => prev + 1)
    onRepost?.(postId)
    setShowRepostModal(false)
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowRepostModal(true)}
        className={`flex items-center space-x-1 ${
          isRepostedState ? 'text-green-600' : 'hover:text-green-600'
        }`}
      >
        {isRepostedState ? (
          <ArrowPathIconSolid className="h-5 w-5" />
        ) : (
          <ArrowPathIcon className="h-5 w-5" />
        )}
        <span>{repostsCount}</span>
      </Button>

      <Modal
        isOpen={showRepostModal}
        onClose={() => setShowRepostModal(false)}
        title="Repost this post?"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">
            This post will be shared with your followers.
          </p>
          <div className="flex space-x-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowRepostModal(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={handleRepost}
            >
              Repost
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}