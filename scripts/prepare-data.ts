/**
 * Downloads the public NHANES files from the CDC and writes Data/nhanes.csv: adults aged 20 and over
 * who completed the PHQ-9, one row each, with no identifiers. Run: npm run data
 */
import { writeFileSync } from 'node:fs'
import { FACTOR_IDS, FACTORS, type FactorId } from '../src/lib/lifestyle'

type Cell = number | string | null
type Row = Record<string, Cell>

const BASE = 'https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public'
const WAVES = [
  { name: '2017-2020', weight: 'WTMECPRP', url: (f: string) => `${BASE}/2017/DataFiles/P_${f}.xpt` },
  { name: '2021-2023', weight: 'WTMEC2YR', url: (f: string) => `${BASE}/2021/DataFiles/${f}_L.xpt` },
]
const FILES = ['DPQ', 'DEMO', 'SLQ', 'PAQ', 'SMQ', 'OCQ', 'FSQ', 'HUQ']

/** SAS transport files store numbers as IBM hexadecimal floats. */
function ibmFloat(b: Buffer): number | null {
  if (b[0] !== 0 && b.subarray(1).every((x) => x === 0)) return null // ".", "A" to "Z": missing
  let fraction = 0
  for (let i = b.length - 1; i > 0; i--) fraction = (fraction + b[i]!) / 256
  return (b[0]! & 0x80 ? -1 : 1) * fraction * 16 ** ((b[0]! & 0x7f) - 64)
}

function parseXpt(file: Buffer): Row[] {
  const names = file.indexOf('HEADER RECORD*******NAMESTR HEADER RECORD')
  const obs = file.indexOf('HEADER RECORD*******OBS     HEADER RECORD')
  if (names < 0 || obs < 0) throw new Error('Not a SAS transport file')
  const count = Number(file.toString('latin1', names + 54, names + 58))
  const fields = Array.from({ length: count }, (_, i) => {
    const at = names + 80 + i * 140
    return {
      text: file.readInt16BE(at) === 2,
      size: file.readInt16BE(at + 4),
      name: file.toString('latin1', at + 8, at + 16).trim(),
      from: file.readInt32BE(at + 84),
    }
  })
  const width = fields.reduce((n, f) => n + f.size, 0)
  const rows: Row[] = []
  for (let at = obs + 80; at + width <= file.length; at += width) {
    const record = file.subarray(at, at + width)
    if (record.every((x) => x === 0x20)) break // padding after the last row
    rows.push(Object.fromEntries(fields.map((f) => {
      const raw = record.subarray(f.from, f.from + f.size)
      return [f.name, f.text ? raw.toString('latin1').trim() : ibmFloat(raw)]
    })))
  }
  return rows
}

const between = (v: number | null, lo: number, hi: number) => v !== null && v >= lo && v <= hi
/** Which of the ranges between these edges a value falls in. */
function bin(v: number | null, edges: number[]): number | null {
  if (v === null) return null
  const i = edges.findIndex((e) => v < e)
  return i < 0 ? edges.length : i
}

