import { shiftDate } from './decision-center'

export const labStart = '2026-11-21'
export const labDays = 30
export const replayDays = 7
export const million = 1_000_000
export const openingCash = 100 * million
export const defaultFloor = 20 * million
export const equipmentCost = 25 * million
export const stressDelays = [0, 3, 7, 14] as const

export const labInvoices = [
  { id: 'atlas', label: 'فاکتور فروشگاه اطلس', day: 4, amount: 65 * million },
  { id: 'roshan', label: 'فاکتور کافه روشن', day: 10, amount: 30 * million },
  { id: 'baran', label: 'فاکتور فروشگاه باران', day: 17, amount: 40 * million },
] as const

type InvoiceId = typeof labInvoices[number]['id']
export type LabPlan = {
  equipmentDay: 3 | 14 | null
  atlasDelay: typeof stressDelays[number]
  acceleratedInvoice: InvoiceId | null
}

export const referencePlan: LabPlan = { equipmentDay: 3, atlasDelay: 0, acceleratedInvoice: null }
export const labPresets = [
  { id: 'reference', label: 'خرید طبق برنامه', plan: referencePlan },
  { id: 'defer', label: 'تعویق خرید', plan: { ...referencePlan, equipmentDay: 14 } },
  { id: 'skip', label: 'بدون خرید', plan: { ...referencePlan, equipmentDay: null } },
] as const

type CashEvent = { id: string; label: string; day: number; amount: number }
const obligations: CashEvent[] = [
  { id: 'rent', label: 'اجاره کارگاه', day: 1, amount: -18 * million },
  { id: 'check', label: 'چک صادره خرید کاغذ', day: 2, amount: -40 * million },
  { id: 'payroll', label: 'حقوق کارکنان', day: 5, amount: -55 * million },
  { id: 'supplies', label: 'مواد اولیه', day: 12, amount: -24 * million },
  { id: 'delivery', label: 'هزینه ارسال سفارش‌ها', day: 21, amount: -19 * million },
]

export function planEvents(plan: LabPlan): CashEvent[] {
  const receipts = labInvoices.map(invoice => ({
    ...invoice,
    day: invoice.id === plan.acceleratedInvoice ? 3 : invoice.day + (invoice.id === 'atlas' ? plan.atlasDelay : 0),
  }))
  return plan.equipmentDay === null ? [...obligations, ...receipts] : [
    ...obligations, ...receipts, { id: 'equipment', label: 'خرید دستگاه برش', day: plan.equipmentDay, amount: -equipmentCost },
  ]
}

export function labDate(day: number) {
  return shiftDate(labStart, day)
}

function timeline(events: readonly CashEvent[], days: number) {
  let balance = openingCash
  return Array.from({ length: days }, (_, day) => {
    const entries = events.filter(event => event.day === day)
    balance += entries.reduce((sum, event) => sum + event.amount, 0)
    return { day, date: labDate(day), entries, balance }
  })
}

export function labTimeline(plan: LabPlan) {
  return timeline(planEvents(plan), labDays)
}

export function floorSummary(rows: ReturnType<typeof labTimeline>, floor: number) {
  const lowest = rows.reduce((min, row) => row.balance < min.balance ? row : min)
  const breaches = rows.filter(row => row.balance < floor)
  return { lowest, first: breaches[0], daysBelow: breaches.length, gap: Math.max(0, floor - lowest.balance) }
}

export function delaySweep(plan: LabPlan, floor: number) {
  // Isolate Atlas timing: no assumed early receipt for any invoice in the stress matrix.
  return stressDelays.map(atlasDelay => ({ atlasDelay, ...floorSummary(labTimeline({ ...plan, atlasDelay, acceleratedInvoice: null }), floor) }))
}

export function collectionImpact(plan: LabPlan, floor: number) {
  const without = floorSummary(labTimeline({ ...plan, acceleratedInvoice: null }), floor)
  return labInvoices.map(invoice => {
    const withReceipt = floorSummary(labTimeline({ ...plan, acceleratedInvoice: invoice.id }), floor)
    return { ...invoice, recovered: without.gap - withReceipt.gap, daysAvoided: without.daysBelow - withReceipt.daysBelow }
  }).sort((a, b) => b.recovered - a.recovered || b.daysAvoided - a.daysAvoided || a.day - b.day)
}

// A frozen plan and a separate fictional record of what cleared during the replay week.
export function replayWeek() {
  const planned = planEvents(referencePlan)
  const recorded: CashEvent[] = [
    { id: 'rent', label: 'اجاره کارگاه', day: 1, amount: -18 * million },
    { id: 'check', label: 'چک صادره خرید کاغذ', day: 2, amount: -40 * million },
    { id: 'equipment', label: 'خرید دستگاه برش', day: 3, amount: -25 * million },
    { id: 'payroll', label: 'حقوق کارکنان', day: 5, amount: -55 * million },
    { id: 'repair', label: 'تعمیر پیش‌بینی‌نشده دستگاه', day: 6, amount: -6 * million },
  ]
  const timelineActual = timeline(recorded, replayDays)
  const rows = timeline(planned, replayDays).map((row, index) => {
    const actual = timelineActual[index]
    return { ...row, recordedBalance: actual.balance, difference: actual.balance - row.balance }
  })
  const drivers = planned.filter(event => event.day < replayDays && !recorded.some(actual => actual.id === event.id))
    .map(event => ({ label: `${event.label} تا پایان هفته وصول نشد`, difference: -event.amount }))
    .concat(recorded.filter(event => !planned.some(expected => expected.id === event.id))
      .map(event => ({ label: event.label, difference: event.amount })))
  return { rows, drivers }
}
