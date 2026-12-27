import { FACTOR_IDS, FACTORS, type Lifestyle } from '../lib/lifestyle'

interface Props<T extends Partial<Lifestyle>> {
  life: T
  onChange: (life: T) => void
}

/** The ten questions the model reads. */
export function Days<T extends Partial<Lifestyle>>({ life, onChange }: Props<T>) {
  return (
    <div className="days">
      {FACTOR_IDS.map((id) => {
        const f: { question: string; hint?: string; options: readonly string[] } = FACTORS[id]
        return (
          <fieldset key={id}>
            <legend>{f.question}</legend>
            {f.hint && <p className="soft">{f.hint}</p>}
            <div>
              {f.options.map((o, i) => (
                <label key={o}>
                  <input type="radio" name={id} checked={life[id] === i} onChange={() => onChange({ ...life, [id]: i })} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
