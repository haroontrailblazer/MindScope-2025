import { useEffect, useRef } from 'react'
import { ACTIVITY, STRESS, type Lifestyle } from '../lib/model'
import { OPTIONS, PHQ_COUNT, QUESTIONS, SELF_HARM_INDEX, TIMEFRAME, type Answer } from '../lib/questions'
import { Sun } from './Sun'
import { SupportLines } from './Support'

interface Props {
  step: number
  answers: readonly (Answer | null)[]
  life: Lifestyle
  onAnswer: (value: Answer) => void
  onLife: (life: Lifestyle) => void
  onNext: () => void
  onBack: () => void
}

const ADVANCE_MS = 380

export function CheckIn({ step, answers, life, onAnswer, onLife, onNext, onBack }: Props) {
  const timer = useRef<number>(undefined)
  const title = useRef<HTMLHeadingElement>(null)
  const question = QUESTIONS[step]
  const chosen = answers[step] ?? null
  const needsSupport = step === SELF_HARM_INDEX && chosen !== null && chosen > 0

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    return () => window.clearTimeout(timer.current)
  }, [step])

  const choose = (value: Answer) => {
    onAnswer(value)
    window.clearTimeout(timer.current)
    // Never move someone past a self-harm answer automatically.
    if (step === SELF_HARM_INDEX && value > 0) return
    timer.current = window.setTimeout(onNext, ADVANCE_MS)
  }

  useEffect(() => {
    if (!question) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLSelectElement) return
      const option = OPTIONS[Number(e.key) - 1]
      if (option) choose(option.value)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section className="checkin">
      <div className="stage">
        <Sun answers={answers} current={question ? step : undefined} />
      </div>
      <div className="ask" key={step}>
        {question ? (
          <>
            <p className={`where ${question.scale === 'phq9' ? 'blue' : 'coral'}`}>
              {question.scale === 'phq9' ? `Mood, ${step + 1} of ${PHQ_COUNT}` : `Worry, ${step - PHQ_COUNT + 1} of ${QUESTIONS.length - PHQ_COUNT}`}
            </p>
            <h1 ref={title} tabIndex={-1} className={question.text.length > 90 ? 'long' : undefined}>
              <span>{TIMEFRAME}</span> {question.text}
            </h1>
            <div className="options" role="group" aria-label="How often">
              {OPTIONS.map((o) => (
                <button key={o.value} className={question.scale} aria-pressed={chosen === o.value} onClick={() => choose(o.value)}>
                  <i style={{ width: 8 + o.value * 14 }} />
                  {o.label}
                </button>
              ))}
            </div>
            {needsSupport && (
              <aside className="care" role="status">
                <h2>Thank you for being honest about that</h2>
                <p>You don’t have to finish this first. Someone can talk with you right now.</p>
                <SupportLines id="region-care" />
              </aside>
            )}
          </>
        ) : (
          <>
            <p className="where">Last step</p>
            <h1 ref={title} tabIndex={-1}>A little about your days</h1>
            <label className="slider" htmlFor="sleep">
              <span>Sleep on a usual night</span>
              <output htmlFor="sleep">{life.sleep} hours</output>
              <input id="sleep" type="range" min={3} max={12} step={0.5} value={life.sleep} aria-valuetext={`${life.sleep} hours`}
                style={{ '--fill': `${((life.sleep - 3) / 9) * 100}%` } as React.CSSProperties}
                onChange={(e) => onLife({ ...life, sleep: Number(e.target.value) })} />
            </label>
            <Segments name="Physical activity" options={ACTIVITY} value={life.activity} onChange={(activity) => onLife({ ...life, activity })} />
            <Segments name="Stress right now" options={STRESS} value={life.stress} onChange={(stress) => onLife({ ...life, stress })} />
          </>
        )}
        <div className="move">
          <button className="quiet" onClick={onBack}>Back</button>
          {(chosen !== null || !question) && (
            <button className="primary" onClick={onNext}>{question ? 'Continue' : 'See my results'}</button>
          )}
        </div>
      </div>
    </section>
  )
}

function Segments<T extends string>({ name, options, value, onChange }: { name: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="segments">
      <legend>{name}</legend>
      <div>
        {options.map((o) => (
          <label key={o}>
            <input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
