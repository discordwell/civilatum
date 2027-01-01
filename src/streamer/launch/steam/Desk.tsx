import { LEFT, NEW_BUILD, OLD_BUILDS, SLOP } from '../../content/steam'
import { memo } from 'react'
import { smooth } from '../../deadwatch/ending/mesh'
import { out, progress } from '../../builds/titles/frame'
import { fmtInt } from '../../ui/format'
import { launch, WAITS, type Button } from '../timing'
import { FOUND } from './found'
import { Kettle, Pointer } from './Marks'

// The sober side of the shop: where those who sell there hand in what they have made. First the file, then the check, then the button.

const STEPS = ['Upload', 'Slop check', 'Release'] as const

export function Head({ name, step }: { name: string; step: number }) {
  return <header className="st-head">
    <Kettle className="st-mark"/><b>Steam</b>
    <ol>{STEPS.map((s, i) => <li key={s} data-is={i < step ? 'done' : i === step ? 'now' : undefined}>{s}</li>)}</ol>
    <span className="st-who">{name}</span>
  </header>
}

/** It is quick, it gets slower, and it stops where all of them stop. */
function loaded(t: number): number {
  const u = progress(t, launch.upload + 0.15, launch.stuck - launch.upload - 0.15)
  return Math.floor(97 * (u < 0.45 ? u * 1.6 : u < 0.6 ? 0.72 : 0.72 + 0.28 * out((u - 0.6) / 0.4)))
}
/** `hung`: for how many seconds it has hung there. */
export function Upload({ t, hung = 0 }: { t: number; hung?: number }) {
  const at = loaded(t)
  return <main className="st-upload">
    <h1>New build</h1>
    <strong>{at}<small>%</small></strong>
    <b className="st-file">{NEW_BUILD}</b>
    <div className="st-bar"><i style={{ transform: `scaleX(${at / 100})` }}/></div>
    <p>{at < 97 ? 'Uploading' : LEFT[Math.floor(hung / 1.7) % LEFT.length]}</p>
    <table>
      <thead><tr><th>Earlier builds</th><th>Uploaded</th></tr></thead>
      <tbody>{OLD_BUILDS.map(([file, ago]) => <tr key={file}><td>{file}</td><td>{ago}</td></tr>)}</tbody>
    </table>
  </main>
}

const ROW = 46
const rows = [...SLOP.first, ...Array.from({ length: 74 }, (_, i) => SLOP.more[(i * 7) % SLOP.more.length]!), SLOP.greg, ...SLOP.after]
const GREG = rows.length - 1 - SLOP.after.length
/** Which row of the list is the lowest one now. */
function lowest(t: number): number {
  const one = FOUND.filter((f) => t >= f).length
  const u = progress(t, FOUND.at(-1)!, launch.greg - FOUND.at(-1)!)
  return u <= 0 ? one : FOUND.length + (rows.length - FOUND.length) * (1 - (1 - u) ** 2.2)
}
const foundBy = (t: number): number => {
  const one = FOUND.filter((f) => t >= f).length
  const u = progress(t, FOUND.at(-1)!, launch.greg - 0.1 - FOUND.at(-1)!)
  return u <= 0 ? one : u >= 1 ? SLOP.found : Math.floor(FOUND.length * (SLOP.found / FOUND.length) ** (u ** 0.7))
}
const SEEN_ROWS = 9
/** All of its rows are there from the beginning, and only so many are seen: none is ever put in or taken out (Shop.tsx `Reviews` says why). */
const List = memo(function List({ greg, spared }: { greg: boolean; spared: boolean }) {
  return <>{rows.map((file, n) => <li key={n} style={{ top: n * ROW }} data-greg={(n === GREG && greg) || undefined} data-spared={(n === GREG && spared) || undefined}><i/>{file}</li>)}</>
})
/** How many are left of them: it goes as they go (timing.ts `goesAt`), and with the mountain the last. */
function leftAt(t: number): number {
  const from = launch.take + 0.75, u = progress(t, launch.take + 1.7, launch.gone - launch.take - 1.7), all = SLOP.found - 1
  if (t < launch.take + 1.7) return all - (t < from ? 0 : t < launch.take + 1.2 ? 1 : 3)
  // Of the mountain itself a good part is left when it begins to sink: the number goes down with it.
  return Math.max(0, Math.round((all - 3) * (1 - 0.68 * ((81 ** u - 1) / 80) - 0.32 * smooth(progress(t, launch.gone + 0.1, launch.sunk - launch.gone - 0.1)))))
}
export function Left({ t }: { t: number }) {
  if (t < launch.take + 0.75 || t > launch.opens) return null
  const n = leftAt(t)
  return <div className="st-left" style={{ opacity: Math.min(1, (t - launch.take - 1.1) * 5) * (1 - progress(t, launch.opens - 0.4, 0.3)) }}><strong>{fmtInt(n)}</strong></div>
}

