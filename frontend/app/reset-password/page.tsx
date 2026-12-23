'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiClient, getApiErrorMessage } from '@/lib/api'

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!token) {
      setError('Missing reset link. Request a new password reset from the login page.')
      return
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters and contain a letter and a digit.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await apiClient.resetPassword(token, newPassword)
      setSuccess(true)
      setTimeout(() => router.push('/login'), 2000)
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md w-full space-y-6 p-8 bg-surface rounded-xl shadow-lg border border-border dark:border-border">
          <div className="flex flex-col items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-lg bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm">
                PB
              </div>
              <span className="font-semibold text-foreground">Pishbin</span>
            </Link>
            <h2 className="text-center text-xl font-bold text-foreground">
              Password reset
            </h2>
            <p className="text-center text-sm text-muted-foreground">
              Your password has been updated. Redirecting to sign in...
            </p>
          </div>
          <Link href="/login" className="block text-center text-sm text-accent  hover:underline">
            Sign in now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full space-y-8 p-8 bg-surface rounded-xl shadow-lg border border-border dark:border-border">
        <div className="flex flex-col items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-lg bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm">
              PB
            </div>
            <span className="font-semibold text-foreground">Pishbin</span>
          </Link>
          <h2 className="text-center text-2xl font-bold text-foreground">
            Set new password
          </h2>
          <p className="text-center text-sm text-muted-foreground">
            Enter your new password below (min 8 characters, at least one letter and one digit).
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
              {error}
            </div>
          )}
          {!token && (
            <div className="bg-warning-surface  border border-warning/40 text-warning px-4 py-3 rounded-md text-sm">
              No reset token in URL. Use the link from your password reset email, or{' '}
              <Link href="/forgot-password" className="underline">request a new one</Link>.
            </div>
          )}
          <div>
            <label htmlFor="new_password" className="sr-only">New password</label>
            <input
              id="new_password"
              name="new_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="appearance-none relative block w-full px-3 py-2 border border-border rounded-md placeholder:text-muted-foreground text-foreground bg-surface focus:outline-none focus:ring-accent/40 focus:border-accent sm:text-sm"
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="confirm_password" className="sr-only">Confirm password</label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              className="appearance-none relative block w-full px-3 py-2 border border-border rounded-md placeholder:text-muted-foreground text-foreground bg-surface focus:outline-none focus:ring-accent/40 focus:border-accent sm:text-sm"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={loading || !token}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-accent-foreground bg-accent hover:bg-accent/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent/40 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Reset password'}
            </button>
          </div>
          <div className="text-center">
            <Link href="/login" className="text-sm text-accent  hover:underline">
              Back to sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
