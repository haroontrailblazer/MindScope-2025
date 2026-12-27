const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const Mark = () => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12a7 7 0 0 1 14 0z" fill="currentColor" />
    <path d="M3 15.500h18M7 19h10" {...line} />
  </svg>
)
export const Back = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500 8 12l6.500 6.500" {...line} /></svg>
)
export const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.700 3.700 7.300-8" {...line} strokeWidth={2.4} /></svg>
)
export const Down = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 9.500 5.500 5.500 5.500-5.500" {...line} /></svg>
)
