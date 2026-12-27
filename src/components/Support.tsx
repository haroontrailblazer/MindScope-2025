import { useEffect, useRef, useState } from 'react'
import { LINES, regionFor, REGIONS, type Region } from '../lib/support'

const guess = () => regionFor(Intl.DateTimeFormat().resolvedOptions().timeZone)

export function SupportLines({ id }: { id: string }) {
  const [region, setRegion] = useState<Region>(guess)
  return (
    <div className="lines">
      <label htmlFor={id}>
        Helplines in
        <select id={id} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
          {Object.entries(REGIONS).map(([key, name]) => (
            <option key={key} value={key}>{name}</option>
          ))}
        </select>
      </label>
      <ul>
        {LINES[region].map((l) => (
          <li key={l.name}>
            <div>
              <strong>{l.name}</strong>
              <span>{l.detail}</span>
            </div>
            <a className="call" href={l.href}>{l.action}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="support-title">
      <div className="sheet">
        <h2 id="support-title" tabIndex={-1} autoFocus>Talk to someone now</h2>
        <p>These services are for anyone who is struggling. You don’t need to be in an emergency.</p>
        {open && <SupportLines id="region-dialog" />}
        <button className="quiet" onClick={onClose}>Close</button>
      </div>
    </dialog>
  )
}
