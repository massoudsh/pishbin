'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { fa } from '@/lib/fa'
import { Button } from '@/components/ui/button'
import { LoadError } from '@/components/ui/LoadError'

interface PaymentRow {
  id: number
  amount_rials: number
  description: string | null
  authority: string | null
  status: string
  ref_id: string | null
  gateway: string
  created_at: string | null
}

interface AccountRow {
  id: number
  name: string
  account_type: string
  balance: number
  currency: string
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [accounts, setAccounts] = useState<AccountRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')
  const [amountRials, setAmountRials] = useState('')
  const [description, setDescription] = useState('')
  const [recordingId, setRecordingId] = useState<number | null>(null)
  const [recordAccountId, setRecordAccountId] = useState<string>('')
  const [recordError, setRecordError] = useState('')

  useEffect(() => {
    loadPayments()
    loadAccounts()
  }, [])

  async function loadAccounts() {
    try {
      const data = await apiClient.getAccounts()
      setAccounts(Array.isArray(data) ? data : [])
    } catch {
      setAccounts([])
    }
  }

  async function loadPayments() {
    setLoading(true)
    setLoadError('')
    try {
      const data = await apiClient.getPayments()
      setPayments(Array.isArray(data) ? data : [])
    } catch (err) {
      setPayments([])
      setLoadError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function handleRequestPayment(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const amount = parseInt(amountRials, 10)
    if (!amount || amount < 1000) {
      setError('مبلغ باید حداقل ۱٬۰۰۰ ریال باشد.')
      return
    }
    setRequesting(true)
    try {
      const res = await apiClient.requestZarinPalPayment({
        amount_rials: amount,
        description: description.trim() || undefined,
      })
      if (res.payment_url) {
        window.location.href = res.payment_url
        return
      }
      setError('درگاه لینک پرداخت را برنگرداند.')
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setRequesting(false)
    }
  }

  async function handleRecordIncome(paymentId: number) {
    const accountId = parseInt(recordAccountId, 10)
    if (!accountId) {
      setRecordError('برای ثبت درآمد یک حساب انتخاب کنید.')
      return
    }
    setRecordError('')
    setRecordingId(paymentId)
    try {
      await apiClient.recordPaymentAsIncome(paymentId, accountId)
      setRecordingId(null)
      setRecordAccountId('')
      loadPayments()
    } catch (err) {
      setRecordError(getApiErrorMessage(err))
    } finally {
      setRecordingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl font-bold text-foreground">{fa.payments.zarinpalTitle}</h1>
          <p className="mt-1 w-full text-sm text-muted-foreground">
            درخواست پرداخت را ثبت کنید و پرداخت را در زرین‌پال کامل کنید؛ سپس به همین صفحه برمی‌گردید.
          </p>
        </div>

        <div className="bg-surface rounded-xl shadow-sm border border-border p-6 mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">درخواست پرداخت جدید</h2>
          <form onSubmit={handleRequestPayment} className="space-y-4">
            {error && (
              <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="amount_rials" className="block text-sm font-medium text-foreground mb-1">
                مبلغ (ریال)
              </label>
              <input
                id="amount_rials"
                type="number"
                min={1000}
                step={1000}
                className="w-full px-3 py-2 border border-border rounded-md bg-surface text-foreground"
                placeholder="مثلاً ۱۰۰۰۰۰"
                value={amountRials}
                onChange={(e) => setAmountRials(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-foreground mb-1">
                توضیح (اختیاری)
              </label>
              <input
                id="description"
                type="text"
                maxLength={255}
                className="w-full px-3 py-2 border border-border rounded-md bg-surface text-foreground"
                placeholder="مثلاً شارژ کیف پول"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={requesting}>
              {requesting ? 'در حال انتقال…' : 'پرداخت با زرین‌پال'}
            </Button>
          </form>
        </div>

        <div className="bg-surface rounded-xl shadow-sm border border-border overflow-hidden">
          <h2 className="text-lg font-semibold text-foreground p-4 border-b border-border">
            سابقهٔ پرداخت‌ها
          </h2>
          {loading ? (
            <div className="p-6 text-muted-foreground">{fa.common.loading}</div>
          ) : loadError ? (
            <div className="p-4"><LoadError message={loadError} onRetry={loadPayments} loading={loading} /></div>
          ) : payments.length === 0 ? (
            <div className="p-6 text-muted-foreground">هنوز پرداختی ثبت نشده است.</div>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {payments.map((p) => (
                  <li key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-foreground">
                        {new Intl.NumberFormat('fa-IR').format(Number(p.amount_rials))} ریال
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {p.description || '—'} · {p.created_at ? new Date(p.created_at).toLocaleDateString('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' }) : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium px-2 py-1 rounded ${
                          p.status === 'completed'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : p.status === 'failed'
                              ? 'bg-destructive/10  text-destructive'
                              : 'bg-muted text-foreground'
                        }`}
                      >
                        {p.status}
                      </span>
                      {p.status === 'completed' && (
                        <div className="flex items-center gap-1">
                          {recordingId === p.id ? (
                            <span className="text-xs text-muted-foreground">Recording...</span>
                          ) : (
                            <>
                              <select
                                value={recordAccountId}
                                onChange={(e) => setRecordAccountId(e.target.value)}
                                className="text-sm border border-border rounded bg-surface text-foreground py-1 px-2"
                                aria-label="Account to record income"
                              >
                                <option value="">Account</option>
                                {accounts.map((a) => (
                                  <option key={a.id} value={a.id}>{a.name}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRecordIncome(p.id)}
                                disabled={!recordAccountId || recordingId !== null}
                                className="text-xs px-2 py-1 bg-accent text-accent-foreground rounded hover:bg-accent disabled:opacity-50"
                              >
                                Record as income
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {recordError && (
                <div className="p-4 bg-destructive/10 text-destructive text-sm">
                  {recordError}
                </div>
              )}
            </>
          )}
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/dashboard" className="text-accent  hover:underline">
            {fa.payments.backToDashboard}
          </Link>
        </p>
      </main>
    </div>
  )
}
