'use client'

import { useEffect } from 'react'
import { usePosts } from '@/hooks/usePosts'
import { PostForm } from '@/components/post/PostForm'
import { PostCard } from '@/components/post/PostCard'
import { Button } from '@/components/ui/Button'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export default function FeedPage() {
  const { 
    posts, 
    loading, 
    hasMore, 
    loadMorePosts, 
    loadingMore,
    createPost,
    likePost,
    commentOnPost 
  } = usePosts()

  useEffect(() => {
    // Initial posts load happens in the hook
  }, [])

  const handleCreatePost = async (content: string, media?: File[]) => {
    await createPost(content, media)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <PostForm onSubmit={handleCreatePost} />
      </div>

      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onLike={likePost}
            onComment={commentOnPost}
          />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center">
          <Button
            onClick={loadMorePosts}
            loading={loadingMore}
            variant="outline"
          >
            Load More
          </Button>
        </div>
      )}

      {!loading && posts.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No posts yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            Be the first to share something with your followers!
          </p>
        </div>
      )}
    </div>
  )
}