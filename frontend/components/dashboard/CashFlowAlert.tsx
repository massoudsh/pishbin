'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiClient } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { fa } from '@/lib/fa'

interface CashFlowAlertItem {
  type: string
  days: number
  current_balance: number
  projected_balance: number
  threshold: number
  alert_type: 'warning' | 'critical'
}

export function CashFlowAlert() {
  const [alerts, setAlerts] = useState<CashFlowAlertItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .getCashFlowAlerts()
      .then(setAlerts)
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading || alerts.length === 0) return null

  const alert = alerts[0]
  const critical = alert.alert_type === 'critical'

  return (
    <div
      className={
        critical
          ? 'mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4'
          : 'mb-6 rounded-xl border border-warning/40 bg-warning-surface p-4'
      }
    >
      <h3 className={critical ? 'text-sm font-semibold text-destructive mb-2' : 'text-sm font-semibold text-warning mb-2'}>
        {fa.cashFlow.forecastTitle}
      </h3>
      <p className={critical ? 'text-sm text-destructive' : 'text-sm text-warning'}>
        {critical ? fa.cashFlow.riskCritical : fa.cashFlow.riskWarning}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className={critical ? 'text-destructive' : 'text-warning'}>
          {fa.cashFlow.currentBalance}: <span className="font-medium">{formatCurrency(alert.current_balance)}</span>
        </span>
        <span className={critical ? 'text-destructive font-medium' : 'text-warning font-medium'}>
          {fa.cashFlow.projectedBalance} ({alert.days} روز): {formatCurrency(alert.projected_balance)}
        </span>
      </div>
      <Link
        href="/checks"
        className={critical ? 'mt-2 inline-block text-sm font-medium text-destructive hover:text-destructive' : 'mt-2 inline-block text-sm font-medium text-warning hover:text-warning'}
      >
        {fa.common.viewAll} ←
      </Link>
    </div>
  )
}
