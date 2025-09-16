import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardFooter } from '@/components/ui/Card'
import { XMarkIcon } from '@heroicons/react/24/outline'

interface AdCardProps {
  title: string
  description: string
  ctaText: string
  ctaLink: string
  image?: string
  sponsor: string
  onDismiss?: () => void
  dismissible?: boolean
}

export const AdCard = ({
  title,
  description,
  ctaText,
  ctaLink,
  image,
  sponsor,
  onDismiss,
  dismissible = true
}: AdCardProps) => {
  const [isVisible, setIsVisible] = useState(true)

  const handleDismiss = () => {
    setIsVisible(false)
    onDismiss?.()
  }

  if (!isVisible) return null

  return (
    <Card className="relative">
      {dismissible && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="absolute top-2 right-2 z-10"
        >
          <XMarkIcon className="h-4 w-4" />
        </Button>
      )}

      {image && (
        <img
          src={image}
          alt={title}
          className="w-full h-48 object-cover rounded-t-lg"
        />
      )}

      <CardContent className="p-4">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
          {title}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          {description}
        </p>
      </CardContent>

      <CardFooter className="p-4 pt-0 flex justify-between items-center">
        <Button
          size="sm"
          onClick={() => window.open(ctaLink, '_blank')}
        >
          {ctaText}
        </Button>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Sponsored by {sponsor}
        </span>
      </CardFooter>
    </Card>
  )
}