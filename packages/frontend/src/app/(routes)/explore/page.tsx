'use client'

import { useState } from 'react'
import { usePosts } from '@/hooks/usePosts'
import { Input } from '@/components/ui/Input'
import { PostCard } from '@/components/post/PostCard'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { SearchIcon, TrendingUpIcon } from '@heroicons/react/outline'

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const { posts, loading, trendingPosts } = usePosts()

  const filteredPosts = posts.filter(post =>
    post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.user.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Search Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Explore
        </h1>
        
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Search posts, people, or topics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Trending Section */}
      {!searchQuery && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <TrendingUpIcon className="h-6 w-6 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Trending Now
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trendingPosts.slice(0, 4).map((post, index) => (
              <div key={post.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <span className="text-sm font-medium text-blue-600 mb-2">
                  #{index + 1} Trending
                </span>
                <p className="text-gray-900 dark:text-white font-medium line-clamp-2">
                  {post.content}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  {post.likes} likes · {post.comments} comments
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Posts Grid */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                showFullContent={false}
              />
            ))}
            
            {filteredPosts.length === 0 && searchQuery && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <SearchIcon className="w-16 h-16 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No results found
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Try different keywords or browse trending topics
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}