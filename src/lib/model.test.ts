import { describe, expect, it } from 'vitest'
import { estimateInHundred, MOST } from '../components/Estimate'
import { auc, fit, random, scoreAll, type Person } from '../../scripts/fit'
import { FACTOR_IDS, FACTORS, isComplete, type FactorId, type Lifestyle } from './lifestyle'
import { EXAMPLE, estimate, METRICS, MODEL, reasons } from './model'

const worst: Lifestyle = { age: 0, sex: 0, sleep: 0, bedtime: 4, exercise: 0, smoking: 3, work: 1, relationship: 1, food: 3, health: 4 }
const best: Lifestyle = { age: 5, sex: 1, sleep: 3, bedtime: 1, exercise: 3, smoking: 0, work: 0, relationship: 0, food: 0, health: 0 }

describe('the shipped model', () => {
  it('has an effect for every option on screen', () => {
    for (const id of FACTOR_IDS) expect(MODEL.effects[id]).toHaveLength(FACTORS[id].options.length)
    expect(isComplete(EXAMPLE)).toBe(true)
  })
  it('puts hard days above easy ones, and never reaches certainty', () => {
    expect(estimate(worst)).toBeGreaterThan(estimate(EXAMPLE) * 2)
    expect(estimate(best)).toBeLessThan(estimate(EXAMPLE))
    expect(estimateInHundred(worst)).toBe(MOST)
    expect(estimateInHundred(best)).toBeGreaterThan(0)
  })
  it('explains itself exactly: the reasons add up to the estimate', () => {
    const p = estimate(worst)
    const total = reasons(worst).reduce((s, r) => s + r.effect, MODEL.base)
    expect(Math.log(p / (1 - p))).toBeCloseTo(total, 8)
  })
  it('treats an undisclosed sex as close to average', () => {
    const [f, m, unsaid] = [0, 1, 2].map((sex) => estimate({ ...EXAMPLE, sex })) as [number, number, number]
    expect(unsaid).toBeLessThan(f)
    expect(unsaid).toBeGreaterThan(m)
  })
  it('beat guessing on people it never saw, and its numbers came true', () => {
    expect(METRICS.aucRange[0]).toBeGreaterThan(0.75)
    for (const c of METRICS.calibration) expect(Math.abs(c.predicted - c.actual)).toBeLessThan(0.03)
  })
})

describe('training', () => {
  it('measures ranking correctly', () => {
    expect(auc([0.1, 0.2, 0.8, 0.9], [false, false, true, true])).toBe(1)
    expect(auc([0.9, 0.8, 0.2, 0.1], [false, false, true, true])).toBe(0)
    expect(auc([0.5, 0.5, 0.5, 0.5], [false, true, false, true])).toBe(0.5)
  })
  it('finds a real pattern and ignores noise', () => {
    const next = random(1)
    const pick = (id: FactorId) => Math.floor(next() * FACTORS[id].options.length)
    const people: Person[] = Array.from({ length: 6000 }, () => {
      const life = Object.fromEntries(FACTOR_IDS.map((id) => [id, pick(id)])) as Lifestyle
      return { wave: 'a', weight: 1, life, case: next() < 1 / (1 + Math.exp(2 - 0.7 * life.health)) }
    })
    const m = fit(people, 10, 'a')
    const rise = m.effects.health.slice(1).map((v, i) => v - m.effects.health[i]!)
    for (const r of rise) expect(r).toBeCloseTo(0.7, 0)
    for (const id of FACTOR_IDS) if (id !== 'health') expect(Math.max(...m.effects[id].map(Math.abs))).toBeLessThan(0.25)
    expect(auc(scoreAll(people, m), people.map((p) => p.case))).toBeGreaterThan(0.7)
  })
})
