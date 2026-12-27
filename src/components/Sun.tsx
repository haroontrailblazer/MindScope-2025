import { QUESTIONS, type Answer } from '../lib/questions'

interface Props {
  answers: readonly (Answer | null)[]
  /** Index of the question being answered. */
  current?: number
  label?: string
}

const INNER = 92
const STEP = 26

/** One ray per question. The more often something was felt, the longer its ray. */
export function Sun({ answers, current, label }: Props) {
  return (
    <svg className="sun" viewBox="0 0 400 400" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      {QUESTIONS.map((q, i) => {
        const a = answers[i] ?? null
        const length = a === null ? 0.01 : 8 + a * STEP
        return (
          <line
            key={i}
            className={`ray ${q.scale}`}
            data-empty={a === null || undefined}
            data-current={i === current || undefined}
            x1="200"
            x2="200"
            y1={200 - INNER}
            y2={200 - INNER - 100}
            transform={`rotate(${((i + 0.5) * 360) / QUESTIONS.length} 200 200)`}
            style={{ strokeDasharray: `${length} 300` }}
          />
        )
      })}
      <circle className="disc" cx="200" cy="200" r="70" />
    </svg>
  )
}

