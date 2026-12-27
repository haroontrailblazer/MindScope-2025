import { useEffect, useRef, useState } from 'react'
import { headline, nextSteps } from '../lib/guidance'
import { answerText, FACTOR_IDS, FACTORS, isComplete, type Lifestyle } from '../lib/lifestyle'
import { OPTIONS, QUESTIONS, SELF_HARM_INDEX, type Answer } from '../lib/questions'
import { assess, GAD_BANDS, PHQ_BANDS } from '../lib/scoring'
import { AVERAGE, estimateInHundred, People, Reasons } from './Estimate'
import { Down } from './Icons'
import { Meter } from './Meter'
import { SupportLines } from './Support'

interface Props {
  answers: readonly Answer[]
  life: Partial<Lifestyle>
  onRestart: () => void
  onModel: () => void
}

export function Results({ answers, life, onRestart, onModel }: Props) {
  const r = assess(answers)
  const head = headline(r)
  const title = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')
  const urgent = r.selfHarm || r.level === 'High'
  // Someone who needs support now shouldn't have to weigh it against a statistic.
  const count = !urgent && isComplete(life) ? estimateInHundred(life) : null
  // The self-harm answer has its own message above, so it isn't listed as one symptom among others.
  const frequent = QUESTIONS.map((q, i) => ({ text: q.text, value: answers[i]!, i }))
    .filter((a) => a.value >= 2 && a.i !== SELF_HARM_INDEX)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  const copy = async () => {
    const text = [
      `MindScope check-in, ${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}`,
      `PHQ-9: ${r.phq9}/27 (${r.phqBand.label})`,
      `GAD-7: ${r.gad7}/21 (${r.gadBand.label})`,
      '',
      ...QUESTIONS.map((q, i) => `${q.text}: ${OPTIONS[answers[i]!]!.label}`),
      '',
      ...FACTOR_IDS.filter((id) => life[id] !== undefined).map((id) => `${FACTORS[id].label}: ${answerText(id, life)}`),
    ].join('\n').trim()
    try {
      await navigator.clipboard.writeText(text)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <section className="sheet results">
      <h1 ref={title} tabIndex={-1}>{head.title}</h1>
      <p className="lead">{head.body}</p>

      {urgent && (
        <aside className="care">
          <h2>{r.selfHarm ? 'Reach one of these now' : 'If it gets too heavy'}</h2>
          <SupportLines id="region-results" />
        </aside>
      )}

      <h2>Your scores</h2>
      <div className="scores">
        <Meter name="Mood" test="PHQ-9" score={r.phq9} max={27} bands={PHQ_BANDS} />
        <Meter name="Worry" test="GAD-7" score={r.gad7} max={21} bands={GAD_BANDS} />
      </div>

      {frequent.length > 0 && (
        <>
          <h2>What came up most</h2>
          <ul className="rows">
            {frequent.map((a) => (
              <li key={a.i}>
                <p>{a.text}</p>
                <span>{OPTIONS[a.value]!.label}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>What to do next</h2>
      <ul className="rows steps">
        {nextSteps(r, life).map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </li>
        ))}
      </ul>

      {count !== null && isComplete(life) && (
        <>
          <h2>What your days suggest</h2>
          <p className="soft">Of 100 adults with days like yours, about <strong>{count}</strong> report moderate or worse symptoms of depression. The average is {AVERAGE}.</p>
          <People count={count} />
          <Reasons life={life} limit={3} />
          <p className="soft">This looks at your days, not at how you feel. Where it disagrees with your scores, trust your scores.</p>
          <button className="more" onClick={onModel}>See how the model works</button>
        </>
      )}

      <h2>Take it with you</h2>
      <p className="soft">Nothing here is saved. Copy a summary to show a doctor. It includes every answer you gave.</p>
      <div className="actions">
        <button className="dark" onClick={copy}>{copied === 'done' ? 'Copied' : 'Copy summary'}</button>
        <button className="tint" onClick={onRestart}>Start again</button>
      </div>
      <p role="status" className="soft">{copied === 'failed' && 'Your browser blocked copying. Open “All your answers” and select the text instead.'}</p>

      <details>
        <summary>All your answers <Down /></summary>
        <ul className="rows">
          {QUESTIONS.map((q, i) => (
            <li key={i}>
              <p>{q.text}</p>
              <span>{OPTIONS[answers[i]!]!.label}</span>
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>How this was worked out <Down /></summary>
        <p className="soft">Each answer is worth 0 to 3 points, and the ranges are the published cut-offs for each questionnaire. The overall message uses the more cautious of two checks: the average of both scores, and the higher score on its own. The estimate from your days never changes it, and is left out when your answers call for support. Any answer about self-harm above “Not at all” always puts support first.</p>
      </details>
      <p className="fine">MindScope is for education and self-reflection. It is not a diagnosis or a substitute for professional care.</p>
    </section>
  )
}
