'use client'

import { ForecastScorecard, InvoiceWorkflow } from '@/components/forms/CashWorkflowControls'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Stat } from '@/components/ui/stat'
import { CashFlowChart } from '@/components/ui/cash-flow-chart'
import { apiClient } from '@/lib/api'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { cashAccounts, cashTimeline, collectionQueue, currencyBlocked, customerExposure, DecisionDataSchema, emptyScenario, readiness, scopeDecisionData, shiftDate, tehranToday, type DecisionData, type Scenario } from '@/lib/decision-center'
import { collectionPriorities, followUpMessage, obligationCapacity, paymentReliability, receivablesAging, thirteenWeekView } from '@/lib/insights'

const sections = [
  { id: 'calendar', label: 'تقویم نقدینگی', description: 'چه روزی به پول نیاز دارم؟' },
  { id: 'scenario', label: 'آزمایش تصمیم', description: 'این خرید چه اثری دارد؟' },
  { id: 'collections', label: 'صف وصول', description: 'امروز از چه کسی پیگیری کنم؟' },
  { id: 'weeks', label: 'افق ۱۳ هفته', description: 'هفته‌های آینده چه شکلی است؟' },
  { id: 'customers', label: 'رفتار مشتریان', description: 'کدام رابطه نیاز به توجه دارد؟' },
  { id: 'readiness', label: 'کیفیت داده', description: 'چقدر می‌توانم به اعداد تکیه کنم؟' },
] as const
const fieldClass = 'mt-2 w-full rounded-xl border border-border bg-background p-3 text-foreground'
const linkClass = 'inline-flex items-center justify-center rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted'

