import type { Answer } from '../lib/questions'
import { Sun } from './Sun'

const SAMPLE: Answer[] = [2, 1, 3, 2, 1, 2, 1, 0, 0, 2, 3, 2, 1, 1, 2, 1]

export function Home({ onStart }: { onStart: () => void }) {
  return (
    <>
      <section className="hero">
        <div className="scene">
          <Sun answers={SAMPLE} />
          <svg className="hills" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
            <path className="far" d="M0 150C180 60 330 70 520 130s380 70 680-50v220H0z" />
            <path className="mid" d="M0 215c220-90 420-40 600 0s400 20 600-70v155H0z" />
            <path className="near" d="M0 245c260 40 420-50 700-20s360 40 500 10v65H0z" />
          </svg>
        </div>
        <div className="intro">
          <h1>How have the last two weeks really been?</h1>
          <p>A private check-in on mood and worry, using the same two questionnaires many doctors use.</p>
          <button className="primary" onClick={onStart}>Start the check-in</button>
          <small>About three minutes. Your answers never leave this device.</small>
        </div>
      </section>

      <section className="band how">
        <h2>Sixteen questions, sixteen rays</h2>
        <div className="pair">
          <div>
            <h3 className="blue">Nine about mood</h3>
            <p>The PHQ-9 asks about interest, energy, sleep and how you see yourself. It scores from 0 to 27.</p>
          </div>
          <div>
            <h3 className="coral">Seven about worry</h3>
            <p>The GAD-7 asks about nerves, restlessness and trouble relaxing. It scores from 0 to 21.</p>
          </div>
        </div>
        <p className="wide">Each answer draws a ray, and the longer it is, the more often you have felt that way. Three short questions on sleep, movement and stress then shape the suggestions you get at the end.</p>
      </section>

      <section className="band honest">
        <h2>What this can and can’t tell you</h2>
        <dl>
          <div>
            <dt>It can give you a starting point</dt>
            <dd>You get two scores a doctor will recognise, what they mean, and a few sensible next steps.</dd>
          </div>
          <div>
            <dt>It can’t diagnose you</dt>
            <dd>Only a professional who has talked with you can do that. MindScope is an educational project, not a medical device.</dd>
          </div>
          <div>
            <dt>It keeps nothing</dt>
            <dd>There is no account and nothing is saved. Close the tab and your answers are gone.</dd>
          </div>
        </dl>
      </section>
    </>
  )
}
