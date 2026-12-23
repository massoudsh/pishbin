import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  collectionPriorities, followUpMessage, obligationCapacity, paymentReliability,
  receivablesAging, thirteenWeekView,
} from '../insights'
import { cashTimeline, DecisionDataSchema, emptyScenario, scopeDecisionData } from '../decision-center'

const today = '2026-11-25'

function data(overrides: Partial<Record<string, unknown[]>> = {}) {
  return DecisionDataSchema.parse({
    accounts: [{ id: 1, name: 'جاری', account_type: 'checking', balance: 10_000_000, currency: 'IRT', is_active: true }],
    checks: [],
    invoices: [],
    customers: [{ id: 1, name: 'شرکت الف', phone: '09120000000' }],
    ...overrides,
  })
}

test('payment reliability reports unknown instead of a zero-risk score', () => {
  const result = paymentReliability(data(), today, 1)
  assert.equal(result.onTimeRate, null)
  assert.equal(result.averageDelay, null)
  assert.equal(result.hasHistory, false)
})

test('payment reliability computes on-time rate and average delay from paid invoices', () => {
  const result = paymentReliability(data({
    invoices: [
      { id: 1, customer_id: 1, amount: 1000, due_date: '2026-11-20', paid_date: '2026-11-18', status: 'paid' },
      { id: 2, customer_id: 1, amount: 1000, due_date: '2026-11-10', paid_date: '2026-11-20', status: 'paid' },
    ],
  }), today, 1)
  assert.equal(result.onTimeRate, 0.5)
  assert.equal(result.averageDelay, 5) // (0 clamped + 10) / 2
  assert.equal(result.hasHistory, true)
})

test('bounced cheques count only for explicitly linked received cheques', () => {
  const result = paymentReliability(data({
    checks: [
      { id: 1, account_id: 1, customer_id: 1, amount: 500, due_date: '2026-11-01', direction: 'received', status: 'bounced', counterparty_name: 'شرکت الف' },
      { id: 2, account_id: 1, customer_id: 1, amount: 500, due_date: '2026-11-01', direction: 'received', status: 'pending', counterparty_name: 'شرکت الف' },
      { id: 3, account_id: 1, amount: 500, due_date: '2026-11-01', direction: 'received', status: 'bounced', counterparty_name: 'شرکت الف' },
    ],
  }), today, 1)
  assert.equal(result.settledChecks, 1)
  assert.equal(result.bouncedChecks, 1)
})

test('collection priorities are ordered and every rank carries a reason', () => {
  const priorities = collectionPriorities(data({
    invoices: [
      { id: 1, customer_id: 1, amount: 100, due_date: '2026-11-24', paid_date: null, status: 'overdue' },
      { id: 2, customer_id: 1, amount: 100, due_date: '2026-12-30', paid_date: null, status: 'issued' },
    ],
  }), today)
  assert.deepEqual(priorities.map(p => p.invoiceId), [1, 2])
  for (const priority of priorities) assert.ok(priority.reasons.length > 0)
})

test('thirteen week view returns exactly 13 weeks and never guesses inflow', () => {
  const weeks = thirteenWeekView(data(), today)
  assert.equal(weeks.length, 13)
  assert.deepEqual(weeks.map(w => w.inflow), Array(13).fill(0))
  assert.equal(weeks[0].closing, 10_000_000)
})

test('thirteen week view reserves overdue issued cheques in week one', () => {
  const weeks = thirteenWeekView(data({
    checks: [{ id: 1, account_id: 1, amount: 2_000_000, due_date: '2026-10-01', direction: 'issued', status: 'pending', counterparty_name: 'تأمین‌کننده' }],
  }), today)
  assert.equal(weeks[0].outflow, 2_000_000)
  assert.equal(weeks[0].closing, 8_000_000)
  assert.equal(weeks.slice(1).reduce((sum, w) => sum + w.outflow, 0), 0)
})

test('thirteen week view fails closed on foreign-currency cash', () => {
  assert.deepEqual(thirteenWeekView(data({
    accounts: [{ id: 1, name: 'دلاری', account_type: 'checking', balance: 100, currency: 'USD' }],
  }), today), [])
})

test('obligation capacity bands are arithmetic, with unknown when cash is zero', () => {
  assert.equal(obligationCapacity(data(), today).band, 'ample')
  const strained = obligationCapacity(data({
    checks: [{ id: 1, account_id: 1, amount: 9_500_000, due_date: '2026-12-01', direction: 'issued', status: 'pending', counterparty_name: 'x' }],
  }), today)
  assert.equal(strained.band, 'strained')
  assert.equal(obligationCapacity(data({ accounts: [{ id: 1, name: 'x', account_type: 'checking', balance: 0, currency: 'IRT' }] }), today).band, 'unknown')
})

test('receivables aging uses due dates and sums back to open invoices', () => {
  const rows = receivablesAging(data({
    invoices: [
      { id: 1, customer_id: 1, amount: 100, due_date: '2026-12-01', paid_date: null, status: 'issued' },
      { id: 2, customer_id: 1, amount: 200, due_date: '2026-11-22', paid_date: null, status: 'overdue' },
      { id: 3, customer_id: 1, amount: 400, due_date: '2026-09-01', paid_date: null, status: 'overdue' },
      { id: 4, customer_id: 1, amount: 999, due_date: '2026-10-01', paid_date: '2026-10-02', status: 'paid' },
    ],
  }), today)
  assert.deepEqual(rows.map(r => r.amount), [100, 200, 0, 400, 0])
  assert.equal(rows.reduce((sum, r) => sum + r.amount, 0), 700)
})

