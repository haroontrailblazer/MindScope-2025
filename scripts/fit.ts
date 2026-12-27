import { FACTOR_IDS, FACTORS, type FactorId, type Lifestyle } from '../src/lib/lifestyle'
import { estimate, type Model } from '../src/lib/model'

export interface Person {
  wave: string
  weight: number
  /** PHQ-9 of 10 or more, the usual cut-off for symptoms worth assessing. */
  case: boolean
  life: Lifestyle
}

const UNORDERED = new Set<FactorId>(['sex', 'work', 'relationship'])
const sizeOf = (id: FactorId) => FACTORS[id].options.length

function solve(a: number[][], b: number[]): number[] {
  const n = b.length
  const m = a.map((row, i) => [...row, b[i]!])
  for (let c = 0; c < n; c++) {
    let best = c
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[best]![c]!)) best = r
    ;[m[c], m[best]] = [m[best]!, m[c]!]
    for (let r = c + 1; r < n; r++) {
      const k = m[r]![c]! / m[c]![c]!
      if (k) for (let j = c; j <= n; j++) m[r]![j]! -= k * m[c]![j]!
    }
  }
  const x = Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r]![n]!
    for (let j = r + 1; j < n; j++) s -= m[r]![j]! * x[j]!
    x[r] = s / m[r]![r]!
  }
  return x
}

/**
 * Penalised logistic regression, fitted by Newton's method. Neighbouring steps of ordered factors are
 * pulled towards each other, unordered ones towards zero, so small groups can't produce wild effects.
 * `target` is the survey wave whose overall rate the model should match.
 */
export function fit(people: Person[], lambda: number, target: string, ids: readonly FactorId[] = FACTOR_IDS): Model {
  const start = new Map<FactorId, number>()
  let size = 2 // intercept, then an offset for people outside the target wave
  for (const id of ids) {
    start.set(id, size)
    size += sizeOf(id)
  }
  const rows = people.map((p) => {
    const cells = [0]
    if (p.wave !== target) cells.push(1)
    for (const id of ids) cells.push(start.get(id)! + p.life[id])
    return cells
  })
  const waveTotal = new Map<string, { n: number; w: number }>()
  for (const p of people) {
    const t = waveTotal.get(p.wave) ?? { n: 0, w: 0 }
    waveTotal.set(p.wave, { n: t.n + 1, w: t.w + p.weight })
  }
  // Survey weights, scaled so each wave counts as its number of people.
  const weights = people.map((p) => (p.weight * waveTotal.get(p.wave)!.n) / waveTotal.get(p.wave)!.w)

  const penalty = Array.from({ length: size }, () => Array<number>(size).fill(0))
  for (let i = 1; i < size; i++) penalty[i]![i]! += 0.01
  for (const id of ids) {
    const from = start.get(id)!
    const n = sizeOf(id)
    for (let i = from; i < from + n; i++) {
      if (UNORDERED.has(id)) penalty[i]![i]! += lambda
      else if (i > from) {
        penalty[i]![i]! += lambda
        penalty[i - 1]![i - 1]! += lambda
        penalty[i]![i - 1]! -= lambda
        penalty[i - 1]![i]! -= lambda
      }
    }
  }

  let beta = Array<number>(size).fill(0)
  for (let step = 0; step < 30; step++) {
    const h = penalty.map((r) => [...r])
    const g = penalty.map((r) => -r.reduce((s, v, j) => s + v * beta[j]!, 0))
    rows.forEach((cells, i) => {
      const p = 1 / (1 + Math.exp(-cells.reduce((s, j) => s + beta[j]!, 0)))
      const w = weights[i]!
      for (const j of cells) {
        g[j]! += w * ((people[i]!.case ? 1 : 0) - p)
        for (const k of cells) h[j]![k]! += w * p * (1 - p)
      }
    })
    const move = solve(h, g)
    beta = beta.map((b, j) => b + move[j]!)
    if (Math.max(...move.map(Math.abs)) < 1e-9) break
  }

  // Centre every factor on the average adult of the target wave, so effects read as "compared with average".
  const reference = people.filter((p) => p.wave === target)
  const total = reference.reduce((s, p) => s + p.weight, 0)
  let base = beta[0]!
  const effects = Object.fromEntries(FACTOR_IDS.map((id) => {
    const from = start.get(id)
    if (from === undefined) return [id, []]
    const middle = reference.reduce((s, p) => s + p.weight * beta[from + p.life[id]]!, 0) / total
    base += middle
    return [id, beta.slice(from, from + sizeOf(id)).map((v) => v - middle)]
  })) as Model['effects']
  return { base, effects }
}

/** Chance that a random case scores above a random non-case: 0.5 is a coin flip, 1 is perfect. */
export function auc(scores: number[], cases: boolean[]): number {
  const order = scores.map((s, i) => ({ s, c: cases[i]! })).sort((a, b) => a.s - b.s)
  let rankSum = 0
  for (let i = 0; i < order.length; ) {
    let j = i
    while (j < order.length && order[j]!.s === order[i]!.s) j++
    for (let k = i; k < j; k++) if (order[k]!.c) rankSum += (i + j + 1) / 2
    i = j
  }
  const yes = cases.filter(Boolean).length
  return (rankSum - (yes * (yes + 1)) / 2) / (yes * (cases.length - yes))
}

export const scoreAll = (people: Person[], m: Model) => people.map((p) => estimate(p.life, m))
export const casesOf = (people: Person[]) => people.map((p) => p.case)

export function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** Predicts everyone with a model that was fitted without them. */
export function crossValidate(people: Person[], folds: number, train: (rest: Person[]) => Model): number[] {
  const next = random(7)
  const fold = people.map(() => Math.floor(next() * folds))
  const out = Array<number>(people.length).fill(0)
  for (let f = 0; f < folds; f++) {
    const m = train(people.filter((_, i) => fold[i] !== f))
    people.forEach((p, i) => fold[i] === f && (out[i] = estimate(p.life, m)))
  }
  return out
}
