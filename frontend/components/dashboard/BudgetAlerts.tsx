'use client'

import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/utils'
import Link from 'next/link'

interface AlertItem {
  budget_id: number
  budget_name: string
  spent: number
  budget_amount: number
  percentage: number
  alert_type: string
}

export function BudgetAlerts() {
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .getAlerts()
      .then(setAlerts)
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading || alerts.length === 0) return null

  return (
    <div className="mb-6 rounded-xl border border-warning/40 bg-warning-surface p-4">
      <h3 className="text-sm font-semibold text-warning mb-2">Budget alerts</h3>
      <ul className="space-y-2">
        {alerts.map((a) => (
          <li key={a.budget_id} className="flex items-center justify-between text-sm">
            <Link href="/budgets" className="font-medium text-warning hover:underline">
              {a.budget_name}
            </Link>
            <span className={a.alert_type === 'critical' ? 'text-destructive font-medium' : 'text-warning'}>
              {formatCurrency(a.spent)} / {formatCurrency(a.budget_amount)} ({formatNumber(Math.round(a.percentage))}٪)
            </span>
          </li>
        ))}
      </ul>
      <Link href="/budgets" className="mt-2 inline-block text-sm font-medium text-warning hover:text-warning">
        View budgets →
      </Link>
    </div>
  )
}
