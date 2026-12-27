import { FACTOR_IDS, type FactorId, type Lifestyle } from './lifestyle'
import trained from './model.json'

export interface Model {
  /** Log-odds before any answer is known. */
  base: number
  /** Log-odds each option adds, compared with the average adult. */
  effects: Record<FactorId, number[]>
}

export const MODEL: Model = trained
export const METRICS = trained.metrics
/** A made-up person to start from. */
export const EXAMPLE: Lifestyle = { age: 1, sex: 0, sleep: 1, bedtime: 3, exercise: 1, smoking: 0, work: 0, relationship: 2, food: 1, health: 2 }

/** "Prefer not to say" has no trained effect, so it counts as average. */
const effectOf = (m: Model, id: FactorId, life: Lifestyle) => m.effects[id][life[id]] ?? 0

/** The share of US adults with these answers who score 10 or more on the PHQ-9. */
export const estimate = (life: Lifestyle, m: Model = MODEL): number =>
  1 / (1 + Math.exp(-FACTOR_IDS.reduce((s, id) => s + effectOf(m, id, life), m.base)))

export interface Reason {
  id: FactorId
  /** Above zero raises the estimate, below zero lowers it. */
  effect: number
}

/** What moved the estimate, strongest first. The model is a plain sum, so these are exact. */
export const reasons = (life: Lifestyle, m: Model = MODEL): Reason[] =>
  FACTOR_IDS.map((id) => ({ id, effect: effectOf(m, id, life) })).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
