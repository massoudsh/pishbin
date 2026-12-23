'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { fa } from '@/lib/fa'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoadError } from '@/components/ui/LoadError'

interface CustomerRow {
  id: number
  name: string
  phone: string | null
  email: string | null
  national_id: string | null
  notes: string | null
}

interface ScoreData {
  total_invoices: number
  paid_invoices: number
  avg_days_late: number
  total_checks: number
  bounced_checks: number
  bounced_check_rate: number
}

export default function CustomersPage() {
  const [list, setList] = useState<CustomerRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [scores, setScores] = useState<Record<number, ScoreData>>({})
  const [scoreLoadingId, setScoreLoadingId] = useState<number | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', email: '', national_id: '', notes: '' })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    setLoading(true)
    setLoadError('')
    try {
      const customers = await apiClient.getCustomers()
      setList(Array.isArray(customers) ? (customers as CustomerRow[]) : [])
    } catch (err) {
      setList([])
      setLoadError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('نام مشتری را وارد کنید.')
      return
    }
    setSaving(true)
    try {
      await apiClient.createCustomer({
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        national_id: form.national_id.trim() || undefined,
        notes: form.notes.trim() || undefined,
      })
      setForm({ name: '', phone: '', email: '', national_id: '', notes: '' })
      load()
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (!confirm(fa.customers.removeConfirm)) return
    try {
      await apiClient.deleteCustomer(id)
      load()
    } catch (err) {
      setError(getApiErrorMessage(err))
    }
  }

  async function handleViewScore(id: number) {
    if (scores[id]) {
      setScores((s) => {
        const next = { ...s }
        delete next[id]
        return next
      })
      return
    }
    setScoreLoadingId(id)
    try {
      const score = await apiClient.getCustomerScore(id)
      setScores((s) => ({ ...s, [id]: score }))
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setScoreLoadingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-foreground">{fa.customers.title}</h1>
        </div>

        <Card className="mb-8">
          <CardHeader><CardTitle>{fa.customers.addCustomer}</CardTitle></CardHeader>
          <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-md text-sm">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">{fa.customers.name}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 border border-border rounded-xl bg-surface text-foreground"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">{fa.customers.phone}</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-surface text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">{fa.customers.email}</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-surface text-foreground"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">{fa.customers.nationalId}</label>
                <input
                  type="text"
                  value={form.national_id}
                  onChange={(e) => setForm((f) => ({ ...f, national_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-surface text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">{fa.customers.notesOptional}</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 border border-border rounded-xl bg-surface text-foreground"
                />
              </div>
            </div>
          <Button type="submit" disabled={saving}>
              {saving ? fa.customers.addingCustomer : fa.customers.addCustomer}
            </Button>
          </form>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border"><CardTitle>{fa.customers.listTitle}</CardTitle></CardHeader>
          <CardContent className="p-0">
          {loading ? (
            <div className="p-6 text-muted-foreground">{fa.common.loading}</div>
          ) : loadError ? (
            <div className="p-4"><LoadError message={loadError} onRetry={load} loading={loading} /></div>
          ) : list.length === 0 ? (
            <div className="p-6 text-muted-foreground">{fa.customers.noCustomersYet} {fa.customers.addOneAbove}</div>
          ) : (
            <ul className="divide-y divide-border">
              {list.map((c) => (
                <li key={c.id} id={`customer-${c.id}`} className="scroll-mt-24 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-foreground">{c.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {[c.phone, c.email, c.national_id].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => handleViewScore(c.id)} className="text-sm text-accent  hover:underline">
                        {scoreLoadingId === c.id ? fa.common.loading : fa.customers.viewScore}
                      </button>
                      <button type="button" onClick={() => handleDelete(c.id)} className="text-sm text-destructive hover:underline">
                        {fa.customers.remove}
                      </button>
                    </div>
                  </div>
                  {scores[c.id] && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-muted/50 rounded-xl p-3">
                      <div>
                        <p className="text-xs text-muted-foreground">{fa.customers.avgDaysLate}</p>
                        <p className="font-semibold text-foreground">{scores[c.id].avg_days_late} {fa.customers.days}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{fa.customers.bouncedCheckRate}</p>
                        <p className="font-semibold text-foreground">{Math.round(scores[c.id].bounced_check_rate * 100)}٪</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{fa.customers.totalInvoices}</p>
                        <p className="font-semibold text-foreground">{scores[c.id].total_invoices}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{fa.customers.totalChecks}</p>
                        <p className="font-semibold text-foreground">{scores[c.id].total_checks}</p>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          </CardContent>
        </Card>

        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/dashboard" className="text-accent hover:underline">
            {fa.customers.backToDashboard}
          </Link>
        </p>
      </main>
    </div>
  )
}
