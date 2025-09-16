import { useState, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import {
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon
} from '@heroicons/react/24/outline'

interface MediaPlayerProps {
  src: string
  type: 'image' | 'video' | 'audio'
  className?: string
}

export const MediaPlayer = ({ src, type, className = '' }: MediaPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement>(null)

  const togglePlay = () => {
    if (mediaRef.current) {
      if (isPlaying) {
        mediaRef.current.pause()
      } else {
        mediaRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleMute = () => {
    if (mediaRef.current) {
      mediaRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  if (type === 'image') {
    return (
      <img
        src={src}
        alt="Media content"
        className={`w-full h-auto object-cover rounded-lg ${className}`}
      />
    )
  }

  return (
    <div className="relative group">
      {type === 'video' ? (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={src}
          className={`w-full h-auto object-cover rounded-lg ${className}`}
          loop
          onClick={togglePlay}
        />
      ) : (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={src}
          className="w-full"
        />
      )}

      {(type === 'video' || type === 'audio') && (
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between p-2 bg-black bg-opacity-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            onClick={togglePlay}
            className="text-white hover:bg-white hover:bg-opacity-20"
          >
            {isPlaying ? (
              <PauseIcon className="h-4 w-4" />
            ) : (
              <PlayIcon className="h-4 w-4" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMute}
            className="text-white hover:bg-white hover:bg-opacity-20"
          >
            {isMuted ? (
              <SpeakerXMarkIcon className="h-4 w-4" />
            ) : (
              <SpeakerWaveIcon className="h-4 w-4" />
            )}
          </Button>
        </div>
      )}
    </div>
  )
}