import { useState, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { MediaUploader } from '@/components/media/MediaUploader'
import { Avatar } from '@/components/user/Avatar'
import { 
  PhotoIcon, 
  XMarkIcon 
} from '@heroicons/react/24/outline'

interface PostFormProps {
  onSubmit: (content: string, media?: File[]) => void
  placeholder?: string
  autoFocus?: boolean
}

export const PostForm = ({ 
  onSubmit, 
  placeholder = "What's happening?", 
  autoFocus = false 
}: PostFormProps) => {
  const [content, setContent] = useState('')
  const [mediaFiles, setMediaFiles] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { user } = useAuth()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() && mediaFiles.length === 0) return

    setIsSubmitting(true)
    try {
      await onSubmit(content, mediaFiles)
      setContent('')
      setMediaFiles([])
    } catch (error) {
      console.error('Failed to create post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMediaUpload = (files: File[]) => {
    setMediaFiles(prev => [...prev, ...files])
  }

  const removeMedia = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index))
  }

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex space-x-4">
        <Avatar user={user} size="md" />
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value)
              adjustTextareaHeight()
            }}
            placeholder={placeholder}
            className="w-full resize-none border-0 bg-transparent text-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-0"
            rows={1}
            autoFocus={autoFocus}
          />
          
          {/* Media preview */}
          {mediaFiles.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {mediaFiles.map((file, index) => (
                <div key={index} className="relative group">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Media ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-black bg-opacity-50 text-white"
                    onClick={() => removeMedia(index)}
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <MediaUploader onMediaUpload={handleMediaUpload}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  <PhotoIcon className="h-5 w-5" />
                </Button>
              </MediaUploader>
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!content.trim() && mediaFiles.length === 0}
            >
              Post
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}