/** Turns one person's survey answers into the options the app offers. Null means not answered. */
function toFactors(r: Row): { [id in FactorId]: number | null } {
  const num = (name: string) => {
    const v = r[name]
    return typeof v === 'number' ? Math.abs(v) < 1e-9 ? 0 : v : null
  }
  const code = (name: string, allowed: number) => (between(num(name), 1, allowed) ? num(name) : null)

  // Weekly minutes of leisure exercise, with vigorous minutes counted twice.
  const PER_WEEK: Record<string, number> = { D: 7, W: 1, M: 12 / 52, Y: 1 / 52 }
  const often = (q: string, unit: string, minutes: string) => {
    const times = num(q)
    if (times === null || times > 7000) return null
    if (times === 0) return 0
    const m = num(minutes)
    const per = PER_WEEK[String(r[unit])]
    return m === null || m > 7000 || per === undefined ? null : times * per * m
  }
  const weekly = (any: string, days: string, minutes: string) => {
    if (num(any) === 2) return 0
    const [d, m] = [num(days), num(minutes)]
    return between(d, 1, 7) && m !== null && m < 7000 ? d! * m : null
  }
  const recent = 'PAD790Q' in r
  const moderate = recent ? often('PAD790Q', 'PAD790U', 'PAD800') : weekly('PAQ665', 'PAQ670', 'PAD675')
  const vigorous = recent ? often('PAD810Q', 'PAD810U', 'PAD820') : weekly('PAQ650', 'PAQ655', 'PAD660')
  const minutes = moderate === null || vigorous === null ? null : moderate + 2 * vigorous

  const clock = /^(\d{1,2}):(\d{2})$/.exec(String(r.SLQ300 ?? ''))
  const hour = clock ? Number(clock[1]) + Number(clock[2]) / 60 : null
  const night = hour === null ? null : hour < 12 ? hour + 24 : hour

  const smokes = code('SMQ040', 3)
  const work = code('OCD150', 4)
  const partner = code('DMDMARTZ', 3)
  const food = code('FSDAD', 4)
  const health = code('HUQ010', 5)
  const sex = code('RIAGENDR', 2)
  return {
    age: bin(num('RIDAGEYR'), [30, 40, 50, 60, 70]),
    sex: sex === null ? null : 2 - sex,
    sleep: bin(num('SLD012'), [6, 7, 8, 9, 10]),
    bedtime: bin(night, [22, 23, 24, 25]),
    exercise: minutes === null ? null : minutes === 0 ? 0 : 1 + bin(minutes, [60, 150, 300])!,
    smoking: num('SMQ020') === 2 ? 0 : smokes === null ? null : 4 - smokes,
    work: work === null ? null : work <= 2 ? 0 : work - 2,
    relationship: partner === null ? null : partner - 1,
    // The survey asks ten questions about food and sorts households into these four groups.
    food: food === null ? null : food - 1,
    health: health === null ? null : health - 1,
  }
}

const lines = [['wave', 'weight', 'phq9', ...FACTOR_IDS].join(',')]
for (const wave of WAVES) {
  const tables = await Promise.all(FILES.map(async (f) => {
    const res = await fetch(wave.url(f))
    if (!res.ok) throw new Error(`${res.status} for ${wave.url(f)}`)
    return parseXpt(Buffer.from(await res.arrayBuffer()))
  }))
  const people = new Map<Cell, Row>()
  tables.forEach((rows, i) => {
    for (const r of rows) {
      const known = people.get(r.SEQN!)
      if (known) Object.assign(known, r)
      else if (i === 0) people.set(r.SEQN!, { ...r }) // start from everyone given the PHQ-9
    }
  })
  let kept = 0
  let incomplete = 0
  for (const r of people.values()) {
    const items = Array.from({ length: 9 }, (_, i) => r[`DPQ0${i + 1}0`] as number | null)
    const weight = r[wave.weight] as number
    if ((r.RIDAGEYR as number) < 20 || !(weight > 0) || items.some((v) => v === null || v > 3.5)) continue
    const factors = toFactors(r)
    if (FACTOR_IDS.some((id) => factors[id] === null)) {
      incomplete++
      continue
    }
    const phq9 = items.reduce<number>((s, v) => s + Math.round(v!), 0)
    lines.push([wave.name, Math.round(weight), phq9, ...FACTOR_IDS.map((id) => factors[id])].join(','))
    kept++
  }
  console.log(`${wave.name}: ${kept} adults kept, ${incomplete} left out for a missing answer`)
}
for (const id of FACTOR_IDS) {
  const at = lines[0]!.split(',').indexOf(id)
  const bad = lines.slice(1).filter((l) => !(Number(l.split(',')[at]) in FACTORS[id].options))
  if (bad.length) throw new Error(`${id} has values outside its options: ${bad[0]}`)
}
writeFileSync('Data/nhanes.csv', lines.join('\n') + '\n')
