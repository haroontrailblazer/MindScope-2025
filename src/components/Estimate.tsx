import type { CSSProperties } from 'react'
import { answerText, FACTORS, type Lifestyle } from '../lib/lifestyle'
import { estimate, METRICS, reasons } from '../lib/model'

export const inHundred = (share: number) => Math.max(1, Math.round(share * 100))
/** Above this the model overshot in testing, on very few people, so the app goes no higher. */
export const MOST = 50
export const estimateInHundred = (life: Lifestyle) => Math.min(MOST, inHundred(estimate(life)))
export const AVERAGE = inHundred(METRICS.typical)

/** One hundred people, with the estimated number filled in. */
export function People({ count }: { count: number }) {
  return (
    <div className="people" role="img" aria-label={`${count} of 100 dots are filled`}>
      {Array.from({ length: 100 }, (_, i) => <i key={i} data-on={i < count || undefined} />)}
    </div>
  )
}

/** Bars to the right raise the estimate, bars to the left lower it. */
export function Reasons({ life, limit }: { life: Lifestyle; limit?: number }) {
  const all = reasons(life)
  // The strongest answer sets the scale, unless every effect is small.
  const longest = Math.max(0.6, Math.abs(all[0]!.effect))
  return (
    <div className="reasons">
      <p className="key" aria-hidden="true"><span>Lowers it</span><span>Raises it</span></p>
      <ul>
        {all.slice(0, limit).map(({ id, effect }) => (
          <li key={id}>
            <p>{FACTORS[id].label} <span>{answerText(id, life)}</span></p>
            <div data-up={effect > 0 || undefined} style={{ '--size': Math.abs(effect) / longest } as CSSProperties}>
              <i /><span className="hidden">{effect > 0 ? 'raises' : 'lowers'} the estimate</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
