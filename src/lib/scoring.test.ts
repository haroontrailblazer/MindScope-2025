import { describe, expect, it } from 'vitest'
import { headline, nextSteps } from './guidance'
import { LEVELS, type Lifestyle } from './model'
import { QUESTIONS, SELF_HARM_INDEX, type Answer } from './questions'
import { assess, averageRule, bandFor, GAD_BANDS, PHQ_BANDS } from './scoring'
import { LINES, regionFor } from './support'

const life: Lifestyle = { sleep: 7, activity: 'Moderate', stress: 'Low' }
const blank = () => Array<Answer>(QUESTIONS.length).fill(0)

/** Spreads a total over a scale without touching the self-harm item. */
function answersFor(phq: number, gad: number): Answer[] {
  const a = blank()
  const fill = (from: number, to: number, total: number) => {
    for (let i = from; i < to && total > 0; i++) {
      a[i] = Math.min(3, total) as Answer
      total -= a[i]!
    }
  }
  fill(0, SELF_HARM_INDEX, phq)
  fill(SELF_HARM_INDEX + 1, QUESTIONS.length, gad)
  return a
}

describe('self-harm answer', () => {
  it.each([1, 2, 3] as const)('value %i is never low, whatever else is said', (value) => {
    const a = blank()
    a[SELF_HARM_INDEX] = value
    const r = assess(a, life)
    expect(r.selfHarm).toBe(true)
    expect(r.level).toBe('High')
    expect(headline(r).title).toMatch(/talk to someone today/i)
    expect(nextSteps(r, life).map((s) => s.title).join()).not.toMatch(/keep what is working/i)
  })
})

describe('risk level', () => {
  it('is never below the averaged rule or a severe single scale', () => {
    for (let phq = 0; phq <= 24; phq++)
      for (let gad = 0; gad <= 21; gad++) {
        const r = assess(answersFor(phq, gad), life)
        expect([r.phq9, r.gad7]).toEqual([phq, gad])
        expect(LEVELS.indexOf(r.level)).toBeGreaterThanOrEqual(LEVELS.indexOf(averageRule(phq, gad)))
        if (phq >= 15 || gad >= 15) expect(r.level).toBe('High')
      }
  })
  it('matches the documented scenarios', () => {
    expect(assess(answersFor(2, 3), life).level).toBe('Low')
    expect(assess(answersFor(12, 10), life).level).toBe('Moderate')
    expect(assess(answersFor(24, 18), life).level).toBe('High')
  })
  it('rejects an unfinished check-in', () => {
    expect(() => assess([0, 1], life)).toThrow()
  })
})

it('bands cover each scale without gaps', () => {
  for (const [bands, max] of [[PHQ_BANDS, 27], [GAD_BANDS, 21]] as const) {
    expect(bands[bands.length - 1]!.to).toBe(max)
    bands.slice(1).forEach((b, i) => expect(b.from).toBe(bands[i]!.to + 1))
  }
  expect(bandFor(PHQ_BANDS, 15).label).toBe('Moderately severe')
})

it('every region offers a helpline and an emergency number', () => {
  for (const lines of Object.values(LINES)) {
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.some((l) => l.name === 'Emergency')).toBe(true)
  }
  expect(regionFor('Asia/Kolkata')).toBe('IN')
  expect(regionFor('America/Toronto')).toBe('OTHER')
})
