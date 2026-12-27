import { useEffect, useRef, useState } from 'react'
import { LINES, regionFor, REGIONS, type Region } from '../lib/support'
import { Down } from './Icons'

const guess = () => regionFor(Intl.DateTimeFormat().resolvedOptions().timeZone)

export function SupportLines({ id }: { id: string }) {
  const [region, setRegion] = useState<Region>(guess)
  return (
    <div className="lines">
      <ul>
        {LINES[region].map((l) => (
          <li key={l.name}>
            <a href={l.href}>
              <span>
                <strong>{l.name}</strong>
                {l.detail}
              </span>
              <b>{l.action}</b>
            </a>
          </li>
        ))}
      </ul>
      <label htmlFor={id}>
        Showing helplines for
        <span>
          <select id={id} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
            {Object.entries(REGIONS).map(([key, name]) => (
              <option key={key} value={key}>{name}</option>
            ))}
          </select>
          <Down />
        </span>
      </label>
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
      <div className="dialog">
        <h2 id="support-title" tabIndex={-1} autoFocus>Talk to someone now</h2>
        <p>These services are for anyone who is struggling. You don’t need to be in an emergency.</p>
        {open && <SupportLines id="region-dialog" />}
        <button className="tint" onClick={onClose}>Close</button>
      </div>
    </dialog>
  )
}
