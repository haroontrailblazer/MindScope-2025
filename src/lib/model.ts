import trained from './model.json'

export const LEVELS = ['Low', 'Moderate', 'High'] as const
export type Level = (typeof LEVELS)[number]

export const ACTIVITY = ['None', 'Low', 'Moderate', 'High'] as const
export const STRESS = ['Low', 'Medium', 'High', 'Severe'] as const

export interface Lifestyle {
  sleep: number
  activity: (typeof ACTIVITY)[number]
  stress: (typeof STRESS)[number]
}

export interface Weights {
  mean: number[]
  std: number[]
  /** One row per level: a weight per feature, then the bias. */
  weights: number[][]
}

export function toFeatures(phq9: number, gad7: number, life: Lifestyle): number[] {
  return [phq9, gad7, life.sleep, ACTIVITY.indexOf(life.activity), STRESS.indexOf(life.stress)]
}

export function probabilities(features: number[], m: Weights): number[] {
  const x = features.map((v, i) => (v - m.mean[i]!) / m.std[i]!)
  const logits = m.weights.map((w) => x.reduce((s, v, i) => s + v * w[i]!, w[x.length]!))
  const top = Math.max(...logits)
  const exp = logits.map((l) => Math.exp(l - top))
  const total = exp.reduce((a, b) => a + b, 0)
  return exp.map((e) => e / total)
}

export function predict(phq9: number, gad7: number, life: Lifestyle, m: Weights = trained): Level {
  const p = probabilities(toFeatures(phq9, gad7, life), m)
  return LEVELS[p.indexOf(Math.max(...p))]!
}
