import { useCallback, useEffect, useState } from 'react'
import { CheckIn } from './components/CheckIn'
import { Home } from './components/Home'
import { Back, Mark } from './components/Icons'
import { ModelPage } from './components/ModelPage'
import { Results } from './components/Results'
import { Scene } from './components/Scene'
import { SupportDialog } from './components/Support'
import { isComplete, type Lifestyle } from './lib/lifestyle'
import { EXAMPLE } from './lib/model'
import { QUESTIONS, type Answer } from './lib/questions'

/** A named page, or a step: 0-15 are questions, 16 is the lifestyle step. */
type View = 'home' | 'results' | 'model' | number

const LAST = QUESTIONS.length
const noAnswers = () => Array<Answer | null>(LAST).fill(null)

export function App() {
  const [view, setView] = useState<View>(() => (location.hash === '#model' ? 'model' : 'home'))
  const [answers, setAnswers] = useState(noAnswers)
  const [life, setLife] = useState<Partial<Lifestyle>>({})
  const [support, setSupport] = useState(false)
  const complete = answers.every((a) => a !== null)

  // Each step is a history entry, so the phone's back gesture goes to the previous question.
  useEffect(() => {
    history.replaceState({ view: location.hash === '#model' ? 'model' : 'home' }, '')
    const onPop = (e: PopStateEvent) => setView((e.state as { view?: View } | null)?.view ?? 'home')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = useCallback((next: View) => {
    history.pushState({ view: next, inside: true }, '', next === 'model' ? '#model' : location.pathname + location.search)
    setView(next)
  }, [])

  const clear = () => {
    setAnswers(noAnswers())
    setLife({})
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
  const light = typeof shown === 'number' ? 0.06 + (shown / LAST) * 0.74 : { home: 0.42, model: 0.3, results: 0.9 }[shown]
  const back = () => ((history.state as { inside?: boolean } | null)?.inside ? history.back() : home())

  return (
    <div className={shown === 'home' ? 'layout landing' : shown === 'model' ? 'layout split model' : 'layout split'}>
      <Scene light={light} view={shown === 'home' ? 'home' : 'app'} />
      <header>
        {typeof shown === 'number' || shown === 'model' ? (
          <button className="glass round" onClick={back} aria-label="Back"><Back /></button>
        ) : (
          <button className="brand" onClick={home} aria-label="MindScope home"><Mark />MindScope</button>
        )}
        <nav>
          {shown === 'home' && <button className="glass wide" onClick={() => go('model')}>The model</button>}
          <button className="glass" onClick={() => setSupport(true)}>Talk to someone</button>
        </nav>
      </header>
      <main>
        {shown === 'home' && <Home onStart={start} onModel={() => go('model')} />}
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
          />
        )}
        {shown === 'results' && <Results answers={answers as Answer[]} life={life} onRestart={start} onModel={() => go('model')} />}
        {shown === 'model' && <ModelPage initial={isComplete(life) ? life : EXAMPLE} onStart={start} />}
      </main>
      {shown === 'home' && (
        <footer>
          <p>Built by <a href="https://haroon.pro">Haroon K M</a></p>
          <p><a href="https://github.com/haroontrailblazer/MindScope-2025">Source on GitHub</a></p>
        </footer>
      )}
      <SupportDialog open={support} onClose={() => setSupport(false)} />
    </div>
  )
}
