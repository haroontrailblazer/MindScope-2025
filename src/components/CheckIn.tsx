import { useEffect, useRef } from 'react'
import { isComplete, type Lifestyle } from '../lib/lifestyle'
import { OPTIONS, QUESTIONS, SELF_HARM_INDEX, TIMEFRAME, type Answer } from '../lib/questions'
import { Days } from './Days'
import { Check } from './Icons'
import { SupportLines } from './Support'

interface Props {
  step: number
  answers: readonly (Answer | null)[]
  life: Partial<Lifestyle>
  onAnswer: (value: Answer) => void
  onLife: (life: Partial<Lifestyle>) => void
  onNext: () => void
}

const ADVANCE_MS = 420

export function CheckIn({ step, answers, life, onAnswer, onLife, onNext }: Props) {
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
    <section className="sheet">
      <div className="progress">
        <div role="progressbar" aria-label="Check-in progress" aria-valuemin={0} aria-valuemax={QUESTIONS.length + 1} aria-valuenow={step + 1}>
          <i style={{ width: `${((step + 1) / (QUESTIONS.length + 1)) * 100}%` }} />
        </div>
        <p>{question ? `${step + 1} of ${QUESTIONS.length}` : 'Your days'}</p>
      </div>
      <div className="ask" key={step}>
        {question ? (
          <>
            <h1 ref={title} tabIndex={-1} className={question.text.length > 90 ? 'long' : undefined}>
              <span className="stem">{TIMEFRAME}</span> {question.text}
            </h1>
            <div className="options" role="group" aria-label="How often">
              {OPTIONS.map((o) => (
                <button key={o.value} className="option" aria-pressed={chosen === o.value} onClick={() => choose(o.value)}>
                  {o.label}
                  <i><Check /></i>
                </button>
              ))}
            </div>
            {needsSupport && (
              <aside className="care" role="status">
                <h2>Thank you for being honest</h2>
                <p>You don’t have to finish this first. Someone can talk with you right now.</p>
                <SupportLines id="region-care" />
              </aside>
            )}
            {chosen !== null && <button className="dark" onClick={onNext}>Continue</button>}
          </>
        ) : (
          <>
            <h1 ref={title} tabIndex={-1}>
              <span className="stem">Optional, and separate from your scores</span> A little about your days
            </h1>
            <p className="lead">Answer all ten to see how common low mood is among adults with days like yours. The survey behind it starts at age 20, so skip this if you are younger.</p>
            <Days life={life} onChange={onLife} />
            <button className={isComplete(life) ? 'dark' : 'tint'} onClick={onNext}>{isComplete(life) ? 'See my results' : 'Skip to my results'}</button>
          </>
        )}
      </div>
    </section>
  )
}
