import { cn } from '@/lib/utils'

interface User {
  id: string
  username: string
  fullName: string
  avatar?: string
}

interface AvatarProps {
  user: User
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  onClick?: () => void
}

export const Avatar = ({ user, size = 'md', className, onClick }: AvatarProps) => {
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  if (user.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.fullName}
        className={cn(
          'rounded-full object-cover',
          sizes[size],
          onClick && 'cursor-pointer',
          className
        )}
        onClick={onClick}
      />
    )
  }

  return (
    <div
      className={cn(
        'rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium',
        sizes[size],
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {getInitials(user.fullName)}
    </div>
  )
}