/**
 * Trains the lifestyle model on Data/nhanes.csv and writes src/lib/model.json. Run: npm run train
 *
 * 1. Choose the penalty by cross-validation inside the 2017-2020 wave.
 * 2. Test that recipe on the 2021-2023 wave: different people, surveyed later.
 * 3. Refit on both waves for the app, matched to the 2021-2023 rate, and check its calibration.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { FACTOR_IDS, FACTORS, type Lifestyle } from '../src/lib/lifestyle'
import { auc, casesOf, crossValidate, fit, random, scoreAll, type Person } from './fit'

const [EARLY, LATE] = ['2017-2020', '2021-2023'] as const
const [head, ...lines] = readFileSync('Data/nhanes.csv', 'utf8').trim().split('\n')
const names = head!.split(',')
const people: Person[] = lines.map((line) => {
  const cells = line.split(',')
  const get = (name: string) => cells[names.indexOf(name)]!
  return {
    wave: get('wave'),
    weight: Number(get('weight')),
    case: Number(get('phq9')) >= 10,
    life: Object.fromEntries(FACTOR_IDS.map((id) => [id, Number(get(id))])) as Lifestyle,
  }
})
const early = people.filter((p) => p.wave === EARLY)
const late = people.filter((p) => p.wave === LATE)
const round = (n: number, d = 3) => Number(n.toFixed(d))

const tried = [1, 3, 10, 30, 100].map((lambda) => ({
  lambda,
  auc: auc(crossValidate(early, 5, (rest) => fit(rest, lambda, EARLY)), casesOf(early)),
}))
const { lambda } = tried.reduce((a, b) => (b.auc > a.auc ? b : a))
console.log('Penalty, by cross-validation on 2017-2020:', tried.map((t) => `${t.lambda}: ${round(t.auc, 4)}`).join('  '), '->', lambda)

const recipe = fit(early, lambda, EARLY)
const scores = scoreAll(late, recipe)
const cases = casesOf(late)
const next = random(42)
const resampled = Array.from({ length: 1000 }, () => {
  const pick = late.map(() => Math.floor(next() * late.length))
  return auc(pick.map((i) => scores[i]!), pick.map((i) => cases[i]!))
}).sort((a, b) => a - b)
const cut = [...scores].sort((a, b) => b - a)[Math.floor(late.length * 0.2)]!
const caught = late.filter((p, i) => p.case && scores[i]! > cut).length / cases.filter(Boolean).length
console.log(`Later wave, never seen: AUC ${round(auc(scores, cases))} (95% ${round(resampled[25]!)} to ${round(resampled[974]!)}), top fifth holds ${round(caught * 100, 0)}% of cases`)

console.log('Without each factor:')
for (const id of FACTOR_IDS) {
  const m = fit(early, lambda, EARLY, FACTOR_IDS.filter((x) => x !== id))
  console.log(`  ${FACTORS[id].label.padEnd(16)} ${round(auc(scoreAll(late, m), cases) - auc(scores, cases), 4)}`)
}

const held = crossValidate(people, 5, (rest) => fit(rest, lambda, LATE)).filter((_, i) => people[i]!.wave === LATE)
const ranked = late.map((p, i) => ({ p, s: held[i]! })).sort((a, b) => a.s - b.s)
const share = (group: typeof ranked, value: (g: (typeof ranked)[number]) => number) =>
  group.reduce((s, g) => s + g.p.weight * value(g), 0) / group.reduce((s, g) => s + g.p.weight, 0)
const calibration = Array.from({ length: 5 }, (_, i) => {
  const group = ranked.slice(Math.floor((i * late.length) / 5), Math.floor(((i + 1) * late.length) / 5))
  return { predicted: round(share(group, (g) => g.s)), actual: round(share(group, (g) => (g.p.case ? 1 : 0))) }
})
console.log('Calibration by fifth, 2021-2023:', calibration.map((c) => `${c.predicted}/${c.actual}`).join('  '))

const above = ranked.filter((g) => g.s > 0.5)
console.log(`Estimates over 50%: ${round(share(above, (g) => g.s))}/${round(share(above, (g) => (g.p.case ? 1 : 0)))}  n=${above.length}`)

console.log('By group, 2021-2023 (AUC, predicted/actual):')
for (const id of ['sex', 'age'] as const)
  FACTORS[id].options.forEach((name, i) => {
    const group = ranked.filter((g) => g.p.life[id] === i)
    if (group.length) console.log(`  ${name.padEnd(12)} ${round(auc(group.map((g) => g.s), group.map((g) => g.p.case)), 2)}  ${round(share(group, (g) => g.s))}/${round(share(group, (g) => (g.p.case ? 1 : 0)))}  n=${group.length}`)
  })

const model = fit(people, lambda, LATE)
const typical = share(ranked, (g) => (g.p.case ? 1 : 0))
const metrics = {
  trainedOn: early.length,
  testedOn: late.length,
  auc: round(auc(scores, cases), 4),
  aucRange: [round(resampled[25]!), round(resampled[974]!)],
  topFifthHolds: round(caught, 2),
  typical: round(typical),
  calibration,
}
writeFileSync('src/lib/model.json', JSON.stringify({
  base: round(model.base, 4),
  effects: Object.fromEntries(FACTOR_IDS.map((id) => [id, model.effects[id].map((v) => round(v, 4))])),
  metrics,
}, null, 2) + '\n')
for (const id of FACTOR_IDS) console.log(FACTORS[id].label.padEnd(16), model.effects[id].map((v) => v.toFixed(2)).join('  '))
