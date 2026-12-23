'use client'

import { Button } from '@/components/ui/button'

export function LoadError({ message, onRetry, loading, retryLabel = 'تلاش دوباره' }: {
  message?: string
  onRetry?: () => void
  loading?: boolean
  retryLabel?: string
}) {
  return (
    <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
      <p className="font-semibold text-destructive">داده‌های واقعی بارگذاری نشد</p>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">
        {message || 'اتصال به سرور برقرار نشد. برای جلوگیری از تصمیم بر پایه عدد اشتباه، اطلاعات نمونه یا ساختگی نمایش داده نمی‌شود.'}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry} disabled={loading}>
          {loading ? 'در حال تلاش…' : retryLabel}
        </Button>
      )}
    </div>
  )
}
