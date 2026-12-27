import { OPTIONS, QUESTIONS, TIMEFRAME } from '../lib/questions'
import { METRICS } from '../lib/model'
import { GAD_BANDS, PHQ_BANDS } from '../lib/scoring'
import { AVERAGE, People } from './Estimate'
import { Check } from './Icons'
import { Meter } from './Meter'

export function Home({ onStart, onModel }: { onStart: () => void; onModel: () => void }) {
  return (
    <>
      <section className="hero">
        <div>
          <h1>How have you been, really?</h1>
          <p>A private check-in for mood and worry, built on the questionnaires doctors use.</p>
        </div>
        <div className="begin">
          <button className="light" onClick={onStart}>Begin</button>
          <small>About three minutes. Your answers stay on this device.</small>
        </div>
      </section>

      <section className="tour">
        <article className="tile">
          <h2>One question at a time</h2>
          <p>Sixteen short questions about your last two weeks. Dawn breaks over the lake as you go.</p>
          <div className="phone" aria-hidden="true">
            <div className="view dawn" />
            <div className="page">
              <span className="stem">{TIMEFRAME}</span>
              <b>{QUESTIONS[3]!.text}</b>
              {OPTIONS.map((o) => (
                <span key={o.value} className="option" data-on={o.value === 1 || undefined}>
                  {o.label}
                  <i>{o.value === 1 && <Check />}</i>
                </span>
              ))}
            </div>
          </div>
        </article>
        <article className="tile">
          <h2>Results you can use</h2>
          <p>Two scores a doctor will recognise, what came up most, and what to do next.</p>
          <div className="phone" aria-hidden="true">
            <div className="view morning" />
            <div className="page">
              <b>Something is weighing on you</b>
              <Meter name="Mood" test="PHQ-9" score={11} max={27} bands={PHQ_BANDS} />
              <Meter name="Worry" test="GAD-7" score={7} max={21} bands={GAD_BANDS} />
            </div>
          </div>
        </article>
        <article className="tile span">
          <div>
            <h2>It learned from real lives</h2>
            <p>A small model studied {(METRICS.trainedOn + METRICS.testedOn).toLocaleString('en')} adults to see how sleep, work, money and health go together with mood. Change an answer and see what it says.</p>
            <button className="dark" onClick={onModel}>Try the model</button>
          </div>
          <figure>
            <People count={AVERAGE} />
            <figcaption>About {AVERAGE} in 100 US adults report moderate or worse symptoms of depression.</figcaption>
          </figure>
        </article>
        <article className="tile plain">
          <h2>Private, by design</h2>
          <p>There is no account and nothing is stored. Your answers are scored on your device and disappear when you close the page.</p>
        </article>
        <article className="tile plain">
          <h2>A starting point, not a diagnosis</h2>
          <p>Only a professional who has talked with you can diagnose. MindScope is an educational project that helps you start that conversation.</p>
        </article>
      </section>
    </>
  )
}
