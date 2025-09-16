'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { usePosts } from '@/hooks/usePosts'
import { PostCard } from '@/components/post/PostCard'
import { CommentSection } from '@/components/post/CommentSection'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Button } from '@/components/ui/Button'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'

interface PostDetail {
  id: string
  content: string
  user: {
    id: string
    username: string
    fullName: string
    avatar: string
  }
  likes: number
  comments: number
  shares: number
  createdAt: string
  media?: string[]
  isLiked: boolean
}

export default function PostDetailPage() {
  const params = useParams()
  const router = useRouter()
  const postId = params.id as string
  const { getPost } = usePosts()
  
  const [post, setPost] = useState<PostDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPost()
  }, [postId])

  const loadPost = async () => {
    setLoading(true)
    try {
      const postData = await getPost(postId)
      setPost(postData)
    } catch (error) {
      console.error('Failed to load post:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Post not found
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          The post you're looking for doesn't exist or may have been removed.
        </p>
        <Button onClick={() => router.push('/feed')}>
          <ArrowLeftIcon className="h-5 w-5 mr-2" />
          Back to Feed
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="mb-4"
      >
        <ArrowLeftIcon className="h-5 w-5 mr-2" />
        Back
      </Button>

      <PostCard
        post={post}
        showFullContent={true}
        onLike={() => {}}
        onComment={() => {}}
      />

      <CommentSection postId={postId} />
    </div>
  )
}