test('follow-up message uses real invoice data and stays empty for unknown ids', () => {
  const d = data({ invoices: [{ id: 7, customer_id: 1, amount: 5000, due_date: '2026-11-20', paid_date: null, status: 'overdue' }] })
  const message = followUpMessage(d, 7, today)
  assert.match(message, /شرکت الف/)
  assert.match(message, /۷/) // Persian invoice number
  assert.match(message, /۵ روز/)
  assert.ok(!message.includes('2026-11-20')) // no raw ISO date for the customer
  assert.equal(followUpMessage(d, 999, today), '')
})

test('overdue promise to pay raises priority and states the reason', () => {
  const priorities = collectionPriorities(data({
    invoices: [
      { id: 1, customer_id: 1, amount: 5_000_000, due_date: '2026-11-20', paid_date: null, status: 'overdue', promise_date: '2026-11-21' },
      { id: 2, customer_id: 1, amount: 5_000_000, due_date: '2026-11-20', paid_date: null, status: 'overdue', promise_date: '2026-12-01' },
    ],
  }), today)
  assert.equal(priorities[0].invoiceId, 1)
  assert.ok(priorities[0].reasons.some(reason => reason.includes('قول پرداخت')))
  assert.ok(priorities[1].score < priorities[0].score)
})

test('tiny invoice amounts are not labelled significant', () => {
  const [priority] = collectionPriorities(data({
    invoices: [{ id: 1, customer_id: 1, amount: 500, due_date: '2026-12-30', paid_date: null, status: 'issued' }],
  }), today)
  assert.ok(!priority.reasons.includes('مبلغ قابل توجه'))
})

test('thirteen week view tolerates degenerate horizons and clamps scenario inputs', () => {
  assert.deepEqual(thirteenWeekView(data(), today, 0), [])
  assert.equal(thirteenWeekView(data(), today, 1.9).length, 1)
  const plan = cashTimeline(data(), today, 3, { purchase: -500, purchaseDay: -2, dailyExpense: -100, receiptPercent: 400, receiptDelay: -3, receiptSource: 'invoices' })
  assert.deepEqual(plan.map(day => day.balance), [10_000_000, 10_000_000, 10_000_000])
})

test('obligation capacity reports blocked currency as unknown without hiding cheques', () => {
  const capacity = obligationCapacity(data({
    accounts: [{ id: 1, name: 'دلاری', account_type: 'checking', balance: 100, currency: 'USD' }],
    checks: [{ id: 1, account_id: 1, amount: 500, due_date: today, direction: 'issued', status: 'pending', counterparty_name: 'x' }],
  }), today)
  assert.equal(capacity.band, 'unknown')
  assert.equal(capacity.ratio, null)
  assert.equal(capacity.used, 500)
})


test('weekly rollup never adds a cheque and invoice for the same assumed receipt', () => {
  const d = data({
    checks: [
      { id: 1, account_id: 1, amount: 60_000_000, due_date: today, direction: 'received', status: 'pending', counterparty_name: 'x' },
      { id: 2, account_id: 1, amount: 100, due_date: '2026-12-29', direction: 'issued', status: 'bounced', counterparty_name: 'x' },
    ],
    invoices: [{ id: 3, customer_id: 1, amount: 60_000_000, due_date: today, paid_date: null, status: 'issued', promise_date: today }],
  })
  assert.equal(thirteenWeekView(d, today)[0].inflow, 0)
  for (const receiptSource of ['invoices', 'checks'] as const) {
    const scenario = { ...emptyScenario, receiptSource, receiptPercent: 100 }
    const weekly = thirteenWeekView(d, today, 13, scenario)
    assert.equal(weekly[0].inflow, 60_000_000)
    assert.equal(weekly[0].outflow, 100)
    assert.deepEqual(weekly.flatMap(w => w.days), cashTimeline(d, today, 91, scenario))
  }
})

test('business scope uses account membership and explicit invoice assignment', () => {
  const d = data({
    accounts: [{ id: 1, business_id: 2, name: 'جاری', account_type: 'checking', balance: 100, currency: 'IRT' }],
    invoices: [
      { id: 1, business_id: 2, customer_id: 1, amount: 100, due_date: today, paid_date: null, status: 'issued' },
      { id: 2, customer_id: 1, amount: 100, due_date: today, paid_date: null, status: 'issued' },
    ],
  })
  assert.deepEqual(scopeDecisionData(d, 2).invoices.map(i => i.id), [1])
  assert.equal(scopeDecisionData(d, null).invoices.length, 2)
  assert.deepEqual(thirteenWeekView(scopeDecisionData(d, 3), today), [])
})

test('collection reasons use Persian digits for delay and bounced cheques', () => {
  const [priority] = collectionPriorities(data({
    invoices: [{ id: 1, customer_id: 1, amount: 5_000_000, due_date: '2026-11-20', paid_date: null, status: 'overdue' }],
    checks: [{ id: 9, account_id: 1, customer_id: 1, amount: 500_000, due_date: '2026-11-01', direction: 'received', status: 'bounced', counterparty_name: 'شرکت الف' }],
  }), today)
  assert.ok(priority.reasons.includes('۵ روز تأخیر'))
  assert.ok(priority.reasons.includes('۱ چک برگشتی'))
})
