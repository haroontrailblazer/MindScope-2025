/** Trains the risk model from the dataset and writes src/lib/model.json. Run: npm run train */
import { readFileSync, writeFileSync } from 'node:fs'
import { LEVELS, predict, probabilities, toFeatures, type Level, type Lifestyle, type Weights } from '../src/lib/model'
import { averageRule } from '../src/lib/scoring'

const [head, ...lines] = readFileSync('Data/Global_Mental_Health_Dataset_2025.csv', 'utf8').trim().split(/\r?\n/)
const names = head!.split(',')
const rows = lines.map((line) => {
  const cells = line.split(',')
  const get = (name: string) => cells[names.indexOf(name)]!
  // "None" is a real activity level here, not a missing value.
  const life = { activity: get('Physical_Activity'), stress: get('Stress_Level') } as Lifestyle
  life.sleep = Number(get('Sleep_Hours'))
  const phq9 = Number(get('Depression_Score'))
  const gad7 = Number(get('Anxiety_Score'))
  const x = toFeatures(phq9, gad7, life)
  if (x.some((v) => !Number.isFinite(v) || v < 0)) throw new Error(`Bad row: ${line}`)
  return { phq9, gad7, life, x, y: averageRule(phq9, gad7) }
})

// Seeded shuffle, then an 80/20 split inside each class.
let seed = 42
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}
for (let i = rows.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1))
  ;[rows[i], rows[j]] = [rows[j]!, rows[i]!]
}
const train: typeof rows = []
const test: typeof rows = []
for (const level of LEVELS) {
  const group = rows.filter((r) => r.y === level)
  const cut = Math.round(group.length * 0.8)
  train.push(...group.slice(0, cut))
  test.push(...group.slice(cut))
}

const size = train[0]!.x.length
const column = (i: number) => train.map((r) => r.x[i]!)
const mean = Array.from({ length: size }, (_, i) => column(i).reduce((a, b) => a + b, 0) / train.length)
const std = mean.map((m, i) => Math.sqrt(column(i).reduce((s, v) => s + (v - m) ** 2, 0) / train.length))
const model: Weights = { mean, std, weights: LEVELS.map(() => Array<number>(size + 1).fill(0)) }

// Multinomial logistic regression: full-batch gradient descent with momentum and light L2.
const velocity = model.weights.map((w) => w.map(() => 0))
for (let epoch = 0; epoch < 3000; epoch++) {
  const grad = model.weights.map((w) => w.map((v, i) => (i < size ? v * 1e-4 : 0)))
  for (const r of train) {
    const p = probabilities(r.x, model)
    LEVELS.forEach((level, k) => {
      const error = (p[k]! - (r.y === level ? 1 : 0)) / train.length
      for (let i = 0; i < size; i++) grad[k]![i]! += error * ((r.x[i]! - mean[i]!) / std[i]!)
      grad[k]![size]! += error
    })
  }
  model.weights.forEach((w, k) =>
    w.forEach((_, i) => {
      velocity[k]![i] = 0.9 * velocity[k]![i]! - 0.5 * grad[k]![i]!
      w[i]! += velocity[k]![i]!
    }),
  )
}

const hits = (set: typeof rows, level?: Level) => {
  const of = level ? set.filter((r) => r.y === level) : set
  return of.filter((r) => predict(r.phq9, r.gad7, r.life, model) === r.y).length / of.length
}
const round = (n: number) => Number(n.toFixed(4))
const metrics = {
  trainRows: train.length,
  testRows: test.length,
  trainAccuracy: round(hits(train)),
  testAccuracy: round(hits(test)),
  testRecall: Object.fromEntries(LEVELS.map((l) => [l, round(hits(test, l))])),
  majorityBaseline: round(Math.max(...LEVELS.map((l) => test.filter((r) => r.y === l).length)) / test.length),
}
const tidy = (xs: number[]) => xs.map((n) => Number(n.toFixed(6)))
writeFileSync(
  'src/lib/model.json',
  JSON.stringify({ mean: tidy(mean), std: tidy(std), weights: model.weights.map(tidy), metrics }, null, 2) + '\n',
)
console.log(metrics)
