import { LEVELS, predict, type Level, type Lifestyle } from './model'
import { PHQ_COUNT, QUESTIONS, SELF_HARM_INDEX, type Answer } from './questions'

export interface Band {
  label: string
  from: number
  to: number
}

export const PHQ_BANDS: readonly Band[] = [
  { label: 'Minimal', from: 0, to: 4 },
  { label: 'Mild', from: 5, to: 9 },
  { label: 'Moderate', from: 10, to: 14 },
  { label: 'Moderately severe', from: 15, to: 19 },
  { label: 'Severe', from: 20, to: 27 },
]

export const GAD_BANDS: readonly Band[] = [
  { label: 'Minimal', from: 0, to: 4 },
  { label: 'Mild', from: 5, to: 9 },
  { label: 'Moderate', from: 10, to: 14 },
  { label: 'Severe', from: 15, to: 21 },
]

export const bandFor = (bands: readonly Band[], score: number): Band =>
  bands.find((b) => score <= b.to) ?? bands[bands.length - 1]!

/** The dataset's risk label: the mean of both totals. */
export function averageRule(phq9: number, gad7: number): Level {
  const mean = (phq9 + gad7) / 2
  return mean < 5 ? 'Low' : mean < 12 ? 'Moderate' : 'High'
}

/** Averaging can hide one severe scale behind a calm one, so each scale also sets a minimum. */
export function scaleFloor(phq9: number, gad7: number): Level {
  const worst = Math.max(phq9, gad7)
  return worst >= 15 ? 'High' : worst >= 10 ? 'Moderate' : 'Low'
}

const highest = (...levels: Level[]): Level =>
  LEVELS[Math.max(...levels.map((l) => LEVELS.indexOf(l)))]!

export interface Result {
  phq9: number
  gad7: number
  phqBand: Band
  gadBand: Band
  level: Level
  /** Any non-zero answer to item 9. Must always put crisis support first. */
  selfHarm: boolean
}

export function assess(answers: readonly Answer[], life: Lifestyle): Result {
  if (answers.length !== QUESTIONS.length) throw new Error('Every question needs an answer')
  const sum = (xs: readonly Answer[]) => xs.reduce<number>((a, b) => a + b, 0)
  const phq9 = sum(answers.slice(0, PHQ_COUNT))
  const gad7 = sum(answers.slice(PHQ_COUNT))
  const selfHarm = answers[SELF_HARM_INDEX]! > 0
  return {
    phq9,
    gad7,
    phqBand: bandFor(PHQ_BANDS, phq9),
    gadBand: bandFor(GAD_BANDS, gad7),
    selfHarm,
    // The most cautious signal wins: the model can raise the level, never lower it.
    level: selfHarm
      ? 'High'
      : highest(averageRule(phq9, gad7), scaleFloor(phq9, gad7), predict(phq9, gad7, life)),
  }
}
