import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectionImpact, defaultFloor, delaySweep, floorSummary, labDays, labPresets, labStart, labTimeline, million, openingCash, planEvents, referencePlan, replayWeek } from '../cash-lab'

test('30-day sandbox reconciles every balance with one entry per document', () => {
  const rows = labTimeline(referencePlan)
  assert.equal(rows.length, labDays)
  assert.equal(rows[0].date, labStart)
  assert.equal(rows[29].date, '2026-12-20')
  const entries = rows.flatMap(row => row.entries)
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length)
  assert.equal(rows[29].balance, openingCash + entries.reduce((sum, entry) => sum + entry.amount, 0))
  assert.equal(rows[29].balance, 54 * million)
})

test('purchase paths change timing, while only skipping changes the closing balance', () => {
  const paths = labPresets.map(({ plan }) => labTimeline(plan))
  assert.deepEqual(paths.map(rows => floorSummary(rows, defaultFloor).daysBelow), [1, 0, 0])
  assert.deepEqual(paths.map(rows => rows[29].balance / million), [54, 54, 79])
})

test('cash floor distinguishes equality, crossing and depth of breach', () => {
  const rows = labTimeline(referencePlan)
  const result = floorSummary(rows, defaultFloor)
  assert.equal(result.first?.day, 3)
  assert.equal(result.gap, 3 * million)
  assert.equal(floorSummary(rows, 17 * million).first, undefined)
})

test('stress matrix isolates Atlas without applying early collections', () => {
  const rows = delaySweep({ ...referencePlan, acceleratedInvoice: 'atlas' }, defaultFloor)
  assert.deepEqual(rows.map(row => row.atlasDelay), [0, 3, 7, 14])
  assert.equal(rows[2].lowest.balance, -38 * million)
  assert.equal(rows[2].gap, 58 * million)
})

test('early collection replaces the delayed date rather than duplicating the receipt', () => {
  const plan = { ...referencePlan, atlasDelay: 7 as const }
  const events = planEvents({ ...plan, acceleratedInvoice: 'atlas' })
  assert.deepEqual(events.filter(event => event.id === 'atlas').map(({ day, amount }) => [day, amount]), [[3, 65 * million]])
  assert.equal(labTimeline(plan)[29].balance, labTimeline({ ...plan, acceleratedInvoice: 'atlas' })[29].balance)
  assert.deepEqual(collectionImpact(plan, defaultFloor).map(item => [item.id, item.recovered / million]), [['atlas', 58], ['baran', 40], ['roshan', 30]])
})

test('replay ends at day seven and reconciles the missed receipt and unplanned repair', () => {
  const { rows, drivers } = replayWeek()
  assert.equal(rows.length, 7)
  assert.equal(rows[6].balance, 27 * million)
  assert.equal(rows[6].recordedBalance, -44 * million)
  assert.deepEqual(drivers.map(driver => driver.difference / million), [-65, -6])
  assert.equal(rows[6].difference, drivers.reduce((sum, driver) => sum + driver.difference, 0))
})
