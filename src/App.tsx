import { useCallback, useEffect, useState } from 'react'
import { CheckIn } from './components/CheckIn'
import { Home } from './components/Home'
import { Results } from './components/Results'
import { SupportDialog } from './components/Support'
import type { Lifestyle } from './lib/model'
import { QUESTIONS, type Answer } from './lib/questions'

/** 'home', 'results', or a step: 0-15 are questions, 16 is the lifestyle step. */
type View = 'home' | 'results' | number

const LAST = QUESTIONS.length
const noAnswers = () => Array<Answer | null>(LAST).fill(null)
const defaultLife: Lifestyle = { sleep: 7, activity: 'Moderate', stress: 'Medium' }

export function App() {
  const [view, setView] = useState<View>('home')
  const [answers, setAnswers] = useState(noAnswers)
  const [life, setLife] = useState(defaultLife)
  const [support, setSupport] = useState(false)
  const complete = answers.every((a) => a !== null)

  // Each step is a history entry, so the phone's back gesture goes to the previous question.
  useEffect(() => {
    history.replaceState({ view: 'home' }, '')
    const onPop = (e: PopStateEvent) => setView((e.state as { view?: View } | null)?.view ?? 'home')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = useCallback((next: View) => {
    history.pushState({ view: next }, '')
    setView(next)
  }, [])

  const clear = () => {
    setAnswers(noAnswers())
    setLife(defaultLife)
  }
  const start = () => {
    clear()
    go(0)
  }
  const home = () => {
    clear()
    go('home')
    window.scrollTo(0, 0)
  }

  // Going forward through history after clearing must not land on an empty result.
  const shown: View = view === 'results' && !complete ? 'home' : view

  return (
    <>
      <header data-view={typeof shown === 'number' ? 'step' : shown}>
        <button className="brand" onClick={home} aria-label="MindScope home">MindScope</button>
        <button className="help" onClick={() => setSupport(true)}>Talk to someone</button>
      </header>
      <main>
        {shown === 'home' && <Home onStart={start} />}
        {typeof shown === 'number' && (
          <CheckIn
            step={shown}
            answers={answers}
            life={life}
            onAnswer={(value) => setAnswers((a) => a.map((old, i) => (i === shown ? value : old)))}
            onLife={setLife}
            onNext={() => {
              if (shown < LAST) return go(shown + 1)
              const missing = answers.indexOf(null)
              go(missing === -1 ? 'results' : missing)
            }}
            onBack={() => history.back()}
          />
        )}
        {shown === 'results' && <Results answers={answers as Answer[]} life={life} onRestart={start} />}
      </main>
      {typeof shown !== 'number' && (
        <footer>
          <p>MindScope is for education and self-reflection. It is not a diagnosis or a substitute for professional care.</p>
          <p>
            Built by <a href="https://haroon.pro">Haroon K M</a>. <a href="https://github.com/haroontrailblazer/MindScope-2025">Source on GitHub</a>
          </p>
        </footer>
      )}
      <SupportDialog open={support} onClose={() => setSupport(false)} />
    </>
  )
}