export function Check({ t, asks, waited, onPress }: { t: number; asks: Button | null; waited: number; onPress?: () => void }) {
  const low = lowest(t), pressed = t > launch.take, spared = t >= launch.unticks
  // The check's own list is slop too: it goes first, from the bottom up.
  const seen = low - (pressed ? Math.ceil(SEEN_ROWS * progress(t, launch.take + 0.2, 0.55)) : 0)
  return <main className="st-check">
    <div className="st-found" style={{ opacity: 1 - progress(t, launch.take + 0.55, 0.2) }}><strong>{fmtInt(spared ? SLOP.found - 1 : foundBy(t))}</strong><span>pieces of slop found</span></div>
    <div className="st-list"><ul style={{ transform: `translateY(${Math.min(0, SEEN_ROWS - low) * ROW}px)`, height: rows.length * ROW, clipPath: `inset(0 -44px ${(rows.length - seen) * ROW}px -24px)` }}>
      <List greg={t >= launch.greg - 0.05} spared={spared}/>
    </ul></div>
    {t >= launch.asks && !(pressed && t > launch.take + 0.5) && <Press on={asks === 'take'} waited={waited} down={pressed} onPress={onPress}>Take it out</Press>}
  </main>
}

/** The button that is his to press; while it waits its edge runs round, and then it goes by itself. */
export function Press({ on, waited, down, onPress, children }: { on: boolean; waited: number; down?: boolean; onPress?: () => void; children: string }) {
  return <button className="st-press" data-down={down || undefined} disabled={!on} onClick={onPress} tabIndex={-1}>
    <i style={{ transform: `scaleX(${waited / WAITS})` }}/>
    <span>{children}</span><kbd>Enter</kbd>
  </button>
}

/** Where the arrow is while Greg is spared: from below the list to his tick, and on to the button. */
export function Arrow({ t }: { t: number }) {
  if (t < launch.greg + 0.15 || t > launch.take + 0.4) return null
  const to = progress(t, launch.greg + 0.2, launch.unticks - launch.greg - 0.3), on = to * to * (3 - 2 * to)
  const away = out(progress(t, launch.unticks + 0.35, 0.5))
  const click = 1 - 0.16 * Math.max(0, 1 - Math.abs(t - launch.unticks) / 0.09)
  const x = 420 - 344 * on + 210 * away, y = 868 - 304 * on + 236 * away
  return <Pointer className="st-arrow" style={{ transform: `translate(${x}px, ${y}px) scale(${click})` }}/>
}

export function Ready({ t, asks, waited, onPress }: { t: number; asks: Button | null; waited: number; onPress?: () => void }) {
  return <main className="st-ready">
    <h1>Big Cheese</h1>
    <dl><div><dt>Slop</dt><dd>0</dd></div><div><dt>Oxen</dt><dd>1</dd></div></dl>
    <Press on={asks === 'release'} waited={waited} down={t > launch.release} onPress={onPress}>Release</Press>
  </main>
}
