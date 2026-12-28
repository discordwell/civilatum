import { COURSES } from './course'
import { clamp, ease } from './math'
import { create, has } from './state'
import type { State } from './types'

// The rules of the title and the pause, and of the two bugs that live there. While a menu is up the run stands still,
// its ticks too, and only the menu's own clock goes on. Whoever holds the run opens the title and hands the keys in.

/** Ticks: how long CAR GAME (1) is there before the title is, and how long the title stands with nobody at the keys. */
export const OLD = 240
export const IDLE = 180

export const ITEMS = ['resume', 'bottom', 'sound'] as const
export type Item = (typeof ITEMS)[number]

export const openTitle = (s: State) => {
  s.menu = { kind: has(s, 'oldBuildOpens') ? 'oldBuild' : 'title', age: 0, pick: 0 }
}

export function wake(s: State) {
  if (s.menu?.kind !== 'title') return
  s.menu = null
  s.woke = s.tick
}

export const pause = (s: State) => {
  if (!s.menu && !s.goal) s.menu = { kind: 'pause', age: 0, pick: 0 }
}

/** pauseSoftlock: the pause is up, and none of its buttons is any good. */
export const locked = (s: State) => s.menu?.kind === 'pause' && has(s, 'pauseSoftlock')

/** Reporting it is the way out, and it does not come back in this run. */
export function free(s: State) {
  if (locked(s)) s.menu = null
  s.bugs = s.bugs.filter((b) => b !== 'pauseSoftlock')
}

/** The same climb once more. How often he fell, and what he looks like after it, he keeps. */
function fromTheBottom(s: State) {
  const { tick, falls, misses, moments, dents, best, saves, thunkJumps } = s
  Object.assign(s, create(s), { tick, falls, misses, moments, dents, best, saves, thunkJumps, reset: tick })
}

function choose(s: State, item: Item): Item | null {
  if (locked(s)) {
    s.menu!.refused = s.menu!.age
    return null
  }
  if (item === 'resume') s.menu = null
  if (item === 'bottom') fromTheBottom(s)
  return item
}

/** Keys that change something else on the desk: they are not "anything". */
const DEAF = /^(?:Alt|AltGraph|Control|Meta|Shift|CapsLock|Tab|Escape|Dead|Unidentified|F\d+)$/

/**
 * A key goes down, by its KeyboardEvent.key. Returns what was chosen in the pause: the sound is the view's to switch.
 */
export function menuKey(s: State, key: string): Item | null {
  const m = s.menu
  const k = key.length === 1 ? key.toLowerCase() : key
  if (!m) {
    if (k === 'p') pause(s)
    return null
  }
  if (m.kind === 'title' && !DEAF.test(k)) wake(s)
  if (m.kind !== 'pause') return null
  const by = k === 'ArrowDown' || k === 's' ? 1 : k === 'ArrowUp' || k === 'w' ? -1 : 0
  m.pick = (m.pick + by + ITEMS.length) % ITEMS.length
  if (k === 'p') return choose(s, 'resume')
  return k === 'Enter' || k === ' ' ? choose(s, ITEMS[m.pick]) : null
}

/** One tick of a menu. */
export function menuTick(s: State) {
  s.menu!.age++
  if (s.menu!.kind === 'oldBuild' && s.menu!.age >= OLD) s.menu = { kind: 'title', age: 0, pick: 0 }
  return s
}

/**
 * pauseSoftlock opens the pause by itself, over the second gap; also where another bug has laid something over it, and up in
 * the sky when a jump to the moon takes him past it.
 */
export function haunt(s: State) {
  const gap = has(s, 'pauseSoftlock') && !s.fall && COURSES[s.course].gaps[1]
  if (gap && s.x > gap.from) pause(s)
}

// ---------- the title's name, seen and heard: title.tsx draws it, sound.ts plays it ----------

/** Seconds: BIG comes down on CHEESE, the badge is stamped on, and the line that says what to do. */
export const TITLE = { drop: 0.26, lands: 0.56, badge: 0.8, press: 1.15 } as const
/** How often BIG nearly falls. */
const EVERY = 6.4
/** Degrees that BIG leans: always a little, and every now and then so far that one holds one's breath. */
export function sway(at: number) {
  const calm = 1.9 * Math.sin(at * 1.7) + 0.9 * Math.sin(at * 2.9 + 1)
  const t = (at % EVERY) - (EVERY - 1.7)
  const near =
    t < 0
      ? 0
      : 11 * ease(t / 0.55) * (1 - ease((t - 0.75) / 0.3)) +
        3 * Math.sin(t * 13) * ease((t - 0.7) / 0.2) * (1 - ease((t - 1.2) / 0.45))
  return calm * clamp(at / 2) + (Math.floor(at / EVERY) % 2 ? -near : near)
}
