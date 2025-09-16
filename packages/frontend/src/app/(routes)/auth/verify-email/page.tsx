'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '@/components/auth/AuthLayout'

export default function VerifyEmailPage() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    // Simulate verification
    setTimeout(() => {
      setLoading(false)
      router.push('/feed')
    }, 1000)
  }

  const resendCode = () => {
    // Handle resend logic
    console.log('Resending verification code...')
  }

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="We've sent a verification code to your email"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          label="Verification Code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
          placeholder="Enter 6-digit code"
          maxLength={6}
        />

        <Button
          type="submit"
          loading={loading}
          className="w-full"
          size="lg"
        >
          Verify Email
        </Button>

        <div className="text-center space-y-2">
          <p className="text-sm text-gray-600">
            Didn't receive the code?{' '}
            <button
              type="button"
              onClick={resendCode}
              className="text-blue-600 hover:text-blue-500 font-medium"
            >
              Resend
            </button>
          </p>
          <Link
            href="/auth/login"
            className="text-sm text-blue-600 hover:text-blue-500 font-medium"
          >
            Back to Sign In
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}