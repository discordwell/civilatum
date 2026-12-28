// The Feel panel of the roll page: the seven things only the owner's hands can decide, each live while he plays, and one
// line of text that says what he set.
import { useState } from 'react'
import { FEEL } from './tuning'
import type { Feel } from './types'

type Amount = { [K in keyof Feel]: Feel[K] extends number ? K : never }[keyof Feel]
interface Slider { key: Amount; name: string; from: number; to: number; step: number; say(v: number): string }
interface Switch { key: 'rolls' | 'crank'; name: string; on: string; off: string }

const m = (v: number) => `${v.toFixed(1)} m`
const sec = (v: number) => `${v.toFixed(2)} s`
const share = (v: number) => `${Math.round(v * 100)}%`
const GROUPS: { title: string; rows: (Slider | Switch)[] }[] = [
  { title: '1. Speed', rows: [
    { key: 'speed', name: 'Top speed', from: 2.5, to: 6.5, step: 0.02, say: (v) => `${v.toFixed(2)} m/s` },
    { key: 'weight', name: 'Heavy to start and stop', from: 0.3, to: 2.5, step: 0.05, say: share },
  ] },
  { title: '2. The wobble', rows: [
    { key: 'warn', name: 'It warns for', from: 0.5, to: 3, step: 0.05, say: sec },
    { key: 'pull', name: 'A and D pull', from: 3.5, to: 13, step: 0.1, say: (v) => v.toFixed(1) },
  ] },
  { title: '3. The jump', rows: [
    { key: 'crouch', name: 'Full crouch after', from: 0.15, to: 1.2, step: 0.01, say: sec },
    { key: 'jump', name: 'A full jump goes up', from: 1.4, to: 4, step: 0.1, say: m },
  ] },
  { title: '4. W', rows: [{ key: 'rolls', name: 'W', off: 'is held', on: 'is not needed: he rolls by himself, S brakes' }] },
  { title: '5. How big he is', rows: [
    // To the right he is bigger: fewer metres in the picture.
    { key: 'size', name: 'Bigger', from: 16, to: 6, step: 0.1, say: (v) => `${m(v)} of picture` },
  ] },
  { title: '6. The long falls', rows: [
    { key: 'cost', name: 'What the drop and the well cost', from: 0.1, to: 1.5, step: 0.05, say: share },
  ] },
  { title: '7. The music', rows: [{ key: 'crank', name: 'Music', off: 'keeps its own pace', on: 'is cranked by the wheel' }] },
]
const ROWS = GROUPS.flatMap((g) => g.rows)

/** Only what differs from the numbers as they are: `speed:4.2,rolls:1` for the address. */
export const written = (f: Feel) =>
  ROWS.filter((r) => f[r.key] !== FEEL[r.key]).map((r) => `${r.key}:${Number(f[r.key])}`).join(',')
export function read(text: string | null): Feel {
  const f = { ...FEEL }
  for (const part of (text ?? '').split(',')) {
    const [key, v] = part.split(':')
    const row = ROWS.find((r) => r.key === key)
    if (!row || !Number.isFinite(Number(v))) continue
    if ('say' in row) f[row.key] = Number(v)
    else f[row.key] = v === '1'
  }
  return f
}
/** One line for a person to send. */
function line(f: Feel) {
  const set = ROWS.filter((r) => f[r.key] !== FEEL[r.key]).map((r) =>
    'say' in r ? `${r.name.toLowerCase()} ${r.say(f[r.key])} (was ${r.say(FEEL[r.key])})` : `${r.name} ${f[r.key] ? r.on : r.off}`)
  return `Big Cheese feel: ${set.length ? `${set.join('; ')}; the rest as it is` : 'everything as it is'}. [${written(f)}]`
}

export function FeelPanel({ feel, set }: { feel: Feel; set: (f: Feel) => void }) {
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const change = (part: Partial<Feel>) => {
    setCopied(null)
    set({ ...feel, ...part })
  }
  const text = line(feel)
  const copy = () => void navigator.clipboard.writeText(text).then(() => setCopied('yes'), () => setCopied('no'))
  return (
    <section className="roll-feel">
      <h2>Feel</h2>
      {GROUPS.map((g) => (
        <fieldset key={g.title}>
          <legend>{g.title}</legend>
          {g.rows.map((r) => 'say' in r ? (
            <label key={r.key} className={feel[r.key] === FEEL[r.key] ? '' : 'roll-set'}>
              <span>{r.name}</span>
              <output>{r.say(feel[r.key])}</output>
              {/* A range runs up only; "bigger" runs down in metres. */}
              <input type="range" min={0} max={Math.round(Math.abs(r.to - r.from) / r.step)} step={1}
                value={Math.round(Math.abs(feel[r.key] - r.from) / r.step)}
                onChange={(e) => {
                  const v = Number((r.from + Math.sign(r.to - r.from) * Number(e.target.value) * r.step).toFixed(3))
                  change({ [r.key]: v })
                }}
                onPointerUp={(e) => e.currentTarget.blur()} />
            </label>
          ) : (
            <label key={r.key} className={`roll-switch ${feel[r.key] === FEEL[r.key] ? '' : 'roll-set'}`}>
              <input type="checkbox" checked={feel[r.key]} onChange={(e) => {
                change({ [r.key]: e.target.checked })
                e.target.blur()
              }} />
              <span>{r.name} {feel[r.key] ? r.on : r.off}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div className="roll-row">
        <button onClick={(e) => { change(FEEL); e.currentTarget.blur() }}>Back to how it is</button>
        <button className="roll-main" onClick={(e) => { copy(); e.currentTarget.blur() }}>{copied === 'yes' ? 'Copied' : 'Copy what I set'}</button>
      </div>
      {copied === 'no' && <input className="roll-line" readOnly value={text} onFocus={(e) => e.currentTarget.select()} />}
    </section>
  )
}
