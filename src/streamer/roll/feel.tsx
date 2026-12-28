// The Feel panel of the roll page: the seven things only the owner's hands can decide, each live while he plays, and one
// line of text that says what he set. No row changes its height or its words, so nothing moves under the pointer.
import { useState } from 'react'
import { clamp } from './math'
import { FEEL } from './tuning'
import type { Feel } from './types'

type Amount = { [K in keyof Feel]: Feel[K] extends number ? K : never }[keyof Feel]
interface Slider { key: Amount; name: string; from: number; to: number; step: number; say(v: number): string }
interface Switch { key: 'rolls' | 'crank'; name: string; off: string }

const m = (v: number) => `${v.toFixed(1)} m`
const sec = (v: number) => `${v.toFixed(2)} s`
const share = (v: number) => `${Math.round(v * 100)}%`
// At both ends of each of them the climb can be finished. Slower is easier (state.ts slow); a jump lower than this falls short.
const GROUPS: { title: string; rows: (Slider | Switch)[] }[] = [
  { title: 'Speed', rows: [
    { key: 'speed', name: 'Top speed', from: 2, to: 6.5, step: 0.02, say: (v) => `${v.toFixed(2)} m/s` },
    { key: 'weight', name: 'How heavy it is', from: 0.3, to: 2.5, step: 0.05, say: share },
  ] },
  { title: 'Balance', rows: [
    { key: 'warn', name: 'A wobble warns', from: 0.7, to: 3, step: 0.05, say: sec },
    { key: 'pull', name: 'A and D pull', from: 3.5, to: 13, step: 0.1, say: (v) => v.toFixed(1) },
  ] },
  { title: 'Jump', rows: [
    { key: 'crouch', name: 'Full crouch after', from: 0.15, to: 1.2, step: 0.01, say: sec },
    { key: 'jump', name: 'Full jump goes up', from: 1.6, to: 4, step: 0.1, say: m },
  ] },
  { title: 'W', rows: [{ key: 'rolls', name: 'He rolls by himself, S brakes', off: 'W is held' }] },
  { title: 'Size', rows: [
    // To the right he is bigger: fewer metres in the picture.
    { key: 'size', name: 'How big he is', from: 16, to: 6, step: 0.1, say: (v) => share(FEEL.size / v) },
  ] },
  { title: 'Falls', rows: [
    { key: 'cost', name: 'Long falls cost', from: 0.1, to: 1.5, step: 0.05, say: share },
  ] },
  { title: 'Music', rows: [{ key: 'crank', name: 'The wheel cranks the music', off: 'The music keeps its own pace' }] },
]
const ROWS = GROUPS.flatMap((g) => g.rows)
const changed = (f: Feel) => ROWS.filter((r) => f[r.key] !== FEEL[r.key])

/** Only what differs from the numbers as they are: `speed:4.2,rolls:1` for the address. */
export const written = (f: Feel) => changed(f).map((r) => `${r.key}:${Number(f[r.key])}`).join(',')
export function read(text: string | null): Feel {
  const f = { ...FEEL }
  for (const part of (text ?? '').split(',')) {
    const [key, v] = part.split(':')
    const row = ROWS.find((r) => r.key === key)
    if (!row || !Number.isFinite(Number(v))) continue
    if ('say' in row) f[row.key] = clamp(Number(v), Math.min(row.from, row.to), Math.max(row.from, row.to))
    else f[row.key] = v === '1'
  }
  return f
}
/** One line for a person to send. */
function line(f: Feel) {
  const set = changed(f).map((r) =>
    'say' in r ? `${r.name} ${r.say(f[r.key])} (was ${r.say(FEEL[r.key])})` : f[r.key] ? r.name : r.off)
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
      {GROUPS.map((g, i) => (
        <fieldset key={g.title}>
          <legend><b>{i + 1}</b> {g.title}</legend>
          {g.rows.map((r) => {
            const mark = feel[r.key] === FEEL[r.key] ? '' : ' roll-set'
            return 'say' in r ? (
              <label key={r.key} className={`roll-slide${mark}`}>
                <span>{r.name}</span>
                {/* A range runs up only; how big he is runs down in metres. */}
                <input type="range" min={0} max={Math.round(Math.abs(r.to - r.from) / r.step)} step={1}
                  value={Math.round(Math.abs(feel[r.key] - r.from) / r.step)}
                  onChange={(e) => {
                    const v = Number((r.from + Math.sign(r.to - r.from) * Number(e.target.value) * r.step).toFixed(3))
                    change({ [r.key]: v })
                  }}
                  onPointerUp={(e) => e.currentTarget.blur()} />
                <output>{r.say(feel[r.key])}</output>
              </label>
            ) : (
              <label key={r.key} className={`roll-switch${mark}`}>
                <input type="checkbox" checked={feel[r.key]} onChange={(e) => {
                  change({ [r.key]: e.target.checked })
                  e.target.blur()
                }} />
                <span>{r.name}</span>
              </label>
            )
          })}
        </fieldset>
      ))}
      <div className="roll-row">
        <button disabled={changed(feel).length === 0} onClick={(e) => { change(FEEL); e.currentTarget.blur() }}>Back to how it is</button>
        <button className="roll-main" onClick={(e) => { copy(); e.currentTarget.blur() }}>{copied === 'yes' ? 'Copied' : 'Copy what I set'}</button>
      </div>
      {copied === 'no' && <input className="roll-line" readOnly value={text} onFocus={(e) => e.currentTarget.select()} />}
    </section>
  )
}
