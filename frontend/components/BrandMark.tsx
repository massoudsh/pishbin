import Link from 'next/link'
import { cn } from '@/lib/utils'

export function BrandGlyph({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('brand-mark shrink-0', className)}>
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="none">
        <path d="M4 17.5h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".65" />
        <rect x="6" y="11" width="3" height="5" rx="1" fill="currentColor" />
        <rect x="10.5" y="8" width="3" height="8" rx="1" fill="currentColor" />
        <rect x="15" y="5.5" width="3" height="10.5" rx="1" fill="currentColor" />
      </svg>
    </span>
  )
}

export function BrandMark({ href = '/', subtitle, className }: { href?: string; subtitle?: string; className?: string }) {
  return (
    <Link href={href} className={cn('inline-flex items-center gap-2.5 text-foreground', className)} aria-label="پیش‌بین">
      <BrandGlyph />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight">پیش‌بین</span>
        {subtitle && <span className="mt-1 text-[11px] font-medium text-muted-foreground">{subtitle}</span>}
      </span>
    </Link>
  )
}
