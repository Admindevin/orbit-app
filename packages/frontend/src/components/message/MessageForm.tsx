import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PaperAirplaneIcon } from '@heroicons/react/24/outline'

interface MessageFormProps {
  onSendMessage: (message: string) => void
  disabled?: boolean
}

export const MessageForm = ({ onSendMessage, disabled = false }: MessageFormProps) => {
  const [message, setMessage] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (message.trim() && !disabled) {
      onSendMessage(message.trim())
      setMessage('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 dark:border-gray-700">
      <div className="flex space-x-2">
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          disabled={disabled}
          className="flex-1"
        />
        <Button
          type="submit"
          disabled={!message.trim() || disabled}
          size="sm"
        >
          <PaperAirplaneIcon className="h-4 w-4" />
        </Button>
      </div>
    </form>
  )
}