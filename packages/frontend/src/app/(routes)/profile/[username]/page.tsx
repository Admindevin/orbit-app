'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { usePosts } from '@/hooks/usePosts'
import { UserProfile } from '@/components/profile/UserProfile'
import { ProfileHeader } from '@/components/profile/ProfileHeader'
import { PostCard } from '@/components/post/PostCard'
import { Button } from '@/components/ui/Button'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

interface UserProfileData {
  id: string
  username: string
  fullName: string
  bio: string
  followers: number
  following: number
  posts: number
  isFollowing: boolean
  isOwnProfile: boolean
  avatar: string
  coverImage: string
  joinedDate: string
}

export default function ProfilePage() {
  const params = useParams()
  const username = params.username as string
  const { user: currentUser } = useAuth()
  const { posts, loading, loadUserPosts } = usePosts()
  
  const [profileUser, setProfileUser] = useState<UserProfileData | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)

  useEffect(() => {
    loadUserProfile()
    loadUserPosts(username)
  }, [username])

  const loadUserProfile = async () => {
    setProfileLoading(true)
    // Simulate API call
    setTimeout(() => {
      setProfileUser({
        id: '1',
        username,
        fullName: 'John Doe',
        bio: 'Digital creator | Photography enthusiast | Travel lover ✈️',
        followers: 1245,
        following: 567,
        posts: 89,
        isFollowing: false,
        isOwnProfile: currentUser?.username === username,
        avatar: '/api/placeholder/100/100',
        coverImage: '/api/placeholder/800/300',
        joinedDate: 'March 2023'
      })
      setProfileLoading(false)
    }, 1000)
  }

  const handleFollow = async () => {
    if (!profileUser) return
    
    // Simulate follow API call
    setProfileUser(prev => prev ? {
      ...prev,
      isFollowing: !prev.isFollowing,
      followers: prev.isFollowing ? prev.followers - 1 : prev.followers + 1
    } : null)
  }

  if (profileLoading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!profileUser) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          User not found
        </h2>
        <p className="text-gray-500 dark:text-gray-400">
          The user you're looking for doesn't exist.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ProfileHeader
        user={profileUser}
        onFollow={handleFollow}
      />

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <UserProfile user={profileUser} />
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
          Posts
        </h3>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                showUserInfo={false}
              />
            ))}
            
            {posts.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No posts yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  {profileUser.isOwnProfile ? 'Share your first post!' : 'This user hasn\'t posted anything yet.'}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}