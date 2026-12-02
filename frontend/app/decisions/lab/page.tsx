'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CashFlowChart } from '@/components/ui/cash-flow-chart'
import { collectionImpact, defaultFloor, delaySweep, equipmentCost, floorSummary, labDate, labInvoices, labPresets, labStart, labTimeline, million, openingCash, referencePlan, replayWeek, stressDelays, type LabPlan } from '@/lib/cash-lab'
import { formatCurrency, formatNumber } from '@/lib/utils'

const calendar = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'long' })
const date = (day: string) => calendar.format(new Date(`${day}T12:00:00Z`))
const money = formatCurrency
const count = formatNumber
const selectClass = 'mt-2 block w-full rounded-xl border border-border bg-background p-3 text-foreground'
const base = labTimeline(referencePlan)
const replay = replayWeek()

function Panel({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="scroll-mt-6" id={`${id}-section`}>
    <Card>
      <CardHeader><CardTitle id={id}>{title}</CardTitle><CardDescription className="leading-7">{description}</CardDescription></CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  </section>
}

function Results({ label, columns, rows }: { label: string; columns: string[]; rows: ReactNode[][] }) {
  return <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-xl border border-border">
    <table aria-label={label} className="w-full text-start text-sm">
      <thead className="bg-muted"><tr>{columns.map(column => <th scope="col" key={column} className="whitespace-nowrap px-4 py-3 text-start">{column}</th>)}</tr></thead>
      <tbody>{rows.map(([heading, ...cells], i) => <tr key={i} className="border-t border-border">
        <th scope="row" className="px-4 py-3 text-start font-medium">{heading}</th>
        {cells.map((cell, j) => <td key={j} className="whitespace-nowrap px-4 py-3">{cell}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

export default function CashLabPage() {
  const [equipmentDay, setEquipmentDay] = useState<LabPlan['equipmentDay']>(referencePlan.equipmentDay)
  const [atlasDelay, setAtlasDelay] = useState<LabPlan['atlasDelay']>(0)
  const [acceleratedInvoice, setAcceleratedInvoice] = useState<LabPlan['acceleratedInvoice']>(null)
  const [floor, setFloor] = useState(defaultFloor)
  const plan = { equipmentDay, atlasDelay, acceleratedInvoice }
  const selected = labTimeline(plan)
  const summary = floorSummary(selected, floor)
  const largest = labInvoices[0]
  const share = Math.round(100 * largest.amount / labInvoices.reduce((total, invoice) => total + invoice.amount, 0))
  const lastReplay = replay.rows[replay.rows.length - 1]

  function reset() {
    setEquipmentDay(referencePlan.equipmentDay)
    setAtlasDelay(0)
    setAcceleratedInvoice(null)
    setFloor(defaultFloor)
  }

  return <main id="main-content" dir="rtl" className="mx-auto min-h-screen max-w-6xl space-y-6 p-4 text-foreground sm:p-8">
    <header className="space-y-5 overflow-hidden rounded-3xl border border-accent/40 bg-gradient-to-bl from-accent/15 via-surface to-background p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant="accent">حالت آزمایشی · داده کاملاً ساختگی</Badge>
        <Link href="/decisions" className="text-sm font-semibold underline underline-offset-4">بازگشت به میز تصمیم واقعی</Link>
      </div>
      <div className="max-w-3xl space-y-3">
        <p className="text-sm font-semibold text-muted-foreground">پیش‌بین / پرونده تمرینی چاپخانه سپیدار</p>
        <h1 className="text-3xl font-bold sm:text-5xl">دستگاه برش بخریم یا برای حقوق صبر کنیم؟</h1>
        <p className="leading-8 text-muted-foreground">چاپخانه سپیدار باید اجاره، چک کاغذ و حقوق را بپردازد. خرید دستگاه جدید اختیاری است؛ وصول فاکتور اطلس هم قطعی نیست. زمان خرید و وصول را عوض کنید و ببینید پایان کدام روز به کف نقدینگی می‌رسید.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Badge variant="outline">شروع نمونه: {date(labStart)}</Badge>
        <Badge variant="outline">مانده شروع: {money(openingCash)}</Badge>
        <Badge variant="outline">بازه: ۳۰ روز</Badge>
        <Button type="button" variant="outline" onClick={reset}>بازنشانی تمرین</Button>
      </div>
      <p className="text-sm leading-7 text-muted-foreground">این صفحه فقط تمرین است. هیچ حساب واقعی خوانده نمی‌شود و هیچ پرداخت، ثبت سند یا پیامی انجام نمی‌شود. فرض وصول، تضمین دریافت پول نیست.</p>
    </header>

    <Panel id="compare" title="۱. سه مسیر برای یک خرید" description={`دستگاه ${money(equipmentCost)} قیمت دارد. خرید در ${date(labDate(3))}، تعویق تا ${date(labDate(14))} یا حذف خرید را مقایسه کنید. فرض‌های وصول در هر سه مسیر یکسان‌اند.`}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="زمان خرید دستگاه">
        {labPresets.map(({ id, label, plan }) => <Button key={id} type="button" variant={equipmentDay === plan.equipmentDay ? 'primary' : 'outline'} aria-pressed={equipmentDay === plan.equipmentDay} onClick={() => setEquipmentDay(plan.equipmentDay)}>{label}</Button>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>تأخیر فرضی اطلس<select className={selectClass} value={atlasDelay} onChange={event => setAtlasDelay(stressDelays.find(delay => delay === Number(event.target.value)) ?? 0)}>
          {stressDelays.map(delay => <option key={delay} value={delay}>{delay ? `${count(delay)} روز دیرتر` : 'طبق سررسید'}</option>)}
        </select></label>
        <label>وصول زودتر در سناریو<select className={selectClass} value={acceleratedInvoice ?? ''} onChange={event => setAcceleratedInvoice(labInvoices.find(invoice => invoice.id === event.target.value)?.id ?? null)}>
          <option value="">بدون وصول زودتر</option>{labInvoices.map(invoice => <option key={invoice.id} value={invoice.id}>{invoice.label}</option>)}
        </select></label>
      </div>
      {acceleratedInvoice === 'atlas' && <p className="text-sm text-muted-foreground">وصول زودتر اطلس جای فرض تأخیر همین فاکتور را می‌گیرد؛ مبلغ دوباره جمع نمی‌شود.</p>}
      <Results label="مقایسه مسیرهای خرید" columns={['مسیر', 'کمترین مانده', 'روز زیر کف', 'مانده پایان بازه']} rows={labPresets.map(({ label, plan: preset }) => {
        const rows = labTimeline({ ...plan, equipmentDay: preset.equipmentDay })
        const result = floorSummary(rows, floor)
        return [label, money(result.lowest.balance), count(result.daysBelow), money(rows[rows.length - 1].balance)]
      })} />
      <p className="text-sm leading-7 text-muted-foreground">خط پایه در نمودار ثابت است: خرید طبق برنامه و وصول فرضی همه فاکتورها در سررسید. خط‌چین، انتخاب‌های فعلی شماست.</p>
      <CashFlowChart baseline={base} scenario={selected} cashFloor={floor} />
      <details className="space-y-3 rounded-xl border border-border p-3">
        <summary className="cursor-pointer font-medium">ریز رویدادها و مانده روزانه هر دو مسیر</summary>
        <Results label="ریز روزانه آزمایش" columns={['تاریخ نمونه', 'رویدادهای سناریو', 'مانده پایه', 'مانده سناریو']} rows={selected.map((row, i) => [date(row.date), row.entries.map(entry => `${entry.label}: ${money(entry.amount)}`).join(' / ') || '—', money(base[i].balance), money(row.balance)])} />
      </details>
    </Panel>

    <Panel id="floor" title="۲. خط قرمز نقدینگی" description="یک ذخیره دلخواه تعیین کنید. رسیدن دقیق به کف، عبور از آن نیست. این شاخص فقط مانده پایان روز را بررسی می‌کند.">
      <label className="block max-w-xs">کف نقدینگی<select className={selectClass} value={floor} onChange={event => setFloor(Number(event.target.value))}>
        {[0, 10, 20, 35, 50].map(level => <option key={level} value={level * million}>{money(level * million)}</option>)}
      </select></label>
      <dl aria-live="polite" className="grid gap-3 sm:grid-cols-3">
        {[
          ['اولین روز زیر کف', summary.first ? date(summary.first.date) : 'در این بازه دیده نشد'],
          ['روزهای زیر کف', count(summary.daysBelow)],
          ['بیشترین فاصله تا کف', money(summary.gap)],
        ].map(([label, value]) => <div key={label} className="rounded-xl border border-border p-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-2 font-semibold">{value}</dd></div>)}
      </dl>
    </Panel>

    <Panel id="stress" title="۳. اگر بزرگ‌ترین مشتری دیر پرداخت کند" description={`اطلس ${count(share)}٪ از مبلغ فاکتورهای نمونه را دارد. ماتریس، فقط تأخیر اطلس را تغییر می‌دهد؛ زمان خرید حفظ و وصول زودتر برای همه حذف می‌شود.`}>
      <Results label="آزمون فشار تأخیر اطلس" columns={['تأخیر', 'اولین روز زیر کف', 'کمترین مانده', 'فاصله تا کف']} rows={delaySweep(plan, floor).map(result => [
        `${count(result.atlasDelay)} روز`, result.first ? date(result.first.date) : '—', money(result.lowest.balance), money(result.gap),
      ])} />
    </Panel>

    <Panel id="collection" title="۴. وصول کدام فاکتور بیشترین تفاوت را ایجاد می‌کند؟" description={`هر بار فقط یک فاکتور را به ${date(labDate(3))} منتقل می‌کنیم. رتبه‌بندی بر اساس کاهش بیشترین فاصله تا کف است، نه احتمال پرداخت. هیچ پیام یا درخواستی ارسال نمی‌شود.`}>
      <Results label="اثر فرضی وصول زودتر" columns={['فاکتور', 'مبلغ', 'کاهش فاصله تا کف', 'کاهش روزهای زیر کف', 'آزمایش در سناریو']} rows={collectionImpact(plan, floor).map(item => [
        item.label, money(item.amount), money(item.recovered), count(item.daysAvoided),
        <Button key={item.id} type="button" size="sm" variant="outline" aria-label={`وصول زودتر ${item.label} در سناریو`} aria-pressed={acceleratedInvoice === item.id} onClick={() => setAcceleratedInvoice(current => current === item.id ? null : item.id)}>{acceleratedInvoice === item.id ? 'اعمال شده' : 'آزمایش'}</Button>,
      ])} />
      <a href="#compare-section" className="text-sm underline underline-offset-4">دیدن سناریوی انتخاب‌شده</a>
    </Panel>

    <Panel id="replay" title="۵. بازپخش هفته: برنامه چه چیزی را ندید؟" description="یک برنامه ذخیره‌شده را کنار رویدادهای ثبت‌شده در داستان می‌گذاریم. هر دو ساختگی و ثابت‌اند؛ کنترل‌های بالا بازپخش را تغییر نمی‌دهند.">
      <p className="font-semibold">اختلاف پایان هفته (ثبت‌شده منهای برنامه): {money(lastReplay.difference)}</p>
      <ul className="list-inside list-disc space-y-2 text-sm">{replay.drivers.map(driver => <li key={driver.label}>{driver.label}: {money(driver.difference)}</li>)}</ul>
      <Results label="بازپخش روزانه هفته نمونه" columns={['روز', 'مانده برنامه', 'مانده ثبت‌شده در داستان', 'اختلاف']} rows={replay.rows.map(row => [date(row.date), money(row.balance), money(row.recordedBalance), money(row.difference)])} />
    </Panel>
  </main>
}
