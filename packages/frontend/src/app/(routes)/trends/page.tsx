'use client'

import { useState } from 'react'
import { usePosts } from '@/hooks/usePosts'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { TrendingPostCard } from '@/components/trends/TrendingPostCard'
import { CategoryFilter } from '@/components/trends/CategoryFilter'
import { 
  TrendingUpIcon, 
  FireIcon, 
  ClockIcon,
  ArrowTrendingUpIcon 
} from '@heroicons/react/24/outline'

const categories = [
  { id: 'all', name: 'All Trends' },
  { id: 'technology', name: 'Technology' },
  { id: 'sports', name: 'Sports' },
  { id: 'entertainment', name: 'Entertainment' },
  { id: 'politics', name: 'Politics' },
  { id: 'science', name: 'Science' },
]

export default function TrendsPage() {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [timeRange, setTimeRange] = useState('today')
  const { trendingPosts, loading } = usePosts()

  const filteredPosts = selectedCategory === 'all' 
    ? trendingPosts 
    : trendingPosts.filter(post => post.category === selectedCategory)

  const timeRangeOptions = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <TrendingUpIcon className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Trends & Topics
              </h1>
              <p className="text-gray-500 dark:text-gray-400">
                Discover what's happening around the world
              </p>
            </div>
          </div>
          
          <div className="flex space-x-2">
            {timeRangeOptions.map(option => (
              <Button
                key={option.value}
                variant={timeRange === option.value ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setTimeRange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map(category => (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category.id)}
            >
              {category.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Trends Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 animate-pulse">
              <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
              <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
              <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-2/3"></div>
            </div>
          ))
        ) : (
          filteredPosts.map((post, index) => (
            <TrendingPostCard
              key={post.id}
              post={post}
              rank={index + 1}
              timeRange={timeRange}
            />
          ))
        )}
      </div>

      {!loading && filteredPosts.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <FireIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No trends found
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            Try selecting a different category or time range
          </p>
        </div>
      )}
    </div>
  )
}