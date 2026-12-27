import { useEffect, useRef, useState } from 'react'
import { headline, nextSteps } from '../lib/guidance'
import type { Lifestyle } from '../lib/model'
import { OPTIONS, PHQ_COUNT, QUESTIONS, type Answer } from '../lib/questions'
import { assess, GAD_BANDS, PHQ_BANDS, type Band } from '../lib/scoring'
import { Sun } from './Sun'
import { SupportLines } from './Support'

interface Props {
  answers: readonly Answer[]
  life: Lifestyle
  onRestart: () => void
}

export function Results({ answers, life, onRestart }: Props) {
  const r = assess(answers, life)
  const head = headline(r)
  const title = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')
  const urgent = r.selfHarm || r.level === 'High'

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  const copy = async () => {
    const text = [
      `MindScope check-in, ${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}`,
      `PHQ-9: ${r.phq9}/27 (${r.phqBand.label})`,
      `GAD-7: ${r.gad7}/21 (${r.gadBand.label})`,
      `Sleep ${life.sleep} h, activity ${life.activity.toLowerCase()}, stress ${life.stress.toLowerCase()}`,
      '',
      ...QUESTIONS.map((q, i) => `${q.text}: ${OPTIONS[answers[i]!]!.label}`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <section className="results">
      <div className="verdict">
        <div>
          <h1 ref={title} tabIndex={-1}>{head.title}</h1>
          <p>{head.body}</p>
        </div>
        <Sun answers={answers} label={`Your sixteen answers drawn as rays. Mood ${r.phq9} of 27, worry ${r.gad7} of 21.`} />
      </div>

      {urgent && (
        <div className="band urgent">
          <h2>{r.selfHarm ? 'Reach one of these now' : 'If it gets too heavy, call'}</h2>
          <SupportLines id="region-results" />
        </div>
      )}

      <div className="band scores">
        <Scale tone="blue" name="Mood" test="PHQ-9" score={r.phq9} max={27} bands={PHQ_BANDS} band={r.phqBand} />
        <Scale tone="coral" name="Worry" test="GAD-7" score={r.gad7} max={21} bands={GAD_BANDS} band={r.gadBand} />
      </div>

      <div className="band next">
        <h2>What to do next</h2>
        <ol>
          {nextSteps(r, life).map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="band keep">
        <div>
          <h2>Take this with you</h2>
          <p>Nothing here is saved, so copy a summary if you want to show a doctor. It includes every answer you gave.</p>
          <div className="move">
            <button className="primary" onClick={copy}>{copied === 'done' ? 'Copied' : 'Copy my summary'}</button>
            <button className="quiet" onClick={onRestart}>Clear and start again</button>
          </div>
          <p role="status" className="note">{copied === 'failed' && 'Your browser blocked copying. Open your answers below and select the text instead.'}</p>
        </div>
        <details>
          <summary>Your answers</summary>
          <table>
            <tbody>
              {QUESTIONS.map((q, i) => (
                <tr key={i} className={i < PHQ_COUNT ? 'phq9' : 'gad7'}>
                  <th scope="row">{q.text}</th>
                  <td>{OPTIONS[answers[i]!]!.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <details>
          <summary>How this was worked out</summary>
          <p>Each answer is worth 0 to 3 points, and the ranges above are the published cut-offs for each questionnaire. The overall message uses the most cautious of three checks: the average of both scores, the higher score on its own, and a small model trained on a synthetic dataset. Any answer about self-harm above “Not at all” always puts support first.</p>
        </details>
      </div>
    </section>
  )
}

interface ScaleProps {
  tone: 'blue' | 'coral'
  name: string
  test: string
  score: number
  max: number
  bands: readonly Band[]
  band: Band
}

function Scale({ tone, name, test, score, max, bands, band }: ScaleProps) {
  return (
    <article className={`scale ${tone}`}>
      <h2>{name} <span>{test}</span></h2>
      <p className="figure"><b>{score}</b> of {max}</p>
      <p className="band-name">{band.label}</p>
      <div className="meter" aria-hidden="true">
        {bands.map((b) => (
          <i key={b.label} style={{ flexGrow: b.to - b.from + 1 }} data-on={b === band || undefined} />
        ))}
        <em style={{ left: `${((score + 0.5) / (max + 1)) * 100}%` }} />
      </div>
      <p className="range">{band.label} runs from {band.from} to {band.to}</p>
    </article>
  )
}
