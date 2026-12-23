import { cashAccounts, cashTimeline, currencyBlocked, daysBetween, emptyScenario, openInvoices, type DecisionData, type Scenario } from './decision-center'

function faNumber(value: number) {
  return value.toLocaleString('fa-IR', { maximumFractionDigits: 0, useGrouping: false })
}

function faDate(day: string) {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${day}T12:00:00Z`))
}

/**
 * Five SME decision features derived only from recorded invoices, cheques and
 * customers. Everything here is an explicit, inspectable assumption; none of it
 * is a statistical prediction, a credit score, or financial advice.
 */

export function paymentReliability(data: DecisionData, today: string, customerId: number) {
  const invoices = data.invoices.filter(invoice => invoice.customer_id === customerId)
  const paid = invoices.filter(invoice => invoice.status === 'paid' && invoice.paid_date)
  const open = openInvoices(invoices)
  const onTime = paid.filter(invoice => (invoice.paid_date as string) <= invoice.due_date).length
  const delays = paid.map(invoice => daysBetween(invoice.due_date, invoice.paid_date as string))
  const receivedChecks = data.checks.filter(check => check.direction === 'received' && check.customer_id === customerId)
  const settledChecks = receivedChecks.filter(check => check.status === 'cleared' || check.status === 'bounced')
  const bouncedChecks = settledChecks.filter(check => check.status === 'bounced').length
  // Conservative settlement term: observed average delay, floored at 0, and
  // never shorter than the invoice's own due date.
  const averageDelay = delays.length ? Math.round(delays.reduce((sum, delay) => sum + Math.max(0, delay), 0) / delays.length) : null
  const overdueAmount = open.filter(invoice => invoice.due_date < today).reduce((sum, invoice) => sum + invoice.amount, 0)
  return {
    customerId,
    sampleSize: paid.length,
    onTimeRate: paid.length ? onTime / paid.length : null,
    averageDelay,
    overdueAmount,
    settledChecks: settledChecks.length,
    bouncedChecks,
    hasHistory: paid.length > 0 || settledChecks.length > 0,
  }
}

export type CollectionPriority = { invoiceId: number; customerId: number; score: number; reasons: string[] }

/**
 * Ranks open invoices by a transparent score. Each reason is shown to the user,
 * so the ranking is never an unexplained "AI score".
 */
export function collectionPriorities(data: DecisionData, today: string): CollectionPriority[] {
  return openInvoices(data.invoices).map(invoice => {
    const daysLate = Math.max(0, daysBetween(invoice.due_date, today))
    const history = paymentReliability(data, today, invoice.customer_id)
    const customer = data.customers.find(c => c.id === invoice.customer_id)
    const reasons: string[] = []
    let score = 0
    if (invoice.promise_date && invoice.promise_date < today) {
      const promiseLate = Math.max(0, daysBetween(invoice.promise_date, today))
      score += 25 + Math.min(promiseLate, 60)
      reasons.push(`${faNumber(promiseLate)} روز از قول پرداخت گذشته`)
    }
    if (daysLate > 0) { score += 20 + Math.min(daysLate, 90) * 2; reasons.push(`${faNumber(daysLate)} روز تأخیر`) }
    // Amount only contributes once it is meaningful at the million-toman scale;
    // a 500 toman line should not be labelled "significant".
    const amountPoints = Math.min(20, Math.round(invoice.amount / 1_000_000))
    if (amountPoints >= 1) { score += amountPoints; reasons.push('مبلغ قابل توجه') }
    if (history.averageDelay !== null && history.averageDelay >= 14) { score += 15; reasons.push(`سابقه میانگین تأخیر ${faNumber(history.averageDelay)} روز`) }
    if (history.bouncedChecks > 0) { score += 15; reasons.push(`${faNumber(history.bouncedChecks)} چک برگشتی`) }
    if (customer?.phone?.trim()) { score += 5; reasons.push('راه تماس ثبت‌شده') } else { reasons.push('بدون شماره تماس') }
    return { invoiceId: invoice.id, customerId: invoice.customer_id, score, reasons }
  }).sort((a, b) => b.score - a.score || a.invoiceId - b.invoiceId)
}

/** Weekly totals are a rollup of the exact same daily assumptions and events. */
export function thirteenWeekView(data: DecisionData, today: string, horizonWeeks = 13, scenario: Scenario = emptyScenario) {
  const weeks = Number.isFinite(horizonWeeks) ? Math.max(0, Math.floor(horizonWeeks)) : 0
  const timeline = cashTimeline(data, today, weeks * 7, scenario)
  return Array.from({ length: Math.floor(timeline.length / 7) }, (_, index) => {
    const days = timeline.slice(index * 7, index * 7 + 7)
    const inflow = days.reduce((sum, day) => sum + day.inflow, 0)
    const outflow = days.reduce((sum, day) => sum + day.outflow, 0)
    return { weekStart: days[0].date, inflow, outflow, net: inflow - outflow, closing: days[days.length - 1].balance, days }
  })
}

export type Capacity = { available: number; ratio: number | null; band: 'unknown' | 'strained' | 'balanced' | 'ample'; used: number }

/**
 * how much of available cash is already promised. This is arithmetic over
 * recorded obligations, not a creditworthiness rating.
 */
export function obligationCapacity(data: DecisionData, today: string): Capacity {
  const used = data.checks.filter(c => c.direction === 'issued' && (c.status === 'pending' || c.status === 'bounced')).reduce((sum, c) => sum + c.amount, 0)
  if (currencyBlocked(data)) return { available: 0, ratio: null, band: 'unknown', used }
  const available = cashAccounts(data).reduce((sum, a) => sum + a.balance, 0)
  if (available <= 0) return { available, ratio: null, band: 'unknown', used }
  const ratio = used / available
  return { available, used, ratio, band: ratio <= 0.5 ? 'ample' : ratio <= 0.9 ? 'balanced' : 'strained' }
}

export type BucketRow = { key: string; label: string; amount: number; count: number }

export function receivablesAging(data: DecisionData, today: string): BucketRow[] {
  const buckets: BucketRow[] = [
    { key: 'current', label: 'هنوز معوق نشده', amount: 0, count: 0 },
    { key: 'week', label: '۱ تا ۷ روز', amount: 0, count: 0 },
    { key: 'month', label: '۸ تا ۳۰ روز', amount: 0, count: 0 },
    { key: 'quarter', label: '۳۱ تا ۹۰ روز', amount: 0, count: 0 },
    { key: 'older', label: 'بیش از ۹۰ روز', amount: 0, count: 0 },
  ]
  for (const invoice of openInvoices(data.invoices)) {
    const late = daysBetween(invoice.due_date, today)
    const bucket = late <= 0 ? buckets[0] : late <= 7 ? buckets[1] : late <= 30 ? buckets[2] : late <= 90 ? buckets[3] : buckets[4]
    bucket.amount += invoice.amount
    bucket.count += 1
  }
  return buckets
}

export function followUpMessage(data: DecisionData, invoiceId: number, today: string) {
  const invoice = data.invoices.find(i => i.id === invoiceId)
  if (!invoice) return ''
  const customer = data.customers.find(c => c.id === invoice.customer_id)
  const history = paymentReliability(data, today, invoice.customer_id)
  const late = Math.max(0, daysBetween(invoice.due_date, today))
  const tone = history.averageDelay !== null && history.averageDelay >= 14 ? 'با توجه به همکاری‌های پیشین،' : ''
  return `سلام ${customer?.name ?? 'مشتری گرامی'}، ${tone} لطفاً وضعیت فاکتور شماره ${faNumber(invoice.id)} با سررسید ${faDate(invoice.due_date)}${late > 0 ? ` (${faNumber(late)} روز گذشته)` : ''} را اعلام کنید. ممنون از همکاری شما.`
}
