import { useState } from 'react'
import { MediaPlayer } from './MediaPlayer'
import { Button } from '@/components/ui/Button'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'

interface MediaCarouselProps {
  media: string[]
  className?: string
}

export const MediaCarousel = ({ media, className = '' }: MediaCarouselProps) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const nextMedia = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % media.length)
  }

  const prevMedia = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + media.length) % media.length)
  }

  const goToMedia = (index: number) => {
    setCurrentIndex(index)
  }

  if (media.length === 0) return null

  const currentMedia = media[currentIndex]
  const mediaType = currentMedia.match(/\.(mp4|webm|ogg|mp3|wav)$/) ? 'video' : 'image'

  return (
    <>
      <div className={`relative ${className}`}>
        <MediaPlayer
          src={currentMedia}
          type={mediaType}
          className="w-full"
        />

        {media.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={prevMedia}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-opacity-70"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={nextMedia}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-opacity-70"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </Button>

            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
              {media.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToMedia(index)}
                  className={`h-2 w-2 rounded-full ${
                    index === currentIndex
                      ? 'bg-white'
                      : 'bg-white bg-opacity-50'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsFullscreen(true)}
          className="absolute top-2 right-2 bg-black bg-opacity-50 text-white hover:bg-opacity-70"
        >
          Expand
        </Button>
      </div>

      {/* Fullscreen modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-4 right-4 text-white"
          >
            <XMarkIcon className="h-6 w-6" />
          </Button>

          <div className="relative max-w-4xl max-h-full w-full h-full">
            <MediaPlayer
              src={currentMedia}
              type={mediaType}
              className="w-full h-full object-contain"
            />

            {media.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={prevMedia}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-opacity-70"
                >
                  <ChevronLeftIcon className="h-6 w-6" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={nextMedia}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-opacity-70"
                >
                  <ChevronRightIcon className="h-6 w-6" />
                </Button>

                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {media.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => goToMedia(index)}
                      className={`h-3 w-3 rounded-full ${
                        index === currentIndex
                          ? 'bg-white'
                          : 'bg-white bg-opacity-50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}