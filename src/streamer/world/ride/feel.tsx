// The six things about the cheese that only the owner's hands can decide, each live while he plays, and one line of text that
// says what he set. No row changes its height or its words, so nothing moves under the pointer.
import { useState } from 'react'
import { DRIVE, FEEL, JUMP } from './tuning'
import type { Feel } from './tuning'

interface Row { key: keyof Feel; name: string; from: number; to: number; say(v: number): string }
const share = (v: number): string => `${Math.round(v * 100)}%`
const ROWS: readonly Row[] = [
  { key: 'speed', name: 'How fast he trots', from: 0.6, to: 1.7, say: (v) => `${(DRIVE.top * v).toFixed(1)} m/s` },
  { key: 'weight', name: 'How heavy it is', from: 0.5, to: 2, say: share },
  { key: 'wobble', name: 'How easily it goes over', from: 0.3, to: 2.2, say: share },
  { key: 'turn', name: 'How sharply it turns', from: 0.6, to: 1.7, say: share },
  { key: 'jump', name: 'A held jump goes up', from: 0.6, to: 2.5, say: (v) => `${(JUMP.held * v).toFixed(1)} m` },
  { key: 'camera', name: 'How far back the eye is', from: 0.6, to: 1.6, say: share },
]
const changed = (f: Feel): Row[] => ROWS.filter((r) => f[r.key] !== FEEL[r.key])
/** Only what differs, for the address: `speed:1.2,turn:0.9`. */
const written = (f: Feel): string => changed(f).map((r) => `${r.key}:${f[r.key]}`).join(',')

export function readFeel(text: string | null): Feel {
  const f = { ...FEEL }
  for (const part of (text ?? '').split(',')) {
    const [key, v] = part.split(':')
    const row = ROWS.find((r) => r.key === key)
    if (row && Number.isFinite(Number(v))) f[row.key] = Math.min(row.to, Math.max(row.from, Number(v)))
  }
  return f
}
/** One line for a person to send. */
const line = (f: Feel): string => `The feel of the cheese: ${changed(f).length
  ? `${changed(f).map((r) => `${r.name.toLowerCase()} ${r.say(f[r.key])} (was ${r.say(FEEL[r.key])})`).join('; ')}; the rest as it is` : 'everything as it is'}. [feel=${written(f)}]`

export function FeelPanel({ feel, set }: { feel: Feel; set: (f: Feel) => void }) {
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const change = (f: Feel): void => {
    setCopied(null)
    set(f)
  }
  const text = line(feel)
  return <section className="world-panel world-feel">
    {ROWS.map((r) => <label key={r.key} data-set={feel[r.key] !== FEEL[r.key] || undefined}>
      <span>{r.name}</span>
      <output>{r.say(feel[r.key])}</output>
      <input type="range" min={r.from} max={r.to} step={0.05} value={feel[r.key]}
        onChange={(e) => change({ ...feel, [r.key]: Number(e.target.value) })} onPointerUp={(e) => e.currentTarget.blur()} />
    </label>)}
    <div className="world-row">
      <button disabled={!changed(feel).length} onClick={(e) => { change({ ...FEEL }); e.currentTarget.blur() }}>Back to how it is</button>
      <button className="world-main" onClick={(e) => {
        void navigator.clipboard.writeText(text).then(() => setCopied('yes'), () => setCopied('no'))
        e.currentTarget.blur()
      }}>{copied === 'yes' ? 'Copied' : 'Copy what I set'}</button>
    </div>
    {copied === 'no' && <input className="world-line" readOnly value={text} onFocus={(e) => e.currentTarget.select()} />}
  </section>
}
