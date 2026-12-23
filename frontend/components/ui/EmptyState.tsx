'use client'

import Link from 'next/link'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel: string
  actionHref?: string
  onAction?: () => void
  className?: string
}

export function EmptyState({ title, description, actionLabel, actionHref, onAction, className = '' }: EmptyStateProps) {
  const buttonClass = 'mt-4 inline-flex items-center px-4 py-2 bg-accent text-accent-foreground rounded-md hover:bg-accent text-sm font-medium'
  return (
    <div
      className={`rounded-xl border border-dashed border-border bg-muted/50 bg-surface/50 p-8 text-center ${className}`}
    >
      <h3 className="text-lg font-medium text-foreground">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">{description}</p>
      {onAction ? (
        <button type="button" onClick={onAction} className={buttonClass}>
          {actionLabel}
        </button>
      ) : actionHref ? (
        <Link href={actionHref} className={buttonClass}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  )
}
