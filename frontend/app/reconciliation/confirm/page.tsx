'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { apiClient, type StatementPreview } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/utils'

const field = 'rounded-xl border border-border bg-background p-2'
const toman = (value: string) => `${formatNumber(Number(value))} تومان`

function MatchRow({ item, unit, onConfirm }: { item: StatementPreview; unit: 'IRT' | 'IRR'; onConfirm: (ids: number[]) => Promise<void> }) {
  const [ids, setIds] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [review, setReview] = useState(false)
  const total = item.candidates.filter(tx => ids.includes(tx.id)).reduce((sum, tx) => sum + Math.round(Number(tx.amount) * 100), 0)
  async function confirm() {
    setBusy(true); setError('')
    try { await onConfirm(ids) } catch { setError('تطبیق ثبت نشد؛ شاید تراکنش قبلاً استفاده شده باشد. دوباره پیش‌نمایش بگیرید.') } finally { setBusy(false); setReview(false) }
  }
  return <Card><CardContent className="space-y-3 pt-5">
    <h2 className="font-semibold">ردیف {formatNumber(item.index)} · <bdi>{item.row.day}</bdi> · {item.row.direction === 'income' ? 'ورودی' : 'خروجی'} · {toman(item.row.amount)}</h2>
    <p className="text-sm">{item.row.description || 'بدون شرح'}{unit === 'IRR' && ` · ${formatNumber(Number(item.original))} ریال ÷ ۱۰`}</p>
    {item.confirmed ? <p role="status">قبلاً تأیید شده است.</p> : item.duplicate ? <p role="alert">ردیف‌های یکسان در فایل؛ تطبیق خودکار ممکن نیست. ابتدا منبع را بررسی کنید.</p> : <>
      {item.groups.length > 1 && <p className="text-sm font-semibold">چند تطبیق ممکن وجود دارد؛ مورد صحیح را بررسی کنید.</p>}
      {item.candidates.length === 0 && <p className="text-sm">تراکنش قابل انتخابی در بازه سه‌روزه یافت نشد.</p>}
      <div className="flex flex-wrap gap-2">{item.groups.map(group => <Button key={group.join(',')} variant="outline" size="sm" disabled={busy || review} onClick={() => setIds(group)}>پیشنهاد: {group.map(id => formatNumber(id)).join(' + ')}</Button>)}</div>
      {item.candidates.length > 0 && <fieldset disabled={busy || review} className="max-h-56 space-y-2 overflow-auto"><legend className="text-sm">انتخاب تراکنش‌های ثبت‌شده</legend>{item.candidates.map(tx => <label key={tx.id} className="flex gap-2 text-sm"><input type="checkbox" checked={ids.includes(tx.id)} onChange={e => setIds(current => e.target.checked ? [...current, tx.id] : current.filter(id => id !== tx.id))} /><span>#{formatNumber(tx.id)} · <bdi>{tx.day}</bdi> · {toman(tx.amount)}{tx.check_id !== null && ` · چک ${formatNumber(tx.check_id)}`}</span></label>)}</fieldset>}
      <p className="text-sm">جمع انتخاب: {formatCurrency(total / 100)}{total % 100 !== 0 && ` (دقیق: ${formatNumber(total / 100)} تومان)`}</p>
      {review ? <div className="flex flex-wrap items-center gap-2"><span className="text-sm">فقط لینک ثبت می‌شود؛ مانده تغییر نمی‌کند.</span><Button loading={busy} onClick={confirm}>تأیید نهایی</Button><Button disabled={busy} variant="outline" onClick={() => setReview(false)}>انصراف</Button></div> : <Button disabled={!ids.length || ids.length > 20 || total !== Math.round(Number(item.row.amount) * 100)} onClick={() => setReview(true)}>بازبینی و تأیید</Button>}
      {error && <p role="alert">{error}</p>}
    </>}
  </CardContent></Card>
}

export default function ConfirmStatementPage() {
  const [accounts, setAccounts] = useState<Awaited<ReturnType<typeof apiClient.getAllAccounts>>>([])
  const [account, setAccount] = useState('')
  const [unit, setUnit] = useState<'IRT' | 'IRR'>('IRT')
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<Awaited<ReturnType<typeof apiClient.previewStatement>> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let current = true
    apiClient.getAllAccounts().then(rows => { if (current) setAccounts(rows.filter(a => a.currency === 'IRT' && ['checking', 'savings', 'other'].includes(a.account_type))) }).catch(() => { if (current) setError('فهرست حساب‌ها دریافت نشد.') })
    return () => { current = false }
  }, [])
  async function preview() {
    if (!file || !account) return
    setBusy(true); setError(''); setResult(null)
    try { setResult(await apiClient.previewStatement(file, Number(account), unit)) }
    catch { setError('پیش‌نمایش انجام نشد. حساب، تاریخ‌ها و ساختار CSV را بررسی کنید.') } finally { setBusy(false) }
  }
  return <><Navbar /><main id="main-content" className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <Link href="/reconciliation" className="underline">بازگشت به گزارش تطبیق</Link>
    <h1 className="text-3xl font-bold">تأیید تطبیق بانکی</h1>
    <p className="text-sm leading-7">یک ردیف بانکی را به یک یا چند تراکنش موجود پیوند دهید. فایل UTF-8 با ستون‌های <bdi>date,amount,type,description</bdi>، تاریخ میلادی و نوع <bdi>income</bdi> یا <bdi>expense</bdi>. بازه تطبیق سه روز است.</p>
    <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void preview() }}>
      <label className="grid gap-1">حساب<select className={field} disabled={busy} required value={account} onChange={e => { setAccount(e.target.value); setResult(null) }}><option value="">انتخاب حساب</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name} · #{formatNumber(a.id)}</option>)}</select></label>
      <label className="grid gap-1">واحد مبلغ فایل<select className={field} disabled={busy} value={unit} onChange={e => { setUnit(e.target.value === 'IRR' ? 'IRR' : 'IRT'); setResult(null) }}><option value="IRT">تومان</option><option value="IRR">ریال</option></select></label>
      <label className="grid gap-1">فایل CSV<input className={field} type="file" accept=".csv,text/csv" disabled={busy} required onChange={e => { setFile(e.target.files?.[0] ?? null); setResult(null) }} /></label>
      <Button type="submit" loading={busy}>پیش‌نمایش</Button>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <div className="space-y-4">
      {result.errors.length > 0 && <p role="alert">ردیف نامعتبر: {result.errors.map(i => formatNumber(i)).join('، ')}</p>}
      {result.rows.length === 0 && <p>ردیف قابل بررسی یافت نشد.</p>}
      {result.rows.map(item => <MatchRow key={item.index} item={item} unit={unit} onConfirm={async ids => {
        await apiClient.confirmStatement(Number(account), item.row, ids)
        setResult(current => current && ({ ...current, rows: current.rows.map(row => row.index === item.index ? { ...row, confirmed: true } : row) }))
      }} />)}
    </div>}
  </main></>
}
