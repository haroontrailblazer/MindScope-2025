import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Lifestyle } from '../lib/lifestyle'
import { METRICS } from '../lib/model'
import { Days } from './Days'
import { AVERAGE, estimateInHundred, inHundred, MOST, People, Reasons } from './Estimate'

const LIMITS = [
  ['It sees patterns, not causes', 'People who go to bed late report more symptoms. That doesn’t prove an earlier night would lift them.'],
  ['It misses people', `Only ${inHundred(METRICS.topFifthHolds)} in 100 of those with symptoms are in the fifth it rates highest. So your result rests on the questionnaires, never on this estimate.`],
  [`It stops at ${MOST}`, 'Few people in the survey had days hard enough for a higher number, and in testing it guessed too high for them.'],
  ['It learned from the United States', 'Everyone it studied lives there, so days elsewhere may mean something different. It also runs a little low for people in their twenties.'],
] as const

const MAKING = [
  ['Real answers', `${(METRICS.trainedOn + METRICS.testedOn).toLocaleString('en')} adults from NHANES, the health survey run by the US Centers for Disease Control, between 2017 and 2023. Each one also filled in the PHQ-9.`],
  ['No peeking', 'It never sees a questionnaire answer or a score. It has only the ten things above to go on.'],
  ['Small on purpose', 'A larger model given the same answers did no better. This one is a sum of ten numbers, so it can show exactly why it said what it said.'],
] as const

const percent = (n: number) => `${Math.round(n * 100)}%`

export function ModelPage({ initial, onStart }: { initial: Lifestyle; onStart: () => void }) {
  const [life, setLife] = useState(initial)
  const title = useRef<HTMLHeadingElement>(null)
  const count = estimateInHundred(life)
  const top = Math.max(...METRICS.calibration.flatMap((c) => [c.predicted, c.actual]))

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  return (
    <>
      <div className="figure">
        <p aria-live="polite">
          <strong>{count} in 100</strong>
          adults with days like these report moderate or worse symptoms of depression.
        </p>
        <People count={count} />
        <p>The average is {AVERAGE}.</p>
      </div>
      <section className="sheet results">
        <h1 ref={title} tabIndex={-1}>What can your days say about your mood?</h1>
        <p className="lead">A small model learned this from {(METRICS.trainedOn + METRICS.testedOn).toLocaleString('en')} real people. This is an example person. Change any answer and watch the estimate move.</p>

        <div className="explore">
          <Days life={life} onChange={setLife} />
          <p className="pill" aria-hidden="true"><strong>{count} in 100</strong> average {AVERAGE}</p>
        </div>

        <h2>Why it says {count}</h2>
        <p className="soft">Each answer moves the estimate up or down from the average adult. Strongest first.</p>
        <Reasons life={life} />

        <h2>Does it work?</h2>
        <p className="soft">It learned from {METRICS.trainedOn.toLocaleString('en')} people, then was tested on {METRICS.testedOn.toLocaleString('en')} others surveyed later. The version here has since learned from both groups.</p>
        <p className="stat">
          <strong>{inHundred(METRICS.auc)} in 100</strong>
          Shown one person with symptoms and one without, it picks the right one this often. Guessing would get 50.
        </p>
        <table>
          <caption>When it says a number, does that number come true? Here are the same people in five equal groups, from its lowest estimates to its highest.</caption>
          <thead>
            <tr><th scope="col">Group</th><th scope="col">Had symptoms</th><th scope="col">It said</th></tr>
          </thead>
          <tbody>
            {METRICS.calibration.map((c, i) => (
              <tr key={i}>
                <th scope="row">{['Lowest', 'Second', 'Middle', 'Fourth', 'Highest'][i]}</th>
                <td><span style={{ '--size': c.actual / top } as CSSProperties}><i />{percent(c.actual)}</span></td>
                <td>{percent(c.predicted)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Where it falls short</h2>
        <List items={LIMITS} />

        <h2>How it was made</h2>
        <List items={MAKING} />
        <div className="actions">
          <button className="dark" onClick={onStart}>Take the check-in</button>
          <a className="tint" href="https://github.com/haroontrailblazer/MindScope-2025">Read the code</a>
        </div>
        <p className="fine">MindScope is for education and self-reflection. This estimate describes groups of people. It is not a diagnosis.</p>
      </section>
    </>
  )
}

function List({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <ul className="rows steps">
      {items.map(([name, body]) => <li key={name}><h3>{name}</h3><p>{body}</p></li>)}
    </ul>
  )
}
