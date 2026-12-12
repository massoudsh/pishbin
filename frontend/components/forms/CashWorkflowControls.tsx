'use client'

import { useEffect, useState } from 'react'
import { apiClient, type ForecastComparison, type ForecastSource, type PlannedCashDay } from '@/lib/api'
import type { Invoice } from '@/lib/decision-center'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const field = 'rounded-xl border border-border bg-background p-2 text-foreground'
const date = (day: string) => formatDate(`${day}T12:00:00Z`)
const money = (amount: string) => formatCurrency(Number(amount))
const labels = { baseline: 'بدون وصول فرضی', invoices: 'وصول فرضی فاکتورها', checks: 'وصول فرضی چک‌ها' }

export function InvoiceWorkflow({ invoice, businesses, today, onChange }: { invoice: Invoice; businesses: { id: number; name: string }[]; today: string; onChange: () => void }) {
  const [business, setBusiness] = useState(String(invoice.business_id ?? ''))
  const [promise, setPromise] = useState(invoice.promise_date ?? '')
  const [note, setNote] = useState(invoice.promise_note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(operation: () => Promise<void>) {
    setBusy(true); setError('')
    try { await operation(); onChange() } catch { setError('تغییر ثبت نشد. وضعیت فاکتور را بررسی و دوباره تلاش کنید.') } finally { setBusy(false) }
  }
  return <details className="w-full space-y-3 rounded-xl border border-border p-3">
    <summary className="cursor-pointer text-sm font-medium">کسب‌وکار و قول پرداخت</summary>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void save(() => apiClient.assignInvoiceBusiness(invoice.id, business ? Number(business) : null)) }}>
      <label className="grid gap-1 text-sm">کسب‌وکار فاکتور<select className={field} value={business} disabled={busy} onChange={e => setBusiness(e.target.value)}><option value="">بدون تخصیص</option>{businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <Button type="submit" size="sm" disabled={busy || business === String(invoice.business_id ?? '')}>ثبت تخصیص</Button>
    </form>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void save(() => apiClient.savePaymentPromise(invoice.id, promise || null, note)) }}>
      <label className="grid gap-1 text-sm">تاریخ قول (میلادی)<input type="date" dir="ltr" className={field} min={today} value={promise} required onChange={e => setPromise(e.target.value)} /></label>
      <label className="grid gap-1 text-sm">یادداشت پیگیری<input className={field} maxLength={500} value={note} onChange={e => setNote(e.target.value)} /></label>
      <Button type="submit" size="sm" disabled={busy}>ثبت قول</Button>
      {invoice.promise_date && <Button size="sm" variant="outline" disabled={busy} onClick={() => save(() => apiClient.savePaymentPromise(invoice.id, null, ''))}>حذف قول</Button>}
    </form>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </details>
}

export function ForecastScorecard({ business, start, source, days }: { business: number; start: string; source: ForecastSource; days: PlannedCashDay[] }) {
  const [snapshots, setSnapshots] = useState<Awaited<ReturnType<typeof apiClient.listForecasts>>>([])
  const [comparison, setComparison] = useState<ForecastComparison | null>(null)
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let current = true
    apiClient.listForecasts(business).then(rows => { if (current) setSnapshots(rows) }).catch(() => { if (current) setError('دریافت نسخه‌های ذخیره‌شده انجام نشد.') })
    return () => { current = false }
  }, [business])

  async function save() {
    setBusy(true); setError(''); setNotice('')
    try {
      await apiClient.saveForecast(business, start, source, days)
      setSnapshots(await apiClient.listForecasts(business)); setNotice('نسخه هفتگی ذخیره شد.')
    } catch { setError('ذخیره یا دریافت نسخه انجام نشد. داده‌ها را تازه‌سازی کنید.') } finally { setBusy(false) }
  }

  async function compare(id: string) {
    setSelected(id); setComparison(null); setError('')
    if (!id) return
    setBusy(true)
    try { setComparison(await apiClient.compareForecast(business, Number(id))) }
    catch { setError('مقایسه دریافت نشد.') } finally { setBusy(false) }
  }

  return <div className="space-y-4 rounded-xl border border-border p-4">
    <h3 className="font-semibold">کارنامه هفتگی برنامه</h3>
    <p className="text-sm leading-7 text-muted-foreground">هفت روز کامل از فردا در نمای فعلی را به‌عنوان یک نسخه ثابت ذخیره کنید. مقایسه فقط ردیف‌های بانکی تأییدشده و روزهای کامل را می‌بیند؛ صفرِ تأییدشده به معنی نبود گردش نیست.</p>
    <div className="flex flex-wrap items-end gap-3">
      <Button loading={busy} disabled={days.length !== 7} onClick={save}>ذخیره برنامه هفت‌روزه</Button>
      <label className="grid gap-1 text-sm">مقایسه نسخه ذخیره‌شده<select className={field} value={selected} disabled={busy} onChange={e => void compare(e.target.value)}><option value="">انتخاب نسخه</option>{snapshots.map(row => <option key={row.id} value={row.id}>{date(row.start)} · {labels[row.source]} · {formatNumber(row.id)}</option>)}</select></label>
    </div>
    {notice && <p role="status">{notice}</p>}{error && <p role="alert" className="text-destructive">{error}</p>}
    {comparison && <div className="space-y-3">
      <p className="text-sm">{formatNumber(comparison.completed_days)} از ۷ روز کامل · {formatNumber(comparison.match_count)} ردیف بانکی تأییدشده</p>
      {comparison.rows.length === 0 && <p>هنوز روز کاملی برای مقایسه وجود ندارد.</p>}
      {comparison.rows.map(row => <details className="space-y-2 rounded-xl border border-border p-3" key={row.day}>
        <summary className="cursor-pointer text-sm">{date(row.day)} · اختلاف ورودی {money(row.inflow_difference)} · اختلاف خروجی {money(row.outflow_difference)}</summary>
        <p className="text-sm">برنامه: ورودی {money(row.inflow)}، خروجی {money(row.outflow)} · تأیید بانکی: ورودی {money(row.confirmed_inflow)}، خروجی {money(row.confirmed_outflow)}</p>
        {row.entries.length ? <ul className="list-inside list-disc text-sm">{row.entries.map((entry, index) => <li key={index}>{entry.direction === 'income' ? 'ورودی' : 'خروجی'} · {entry.description || 'بدون شرح'} · {money(entry.amount)}</li>)}</ul> : <p className="text-sm">ردیف بانکی تأییدشده‌ای برای این روز نیست.</p>}
      </details>)}
    </div>}
  </div>
}
