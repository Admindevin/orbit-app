import { useRef, ReactNode } from 'react'
import { Button } from '@/components/ui/Button'

interface MediaUploaderProps {
  onMediaUpload: (files: File[]) => void
  children: ReactNode
  accept?: string
  multiple?: boolean
}

export const MediaUploader = ({
  onMediaUpload,
  children,
  accept = 'image/*,video/*',
  multiple = true
}: MediaUploaderProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    if (files.length > 0) {
      onMediaUpload(files)
    }
    // Reset the input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
        className="hidden"
      />
      <div onClick={handleClick}>
        {children}
      </div>
    </>
  )
}