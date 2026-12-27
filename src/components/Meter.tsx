import { bandFor, type Band } from '../lib/scoring'

interface Props {
  name: string
  test: string
  score: number
  max: number
  bands: readonly Band[]
}

export function Meter({ name, test, score, max, bands }: Props) {
  const band = bandFor(bands, score)
  return (
    <div className="meter">
      <p className="meter-name">
        <strong>{name}</strong> <span>{test}</span>
      </p>
      <p className="meter-score">
        <strong>{score}</strong> <span>of {max}</span>
        <em>{band.label}</em>
      </p>
      <div className="track" aria-hidden="true">
        {bands.map((b) => (
          <i key={b.label} style={{ flexGrow: b.to - b.from + 1 }} data-on={b === band || undefined} />
        ))}
        <u style={{ left: `${((score + 0.5) / (max + 1)) * 100}%` }} />
      </div>
    </div>
  )
}
