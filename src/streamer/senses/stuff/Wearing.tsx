// What he wears, in the drawing of his face: a group for everything that goes with his head, one for his shoulders and one for
// what stands before him. React draws a thing once; the face's own frame loop moves it (Dresser).
import { memo } from 'react'
import type { Painted } from '../vtuber/kit'
import { SCALE, onOf, seat, type On } from './seats'
import { THINGS } from './things'
import { horseAt } from './walk'
import type { Act, Moment, StuffId } from './types'

/** What the things he wears move by now. */
export interface Worn {
  acts: Partial<Record<StuffId, Act | null>>
  interest: number
  talking: number
  look: [number, number]
  words: string
  /** He himself, in a VTuber's units: how far his hat lifts him, and where a blow has thrown him. */
  lift: number
  jolt: number
}
export const AT_REST: Worn = { acts: {}, interest: 0.5, talking: 0, look: [0, 0], words: '', lift: 0, jolt: 0 }

/** From the cartoon face's units to a VTuber's (XqcFace CUT, Vtuber CUT). */
export const CARTOON = 'translate(24 -22) scale(.5647) translate(-30 30)'

const LAYERS: readonly On[] = ['body', 'head', 'desk', 'over']

type Props = { who: string; ids: readonly StuffId[]; id: (name: string) => string; units?: string; flip?: boolean; room?: boolean }

export const Wearing = memo(function Wearing({ who, ids, id, units, flip = false, room = false }: Props) {
  const group = (on: On | null) =>
    ids
      .filter((x) => (on === null ? THINGS[x].Over : onOf(x, ids) === on))
      .map((x, i) => {
        const { Drawing, Over } = THINGS[x]
        const [fx, fy] = seat(x, who, ids, flip)
        const k = SCALE[x] ?? 1
        const at = `translate(${fx} ${fy}) scale(${flip && x !== 'sign' ? -k : k} ${k})`
        const own = `${id('w')}${x}${x === 'horse' ? i : ''}-`
        const names = { id: (n: string) => own + n, url: (n: string) => `url(#${own}${n})` }
        return (
          <g key={own} transform={at} data-who={who} data-flip={flip || undefined}>
            {/* The horse is moved by this one: it comes by, and has no seat. */}
            <g>
              <g data-thing={x}>
                {on === null ? Over && <Over {...names} room={room} /> : <Drawing {...names} />}
              </g>
            </g>
          </g>
        )
      })
  const drawn = (on: On | null) => (units ? <g transform={units}>{group(on)}</g> : group(on))
  return (
    <>
      {LAYERS.map((on) => (
        // The performer's own parts of these names move them (paintFace).
        <g key={on} data-part={on === 'desk' ? undefined : 'who'}>
          <g data-part={on === 'desk' || on === 'over' ? undefined : on}>{drawn(on)}</g>
        </g>
      ))}
      {drawn(null)}
    </>
  )
}, (a, b) => a.who === b.who && a.units === b.units && a.flip === b.flip && a.room === b.room && a.ids.join() === b.ids.join())

/** The parts of a drawing that are not of a thing worn on it. */
export const ownParts = (root: Element): Element[] =>
  [...root.querySelectorAll('[data-part]')].filter((el) => el.closest('[data-thing]') === null)

/** A propeller stands still over a dead stream and hums over a full one. */
const turnsPerSec = (interest: number): number => Math.max(0, interest - 0.12) ** 1.5 * 9

/** Moves what is worn in `root`: called once a frame, it writes the attributes that changed. */
export function dresser(root: Element): (w: Worn, t: number, live: number) => void {
  let horses = 0
  const things = [...root.querySelectorAll('[data-thing]')].map((el) => {
    const parts = new Map<string, Element[]>()
    for (const p of el.querySelectorAll('[data-part]')) {
      const name = p.getAttribute('data-part')!
      parts.set(name, [...(parts.get(name) ?? []), p])
    }
    parts.set('whole', [el])
    parts.set('way', [el.parentElement!])
    const seated = el.closest('[data-who]')!
    const who = seated.getAttribute('data-who')!
    const flip = seated.hasAttribute('data-flip') ? -1 : 1
    const thing = THINGS[el.getAttribute('data-thing') as StuffId]
    return { flip, thing, nth: thing.id === 'horse' ? horses++ : 0, who, parts, shown: new Map<string, string>() }
  })
  let turns = 0
  let was = 0
  return (w, t, live) => {
    turns += Math.min(0.1, Math.max(0, t - was)) * turnsPerSec(w.interest) * live
    was = t
    for (const { thing, nth, parts, shown, who, flip } of things) {
      let act = w.acts[thing.id] ?? null
      if (thing.id === 'horse') {
        const at = act?.kind === 'walk' ? horseAt(who, act.age, things.some((x) => x.thing.id === 'hat'), nth) : null
        write({ way: at ? { transform: at.transform, visibility: 'visible' } : { visibility: 'hidden' } }, parts, shown)
        if (!at) continue
        act = { ...act!, kind: at.kind, age: at.age }
      }
      const m: Moment = { t, live, act, interest: w.interest, turns, talking: w.talking, look: [w.look[0] * flip, w.look[1]], words: w.words }
      write(thing.paint(m), parts, shown)
    }
  }
}

function write(next: Painted, parts: Map<string, Element[]>, shown: Map<string, string>): void {
  for (const [part, attrs] of Object.entries(next)) {
    const to = parts.get(part)
    if (!to) continue
    for (const [k, v] of Object.entries(attrs)) {
      const key = `${part} ${k}`
      if (shown.get(key) === v) continue
      shown.set(key, v)
      for (const el of to) if (k === 'text') el.textContent = v
      else el.setAttribute(k, v)
    }
  }
}