export default function DecisionsPage() {
  const [rawData, setData] = useState<DecisionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [unauthorized, setUnauthorized] = useState(false)
  const [active, setActive] = useState<(typeof sections)[number]['id']>('calendar')
  const [today, setToday] = useState(tehranToday)
  const [updatedAt, setUpdatedAt] = useState('')
  const [days, setDays] = useState(30)
  const [scenario, setScenario] = useState<Scenario>(emptyScenario)
  const [bucket, setBucket] = useState('all')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [reminder, setReminder] = useState('')

  const [businesses, setBusinesses] = useState<Awaited<ReturnType<typeof apiClient.getBusinesses>>>([])
  const [business, setBusiness] = useState<number | null>(null)
  const [floor, setFloor] = useState(0)
  const [weekSource, setWeekSource] = useState<'baseline' | 'invoices' | 'checks'>('baseline')
  const data = useMemo(() => rawData ? scopeDecisionData(rawData, business) : null, [rawData, business])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setData(null)
    setUnauthorized(false)
    try {
      const [accounts, checks, invoices, customers, businesses] = await Promise.all([
        apiClient.getAllAccounts(), apiClient.getChecks(), apiClient.getInvoices(), apiClient.getCustomers(), apiClient.getBusinesses(),
      ])
      setData(DecisionDataSchema.parse({ accounts, checks, invoices, customers }))
      setBusinesses(businesses)
      setBusiness(current => businesses.some(item => item.id === current) ? current : null)
      setToday(tehranToday())
      setUpdatedAt(new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }))
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status
      setUnauthorized(status === 401)
      setError(status === 401 ? 'برای مشاهده اطلاعات واقعی کسب‌وکارتان وارد شوید.' : 'دریافت یا اعتبارسنجی اطلاعات کامل نشد. برای جلوگیری از تصمیم اشتباه، اعداد ناقص یا نمونه نمایش نمی‌دهیم.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const baseline = useMemo(() => data ? cashTimeline(data, today, days) : [], [data, today, days])
  const simulated = useMemo(() => data ? cashTimeline(data, today, days, scenario) : [], [data, today, days, scenario])
  const queue = useMemo(() => data ? collectionQueue(data, today) : [], [data, today])
  const exposures = useMemo(() => data ? customerExposure(data, today) : [], [data, today])
  const checks = data ? readiness(data, today) : []
  const blocked = data ? currencyBlocked(data) || cashAccounts(data).length === 0 : true
  const firstShortage = baseline.find(day => day.balance < 0)
  const scenarioShortage = simulated.find(day => day.balance < 0)
  const currentBalance = data ? cashAccounts(data).reduce((sum, a) => sum + a.balance, 0) : 0
  const overdueTotal = queue.filter(i => i.daysLate > 0).reduce((sum, i) => sum + i.amount, 0)
  const capacity = data ? obligationCapacity(data, today) : null
  const priorities = useMemo(() => data ? collectionPriorities(data, today) : [], [data, today])
  const aging = useMemo(() => data ? receivablesAging(data, today) : [], [data, today])
  const weeks = useMemo(() => data ? thirteenWeekView(data, today, 13, weekSource === 'baseline' ? emptyScenario : { ...emptyScenario, receiptSource: weekSource, receiptPercent: 100 }) : [], [data, today, weekSource])
  const firstUnderFloor = weeks.flatMap(w => w.days).find(d => d.balance < floor)
  const priorityOf = (id: number) => priorities.find(p => p.invoiceId === id)
  // Score already includes overdue promises; break ties by the nearest promise
  // and then by invoice id so the order never flickers between renders.
  const sortedQueue = [...queue].sort((a, b) => (
    (priorityOf(b.id)?.score ?? 0) - (priorityOf(a.id)?.score ?? 0)
    || (a.promise_date ?? '9999-12-31').localeCompare(b.promise_date ?? '9999-12-31')
    || a.id - b.id
  ))
  const selected = sections.find(s => s.id === active)!

  function updateScenario(key: Exclude<keyof Scenario, 'receiptSource'>, value: string, max: number) {
    const number = Number(value)
    if (Number.isFinite(number)) setScenario(previous => ({ ...previous, [key]: Math.min(max, Math.max(0, Math.floor(number))) }))
  }

  function exportCalendar() {
    const rows = ['date,inflow_toman,outflow_toman,balance_toman', ...baseline.map(row => `${row.date},${row.inflow},${row.outflow},${row.balance}`)]
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `pishbin-cash-plan-${today}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function copyReminder(text: string) {
    setReminder(text)
    try {
      await navigator.clipboard.writeText(text)
      setNotice('متن پیگیری کپی شد؛ هیچ پیامکی ارسال نشده است.')
    } catch {
      setNotice('کپی خودکار در دسترس نیست؛ متن زیر را انتخاب و کپی کنید.')
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <header className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:p-9">
          <div className="absolute inset-y-0 end-0 w-1 bg-accent" aria-hidden="true" />
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl space-y-3">
              <Badge variant="accent">پیش‌بین / میز تصمیم کسب‌وکار</Badge>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">قبل از تصمیم، فردا را ببین.</h1>
              <p className="leading-8 text-muted-foreground">از میان فاکتورها، چک‌ها و مانده حساب‌ها، به یک سؤال روشن برسید: امروز چه کاری برای نقدینگی‌ام انجام دهم؟</p>
            </div>
            <div className="space-y-3 text-sm">
              <p>{formatDate(`${today}T12:00:00Z`)}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={load} disabled={loading}>{loading ? 'در حال دریافت…' : 'به‌روزرسانی داده‌ها'}</Button>
                <Link className={linkClass} href="/decisions/lab">آزمایشگاه نقدینگی · داده نمونه</Link>
              </div>
              {updatedAt && !loading && !error && <p className="text-xs text-muted-foreground">آخرین دریافت: {updatedAt}</p>}
            </div>
          </div>
        </header>

        {loading ? <div role="status" className="rounded-2xl border border-border p-10 text-center">در حال دریافت حساب‌ها، چک‌ها، فاکتورها و مشتریان…</div> : error ? (
          <Card><CardContent className="space-y-4 pt-5"><p role="alert">{error}</p>{unauthorized ? <Link className={linkClass} href="/login">ورود به حساب</Link> : <Button onClick={load}>تلاش دوباره</Button>}</CardContent></Card>
        ) : data && (
          <>
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-3">
              <label>نمای کسب‌وکار<select className={fieldClass} value={business ?? ''} onChange={e => { setBusiness(e.target.value ? Number(e.target.value) : null); setFloor(0); setReminder(''); setNotice('') }}><option value="">همه کسب‌وکارها (ترکیبی)</option>{businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
              <p className="text-sm text-muted-foreground">فاکتور بدون تخصیص فقط در نمای ترکیبی دیده می‌شود. مانده ترکیبی به معنی امکان جابه‌جایی وجه نیست.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="مانده حساب‌های نقدی" value={blocked ? 'نیاز به بررسی' : formatCurrency(currentBalance)} hint="بدون وام، کارت اعتباری و سرمایه‌گذاری" />
              <Stat label="اولین کسری در برنامه پایه" value={blocked ? 'نامشخص' : firstShortage ? formatDate(`${firstShortage.date}T12:00:00Z`) : 'در این بازه دیده نشد'} hint="فقط تعهدات چک؛ نه تضمین کفایت نقدینگی" />
              <Stat label="مطالبات معوق" value={formatCurrency(overdueTotal)} hint="از فاکتورهای باز؛ به معنی پول در دسترس نیست" />
              <Stat label="پوشش تعهدات با نقدینگی" value={capacity?.ratio === null ? 'نامشخص' : capacity ? `${formatNumber(Math.round(capacity.ratio! * 100))}٪` : '—'} hint={capacity ? capacity.ratio === null ? (blocked ? `${formatCurrency(capacity.used)} تعهد ثبت شده؛ محاسبه به دلیل واحد پول یا حساب نامعتبر متوقف است.` : `${formatCurrency(capacity.used)} تعهد ثبت شده؛ نقدینگی قابل اتکا برای نسبت‌گیری ثبت نشده است.`) : `${formatCurrency(capacity.used)} تعهد در برابر ${formatCurrency(capacity.available)} نقدینگی؛ محاسبه ریاضی، نه اعتبارسنجی` : 'شاخص کیفیت داده، نه امتیاز اعتباری'} />
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
              <nav aria-label="ابزارهای تصمیم‌گیری" className="grid gap-2 sm:grid-cols-2 lg:sticky lg:top-20 lg:grid-cols-1">
                {sections.map((section, index) => (
                  <button key={section.id} type="button" aria-pressed={active === section.id} onClick={() => setActive(section.id)} className={`rounded-2xl border p-4 text-start transition-colors ${active === section.id ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:bg-muted'}`}>
                    <span className="mb-2 block text-xs text-muted-foreground">{formatNumber(index + 1, { minimumIntegerDigits: 2 })}</span>
                    <span className="block font-semibold">{section.label}</span>
                    <span className="mt-2 block text-xs leading-6 text-muted-foreground">{section.description}</span>
                  </button>
                ))}
              </nav>
              <section aria-label={selected.label} className="min-w-0 space-y-5">
                <div><h2 className="text-2xl font-bold">{selected.label}</h2><p className="mt-2 text-muted-foreground">{selected.description}</p></div>

                {(active === 'calendar' || active === 'scenario') && (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <label htmlFor="horizon">بازه بررسی</label>
                      <select id="horizon" className="rounded-xl border border-border bg-surface p-2" value={days} onChange={e => { const next = Number(e.target.value); setDays(next); setScenario(s => ({ ...s, purchaseDay: Math.min(s.purchaseDay, next - 1) })) }}>
                        {[7, 30, 90].map(n => <option key={n} value={n}>{formatNumber(n)} روز</option>)}
                      </select>
                      <Badge variant="outline">تمام مبالغ: تومان</Badge>
                    </div>
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                      {blocked ? 'محاسبه متوقف است: یک حساب نقدی تومانی لازم است و حساب ارزی یا چک متصل به حساب نامعتبر باید بررسی شود.' : 'این برنامه بر اساس تعهدات ثبت‌شده است، نه پیش‌بینی هوش مصنوعی. درآمد احتمالی، هزینه روزمره، اقساط و تراکنش تکرارشونده در پایه لحاظ نشده‌اند. چک صادره معوق یا برگشتی یک‌بار از مانده امروز کنار گذاشته می‌شود تا زمان ثبت تسویه.'}
                    </div>
                  </>
                )}

                {active === 'calendar' && !blocked && (
                  <Card>
                    <CardHeader className="gap-3"><CardTitle>برنامه روزانه پرداخت</CardTitle><CardDescription>موجودی پایان روز پس از کسر چک‌های صادره؛ فاکتور و چک دریافتی فقط در سناریوی انتخابی وارد می‌شوند.</CardDescription><div><Button variant="outline" size="sm" onClick={exportCalendar}>دریافت برنامه CSV</Button></div></CardHeader>
                    <CardContent><CashFlowChart baseline={baseline} /><div className="mt-4 max-h-[460px] overflow-auto rounded-xl border border-border" role="region" aria-label="جدول برنامه روزانه" tabIndex={0}>
                      <table className="financial-table min-w-[460px] text-sm"><caption className="sr-only">برنامه روزانه تعهدات نقدی به تومان</caption><thead className="bg-muted"><tr>{['روز', 'تعهد پرداخت', 'مانده پایان روز', 'سند'].map(label => <th key={label} scope="col" className="p-3 text-start">{label}</th>)}</tr></thead><tbody>
                        {baseline.map(day => <tr key={day.date} className={`border-t border-border ${day.balance < 0 ? 'bg-red-50 dark:bg-red-950/20' : ''}`}>
                          <td className="p-3 whitespace-nowrap">{formatDate(`${day.date}T12:00:00Z`)}</td><td className="p-3">{formatCurrency(day.outflow)}</td><td className="p-3 font-semibold">{formatCurrency(day.balance)}{day.balance < 0 && <span className="block text-xs text-destructive">کسری</span>}</td><td className="p-3">{day.checkIds.map(id => <Link className="me-2 text-accent underline" key={id} href={`/checks#check-${id}`}>چک {formatNumber(id)}</Link>)}</td>
                        </tr>)}
                      </tbody></table>
                    </div></CardContent>
                  </Card>
                )}

                {active === 'scenario' && !blocked && (
                  <Card><CardHeader><CardTitle>اگر این تصمیم را بگیرم…</CardTitle><CardDescription>تغییرات فقط همین‌جا محاسبه می‌شوند؛ هیچ پرداخت یا سندی ثبت نمی‌شود.</CardDescription></CardHeader><CardContent className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label htmlFor="purchase">مبلغ خرید یا پرداخت جدید (تومان)<input id="purchase" className={fieldClass} type="number" min="0" max="1000000000000" step="1" value={scenario.purchase} onChange={e => updateScenario('purchase', e.target.value, 1e12)} /></label>
                      <label htmlFor="purchase-day">چند روز بعد پرداخت شود؟<input id="purchase-day" className={fieldClass} type="number" min="0" max={days - 1} value={scenario.purchaseDay} onChange={e => updateScenario('purchaseDay', e.target.value, days - 1)} /><span className="mt-1 block text-xs text-muted-foreground">{formatDate(`${shiftDate(today, scenario.purchaseDay)}T12:00:00Z`)}</span></label>
                      <label htmlFor="daily-expense">هزینه روزمره تخمینی در هر روز (تومان)<input id="daily-expense" className={fieldClass} type="number" min="0" max="1000000000000" step="1" value={scenario.dailyExpense} onChange={e => updateScenario('dailyExpense', e.target.value, 1e12)} /></label>
                      <label htmlFor="receipt-delay">تأخیر فرضی وصول (روز)<input id="receipt-delay" className={fieldClass} type="number" min="0" max="90" value={scenario.receiptDelay} onChange={e => updateScenario('receiptDelay', e.target.value, 90)} /></label>
                    </div>
                    <label htmlFor="receipt-source" className="block">منبع وصول فرضی
                      <select id="receipt-source" className={fieldClass} value={scenario.receiptSource} onChange={e => setScenario(previous => ({ ...previous, receiptSource: e.target.value === 'checks' ? 'checks' : 'invoices' }))}>
                        <option value="invoices">فقط فاکتورهای باز</option>
                        <option value="checks">فقط چک‌های دریافتی در جریان</option>
                      </select>
                    </label>
                    <label htmlFor="receipt-percent" className="block">سهم فرضی وصول منبع انتخابی: {formatNumber(scenario.receiptPercent)}٪<input id="receipt-percent" className="mt-3 w-full accent-emerald-600" type="range" min="0" max="100" step="10" value={scenario.receiptPercent} onChange={e => updateScenario('receiptPercent', e.target.value, 100)} /></label>
                    <p className="text-sm leading-7 text-muted-foreground">درصد وصول، فرض شماست نه احتمال آماری. برای جلوگیری از جمع‌زدن دوباره یک طلب، فقط منبع انتخابی وارد سناریو می‌شود؛ فاکتورها و چک‌ها با هم جمع نمی‌شوند و مطالبات منبع دیگر لحاظ نمی‌شوند. این انتخاب تطبیق خودکار اسناد یا مجوز تسویه دوباره نیست. مطالبات معوق وارد سناریو نمی‌شوند. فاکتورهای فعلی بر مبنای تومان در نظر گرفته می‌شوند.</p>
                    <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
                      <Stat label="مانده پایان بازه / پایه" value={formatCurrency(baseline[baseline.length - 1].balance)} />
                      <Stat label="مانده پایان بازه / سناریو" value={formatCurrency(simulated[simulated.length - 1].balance)} />
                      <Stat label="کمترین مانده سناریو" value={formatCurrency(Math.min(currentBalance, ...simulated.map(d => d.balance)))} />
                      <Stat label="اولین کسری سناریو" value={scenarioShortage ? formatDate(`${scenarioShortage.date}T12:00:00Z`) : 'دیده نشد'} hint="فقط در محدوده فرض‌های واردشده" />
                    </div>
                    <CashFlowChart baseline={baseline} scenario={simulated} />
                    <details className="rounded-xl border border-border p-4"><summary className="cursor-pointer">مقایسه روزانه و تعهدات تحت تأثیر</summary><div className="max-h-96 overflow-auto" role="region" aria-label="مقایسه برنامه پایه و سناریو" tabIndex={0}><table className="financial-table text-sm"><caption className="sr-only">مقایسه روزانه به تومان</caption><thead><tr>{['روز', 'مانده پایه', 'مانده سناریو', 'تعهدات'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{simulated.map((day, index) => <tr key={day.date}><td>{formatDate(`${day.date}T12:00:00Z`)}</td><td>{formatCurrency(baseline[index].balance)}</td><td>{formatCurrency(day.balance)}{day.balance < 0 && <span className="block text-destructive">کسری</span>}</td><td>{day.checkIds.map(id => <Link key={id} className="me-2 text-accent underline" href={`/checks#check-${id}`}>چک {formatNumber(id)}</Link>)}</td></tr>)}</tbody></table></div></details>
                    <Button variant="outline" onClick={() => setScenario(emptyScenario)}>بازگشت به برنامه پایه</Button>
                  </CardContent></Card>
                )}

                {active === 'collections' && (
                  <>
                    <div className="flex flex-wrap gap-3">
                      <label htmlFor="aging" className="sr-only">فیلتر سررسید</label><select id="aging" value={bucket} onChange={e => setBucket(e.target.value)} className="rounded-xl border border-border bg-surface p-3">
                        {[['all', 'همه مطالبات باز'], ['current', 'هنوز معوق نشده'], ['week', '۱ تا ۷ روز تأخیر'], ['month', '۸ تا ۳۰ روز تأخیر'], ['older', 'بیش از ۳۰ روز تأخیر']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <label htmlFor="customer-search" className="sr-only">جستجوی مشتری</label><input id="customer-search" type="search" placeholder="نام مشتری…" className="rounded-xl border border-border bg-surface p-3" value={query} onChange={e => setQuery(e.target.value)} />
                    </div>
                    <Card><CardHeader><CardTitle>قدمت مطالبات</CardTitle><CardDescription>مبلغ و تعداد فاکتورهای باز در هر بازه تأخیر؛ فقط از اسناد ثبت‌شده.</CardDescription></CardHeader><CardContent>
                      <ul className="grid gap-3 sm:grid-cols-5">{aging.map(row => <li key={row.key} className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">{row.label}</p><p className="mt-1 font-semibold">{formatCurrency(row.amount)}</p><p className="text-xs text-muted-foreground">{formatNumber(row.count)} فاکتور</p></li>)}</ul>
                    </CardContent></Card>
                    <p className="text-sm text-muted-foreground">اولویت بر اساس تأخیر، مبلغ، سابقه تأخیر و چک برگشتی محاسبه می‌شود و دلیل هر رتبه کنار آن نوشته شده است. این رتبه‌بندی امتیاز اعتباری نیست.</p>
                    <div className="space-y-3">
                      {sortedQueue.filter(i => (bucket === 'all' || i.bucket === bucket) && (i.customer?.name ?? '').includes(query.trim())).map(invoice => (
                        <Card key={invoice.id}><CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                          <div className="space-y-2"><h3 className="font-semibold">{invoice.customer?.name || `مشتری ${formatNumber(invoice.customer_id)}`}</h3><p>{formatCurrency(invoice.amount)}</p><p className="text-xs text-muted-foreground">فاکتور {formatNumber(invoice.id)} · {formatDate(`${invoice.due_date}T12:00:00Z`)}</p><Badge variant={invoice.daysLate ? 'warning' : 'neutral'}>{invoice.daysLate ? `${formatNumber(invoice.daysLate)} روز تأخیر` : 'سررسید امروز یا آینده'}</Badge><p className="text-xs leading-6 text-muted-foreground">دلیل اولویت: {(priorityOf(invoice.id)?.reasons ?? []).join(' · ')}</p></div>
                          {invoice.promise_date && <p className="text-sm"><Badge variant={invoice.promise_date < today ? 'warning' : 'neutral'}>{invoice.promise_date < today ? 'قول پرداخت گذشته' : 'قول پرداخت باز'}</Badge> {formatDate(`${invoice.promise_date}T12:00:00Z`)} {invoice.promise_note}</p>}
                          <InvoiceWorkflow invoice={invoice} businesses={businesses} today={today} onChange={() => { void load() }} />
                          <div className="flex flex-wrap gap-2"><Link className={linkClass} href={`/invoices#invoice-${invoice.id}`}>بررسی فاکتور</Link><Button variant="outline" size="sm" onClick={() => copyReminder(followUpMessage(data!, invoice.id, today))}>کپی متن پیگیری</Button></div>
                        </CardContent></Card>
                      ))}
                      {!queue.some(i => (bucket === 'all' || i.bucket === bucket) && (i.customer?.name ?? '').includes(query.trim())) && <p className="rounded-2xl border border-dashed border-border p-8">مطالبه‌ای با این فیلتر پیدا نشد. <Link href="/invoices" className="text-accent underline">مدیریت فاکتورها</Link></p>}
                    </div>
                    {reminder && <div className="space-y-2"><p role="status" className="text-sm">{notice}</p><label htmlFor="reminder" className="text-sm">متن آماده برای بازبینی و ارسال دستی</label><textarea id="reminder" readOnly value={reminder} rows={4} className={fieldClass} /></div>}
                  </>
                )}

                {active === 'customers' && (
                  <div className="space-y-4">
                    <p className="text-sm leading-7 text-muted-foreground">بر پایه فاکتورهای خودتان؛ نه استعلام صیاد و نه اعتبارسنجی رسمی. نبود سابقه به معنی کم‌ریسک بودن نیست.</p>
                    {exposures.length === 0 && <Link className={linkClass} href="/customers">ثبت اولین مشتری</Link>}
                    {exposures.map(customer => <Card key={customer.id}><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{customer.name}</CardTitle><Badge variant={customer.overdue > 0 ? 'warning' : 'neutral'}>{customer.overdue > 0 ? 'مطالبه معوق دارد' : customer.paidCount === 0 ? 'سابقه پرداخت ناکافی' : 'معوق ثبت‌شده ندارد'}</Badge></div></CardHeader><CardContent>
                      {(() => { const reliability = paymentReliability(data!, today, customer.id); return <dl className="mb-4 grid gap-4 text-sm sm:grid-cols-3"><div><dt className="text-muted-foreground">تسویه به‌موقع</dt><dd className="mt-2 font-semibold">{reliability.onTimeRate === null ? 'داده کافی نیست' : `${formatNumber(Math.round(reliability.onTimeRate * 100))}٪ از ${formatNumber(reliability.sampleSize)} فاکتور`}</dd></div><div><dt className="text-muted-foreground">چک برگشتی</dt><dd className="mt-2 font-semibold">{reliability.settledChecks === 0 ? 'چکی ثبت نشده' : `${formatNumber(reliability.bouncedChecks)} از ${formatNumber(reliability.settledChecks)} چک تسویه‌شده`}</dd></div><div><dt className="text-muted-foreground">انقضای سابقه</dt><dd className="mt-2 font-semibold">{reliability.hasHistory ? 'بر پایه تاریخ واقعی' : 'بدون سابقه؛ نامشخص'}</dd></div></dl> })()}
                      <dl className="grid gap-4 text-sm sm:grid-cols-3"><div><dt className="text-muted-foreground">مانده مطالبات</dt><dd className="mt-2 font-semibold">{formatCurrency(customer.openAmount)}</dd></div><div><dt className="text-muted-foreground">از این مبلغ، معوق</dt><dd className="mt-2 font-semibold">{formatCurrency(customer.overdue)}</dd></div><div><dt className="text-muted-foreground">میانگین تأخیر تسویه</dt><dd className="mt-2 font-semibold">{customer.averageDelay === null ? 'داده کافی نیست' : `${formatNumber(customer.averageDelay)} روز / ${formatNumber(customer.paidCount)} فاکتور`}</dd></div></dl>
                      <Link href={`/customers#customer-${customer.id}`} className="mt-4 inline-block text-sm text-accent underline">بررسی پرونده و اطلاعات تماس</Link>
                    </CardContent></Card>)}
                  </div>
                )}

                {active === 'weeks' && (
                  <Card><CardHeader><CardTitle>نمای هفتگی ۱۳ هفته</CardTitle><CardDescription>همان محاسبه روزانه، خلاصه‌شده در هفته‌های هفت‌روزه. وصول فقط با انتخاب یک منبع و به‌صورت فرضی محاسبه می‌شود.</CardDescription></CardHeader><CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                      <label>فرض دریافت<select className={fieldClass} value={weekSource} onChange={e => setWeekSource(e.target.value === 'checks' ? 'checks' : e.target.value === 'invoices' ? 'invoices' : 'baseline')}><option value="baseline">بدون وصول فرضی</option><option value="invoices">تمام فاکتورهای باز از امروز در سررسید</option><option value="checks">تمام چک‌های دریافتی در جریان از امروز در سررسید</option></select></label>
                      {business !== null && <label>کف نقدینگی (تومان)<input className={fieldClass} type="number" min="0" max="1000000000000" value={floor} onChange={e => setFloor(Math.max(0, Math.min(1e12, Number(e.target.value) || 0)))} /></label>}
                    </div>
                    {business !== null && weeks.length > 0 && <p role="status">اولین پایان روز زیر کف: {firstUnderFloor ? formatDate(`${firstUnderFloor.date}T12:00:00Z`) : 'در این بازه دیده نشد'}</p>}
                    {weeks.length === 0 ? <p role="status" className="rounded-xl border border-dashed border-border p-6 text-sm">برای این نما یک حساب نقدی تومانی لازم است؛ حساب ارزی محاسبه را متوقف می‌کند.</p> : <>
                      <div className="overflow-auto rounded-xl border border-border" role="region" aria-label="جدول هفتگی" tabIndex={0}>
                        <table className="financial-table text-sm"><caption className="sr-only">پیش‌بینی هفتگی نقدینگی به تومان</caption><thead><tr>{['هفته', 'ورودی', 'خروجی', 'مانده پایان هفته'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>
                          {weeks.map((week, index) => <tr key={week.weekStart}><td>هفته {formatNumber(index + 1)}<span className="block text-xs text-muted-foreground">{formatDate(`${week.weekStart}T12:00:00Z`)}</span></td><td>{formatCurrency(week.inflow)}</td><td>{formatCurrency(week.outflow)}</td><td className={week.closing < 0 ? 'font-semibold text-destructive' : 'font-semibold'}>{formatCurrency(week.closing)}{week.closing < 0 && <span className="block text-xs">کسری</span>}</td></tr>)}
                        </tbody></table>
                      </div>
                      {weeks.map((week, index) => <details className="rounded-xl border border-border p-3" key={week.weekStart}><summary className="cursor-pointer">ریز اسناد هفته {formatNumber(index + 1)}</summary><ul className="space-y-2 py-2 text-sm">{week.days.map(day => <li key={day.date}>{formatDate(`${day.date}T12:00:00Z`)} · ورودی {formatCurrency(day.inflow)} · خروجی {formatCurrency(day.outflow)} · مانده {formatCurrency(day.balance)}
                        {day.checkIds.map(id => <Link className="ms-2 underline" key={id} href={`/checks#check-${id}`}>چک صادره {formatNumber(id)}</Link>)}
                        {day.receiptIds.map(id => <Link className="ms-2 underline" key={id} href={weekSource === 'checks' ? `/checks#check-${id}` : `/invoices#invoice-${id}`}>{weekSource === 'checks' ? 'چک دریافتی' : 'فاکتور'} {formatNumber(id)}</Link>)}
                      </li>)}</ul></details>)}
                      {business === null ? <p className="text-sm">برای ذخیره کارنامه، یک کسب‌وکار انتخاب کنید.</p> : <ForecastScorecard key={business} business={business} start={shiftDate(today, 1)} source={weekSource} days={[...weeks[0].days.slice(1), weeks[1].days[0]].map(day => ({ day: day.date, inflow: day.inflow, outflow: day.outflow }))} />}
                    </>}
                  </CardContent></Card>
                )}

                {active === 'readiness' && (
                  <Card><CardHeader><CardTitle>قبل از اعتماد به عددها</CardTitle><CardDescription>وجود داده را بررسی می‌کنیم، نه صحت مانده بانک یا کامل بودن دفتر مالی.</CardDescription></CardHeader><CardContent className="space-y-5">
                    {checks.map(check => <div key={check.id} className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5"><div className="max-w-md"><Badge variant={check.ok ? 'success' : 'warning'}>{check.ok ? 'مانع ثبت‌شده ندارد' : 'نیازمند بررسی'}</Badge><h3 className="mt-2 font-semibold">{check.title}</h3><p className="mt-2 text-sm leading-7 text-muted-foreground">{check.detail}</p></div><Link className={linkClass} href={check.href}>بررسی و اصلاح</Link></div>)}
                    <div className="rounded-xl bg-muted p-4 text-sm leading-7">قدم بعد: صورت‌حساب بانک را با دفتر تطبیق دهید؛ بدون انجام این مرحله نمی‌توان صحت مانده را تأیید کرد.<div className="mt-3"><Link href="/reconciliation" className={linkClass}>شروع تطبیق بانکی</Link></div></div>
                  </CardContent></Card>
                )}
              </section>
            </div>
            <footer className="border-t border-border pt-5 text-xs leading-7 text-muted-foreground">انتخاب کسب‌وکار فقط دامنه همین میز تصمیم را تغییر می‌دهد. هیچ وجهی جابه‌جا نمی‌شود و هیچ پیامکی خودکار ارسال نمی‌شود. برای سند جدید، از فرم اصلی استفاده کنید.</footer>
          </>
        )}
      </main>
    </div>
  )
}
