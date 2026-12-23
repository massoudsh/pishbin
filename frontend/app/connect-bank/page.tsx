'use client'

import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'

export default function ConnectBankPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main id="main-content" className="max-w-2xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-foreground">Link bank account</h1>
        <p className="mt-2 text-muted-foreground">
          Connect your bank to automatically import transactions. This feature is coming soon.
        </p>
        <div className="mt-8 rounded-xl border border-dashed border-border bg-muted/50 bg-surface/50 p-8 text-center">
          <p className="text-muted-foreground">
            We are evaluating open banking providers (e.g. Plaid, Yodlee) for your region. You can still add accounts manually and use Banking to paste SMS or notifications.
          </p>
          <Link
            href="/accounts"
            className="mt-4 inline-flex items-center px-4 py-2 bg-accent text-accent-foreground rounded-md hover:bg-accent text-sm font-medium"
          >
            Add account manually
          </Link>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/dashboard" className="text-accent  hover:underline">
            Back to dashboard
          </Link>
        </p>
      </main>
    </div>
  )
}
