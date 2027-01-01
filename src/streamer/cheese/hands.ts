import { setHands, setLabels } from '../world/hands'
import type { Input, Shot, State } from '../world/types'

// Every pair of hands: keys, a gamepad, fingers. Whichever moved last are the ones he is in, and every hint on the page turns to them (world/hands.tsx).

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)

/** A pad's stick, from -1 to 1 to the right and up. How far it is pushed is how fast he goes, and how far aside how far he leans; pushed aside alone he goes too, for a wheel that
 * stands cannot turn. Pulled back it brakes. `trigger`: something else says how fast. */
export function stick(x: number, y: number, trigger = false): { drive: number; lean: number } {
  // It never rests quite in its middle, nor goes quite straight.
  if (Math.hypot(x, y) < DEAD) return { drive: 0, lean: 0 }
  return { lean: Math.sign(x) * clamp((Math.abs(x) - SLACK) / (0.94 - SLACK)) ** 1.15, drive: trigger ? 0 : driven(x, y) }
}
const DEAD = 0.16, SLACK = 0.14
function driven(x: number, y: number): number {
  const far = Math.hypot(x, y)
  return far < DEAD ? 0 : y < -0.25 && -y > Math.abs(x) * 0.8 ? -clamp((-y - 0.2) / 0.5) : clamp((far - 0.1) / 0.7)
}

/** CSS pixels a thumb goes until it is pushed all the way; and from there on beside the middle one is on an arrow. */
const REACH = 58, ARROW = 28
/** So many beside the middle a thumb counts: it is laid down where one wants it, and whoever points a little to the left means a little to the left. Eight of them had counted for nothing, and the road turned him to the
 * right meanwhile (a stranger on a phone, 2026-12-31). From there on twice as far is twice as much. */
const COUNTS = 2.5, ALL = 55
/** A thumb on the glass, so many pixels to the right of the middle of its stick and below it. */
export const thumbed = (dx: number, dy: number): { drive: number; lean: number } =>
  ({ lean: Math.sign(dx) * clamp((Math.abs(dx) - COUNTS) / (ALL - COUNTS)), drive: driven(dx / REACH, -dy / REACH) })
/**
 * A finger comes down so far to the right and below the middle of the stick that shows itself: where the middle is for it, from there. On the arrow it is asked to press it has pushed that one already; anywhere else the
 * stick is under it, for a thumb that means straight on goes straight on: 39 pixels beside the middle it had taken him off the road in four seconds (2026-12-31).
 */
export function middle(asks: Asks, dx: number, dy: number): { x: number; y: number } {
  if (asks === 'go' && Math.abs(dx) < ARROW && dy < -ARROW && dy > -REACH * 1.6) return { x: 0, y: -dy }
  if (asks === 'lean' && Math.abs(dy) < ARROW && Math.abs(dx) > ARROW && Math.abs(dx) < REACH * 1.6) return { x: -dx, y: 0 }
  return { x: 0, y: 0 }
}
const CODES = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyE: 'E' } as const
/** Keys a page would scroll with, or leave. */
const OURS = /^(?:Arrow|Space|Tab|Key[WASDE]$)/
/** What a finger may press instead of him. */
const UI = 'button, a, input, [role=dialog], [data-press]'

export interface Wants {
  /** A key went down, or what does the same: by its KeyboardEvent.key. */
  press(key: string): void
  pause(): void
  clip(): void
  /** While a window is open the hands are in that, and not on him. */
  open(): boolean
  /** The stick is under the right thumb. */
  left(): boolean
  /** Nobody has him yet: then a finger is the stick wherever it comes down. */
  free(): boolean
  /** The first finger of all steers, and on that side: whoever holds the thing in his right hand has the stick there, and needs no switch for it. */
  hand?(right: boolean): void
}
/** What whoever plays has still to find out, one thing at a time. */
export type Asks = 'go' | 'lean' | 'jump'
interface Finger { does: 'steer' | 'jump'; x: number; y: number; dx: number; dy: number; /** It came down while nobody had him, and has only tapped so far. */ first?: boolean }
/** Those that were down as somebody else's hands were taken off: he has begun anew under them, and nobody lifts a thumb for that (a stranger steered nothing for two seconds, 2026-12-31). */
let still = new Map<number, Finger>()
/** While they are in nobody's hands one may lift all the same. */
const lifts = (e: PointerEvent): void => void still.delete(e.pointerId)
const between = (on: boolean): void => { for (const name of ['pointerup', 'pointercancel'] as const) on ? window.addEventListener(name, lifts) : window.removeEventListener(name, lifts) }

export interface HandsOn {
  /** Once a picture. */
  read(): Input
  /** What the fingers are to try next: their own stick shows it, under the thumb or where a thumb would lie, and is a stick there too. Null: nothing. */
  ask(what: Asks | null): void
  shake(s: State): void
  squeak(): void
  off(): void
}
export function handsOn(el: HTMLElement, wants: Wants): HandsOn {
  const held = new Set<string>()
  const fingers = still
  between(false)
  still = new Map()
  let squeaks = 0

  // ---- keys
  const down = (e: KeyboardEvent): void => {
    // A Mac tells nothing of a letter that is let go while Cmd is down: a picture of the screen, and he rolled on for good (2026-12-31). What is still held says so again and again, and counts as soon as Cmd is up.
    if (e.key === 'Meta') held.clear()
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (wants.open() && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab')) {
      // A button that has the focus is pressed by them. After a click beside the window none has it, and then they go on, as they do when it opens.
      if (e.code !== 'Tab' && !e.repeat && document.activeElement === document.body) wants.press('Enter')
      return
    }
    if (OURS.test(e.code)) e.preventDefault()
    // Down before the page listened, or before it began anew: it counts as held, but presses nothing.
    if (e.repeat) return void held.add(e.code)
    setHands('keys')
    held.add(e.code)
    if (e.code === 'Escape' || e.code === 'KeyP') return e.code === 'Escape' ? wants.press('Escape') : wants.pause()
    if (e.code === 'KeyC' && !wants.open()) return wants.clip()
    wants.press(e.key)
  }
  const up = (e: KeyboardEvent): void => void held.delete(e.code)
  const letGo = (): void => {
    held.clear()
    for (const id of [...fingers.keys()]) lift(id)
  }
  void labels()
  // Until something is pressed: a phone has fingers.
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) setHands('fingers')

  // ---- fingers
  const ring = document.createElement('div'), knob = document.createElement('i'), hold = document.createElement('div')
  ring.className = 'thumb'
  hold.className = 'thumb thumb-jump'
  const arrows = (...ways: number[]): string => `<svg viewBox="-58 -58 116 116">${ways.map((a) => `<path d="M-11 -51L0 -66L11 -51Z" transform="rotate(${a})" />`).join('')}</svg>`
  ring.innerHTML = `${arrows(0, 90, -90)}<svg class="thumb-much" viewBox="-58 -58 116 116">${`<path pathLength="1" d="M0 -88A88 88 0 0 1 88 0" />`.repeat(2)}</svg>`
  hold.innerHTML = arrows(0)
  ring.append(knob)
  hold.append(document.createElement('i'))
  el.append(ring, hold)
  const show = (it: HTMLElement, f: Finger | null): void => {
    it.dataset.on = String(!!f)
    if (f) it.style.transform = `translate(${f.x}px, ${f.y}px)`
  }
  const ask = (what: Asks | null): void => {
    if (ring.dataset.asks === (what ?? '')) return
    for (const it of [ring, hold]) it.dataset.asks = what ?? ''
  }
  ask(null)
  /** A finger that comes down on what it is shown takes hold of that, and not of something of its own beside it: then what one sees there is true. */
  const shown = (does: Finger['does'], x: number, y: number, box: DOMRect): { x: number; y: number } | null => {
    const it = does === 'steer' ? ring : hold, asks = it.dataset.asks as Asks | ''
    if (!asks || (asks === 'jump') !== (does === 'jump')) return null
    const at = it.getBoundingClientRect(), [mx, my] = [at.x + at.width / 2 - box.x, at.y + at.height / 2 - box.y]
    if (does === 'jump') return Math.hypot(x - mx, y - my) < REACH * 1.4 ? { x: mx, y: my } : null
    const to = middle(asks, x - mx, y - my)
    return { x: x + to.x, y: y + to.y }
  }
  const lift = (id: number): void => {
    const f = fingers.get(id)
    if (!f) return
    fingers.delete(id)
    show(f.does === 'steer' ? ring : hold, null)
  }
  const touch = (e: PointerEvent): void => {
    if ((e.target as Element).closest?.(UI) || wants.open()) return
    e.preventDefault()
    if (e.pointerType !== 'mouse') setHands('fingers')
    const box = el.getBoundingClientRect()
    const x = e.clientX - box.left, y = e.clientY - box.top
    const free = wants.free()
    const does = free || x < box.width / 2 !== wants.left() ? 'steer' : 'jump'
    if ([...fingers.values()].some((f) => f.does === does)) return
    const f: Finger = { does, ...(shown(does, x, y, box) ?? { x, y }), dx: 0, dy: 0, first: free }
    fingers.set(e.pointerId, f)
    if (does === 'steer') push(f, x, y)
    show(does === 'steer' ? ring : hold, f)
    if (does === 'jump' || free) wants.press(' ')
  }
  const drag = (e: PointerEvent): void => {
    const f = fingers.get(e.pointerId)
    if (f?.does !== 'steer') return
    const box = el.getBoundingClientRect()
    // A tap wakes him and says nothing; a thumb that pushes does.
    if (f.first && Math.hypot(e.clientX - box.left - f.x, e.clientY - box.top - f.y) > ARROW / 2) {
      f.first = false
      wants.hand?.(f.x > box.width / 2)
    }
    push(f, e.clientX - box.left, e.clientY - box.top)
  }
  /** The thumb is at (x, y) now. */
  const push = (f: Finger, x: number, y: number): void => {
    let [dx, dy] = [x - f.x, y - f.y]
    const far = Math.hypot(dx, dy)
    // It comes along with a thumb that goes too far, so that the way back is never long.
    if (far > REACH) {
      const k = 1 - REACH / far
      f.x += dx * k
      f.y += dy * k
      ;[dx, dy] = [x - f.x, y - f.y]
      show(ring, f)
    }
    ;[f.dx, f.dy] = [dx, dy]
    knob.style.transform = `translate(${dx}px, ${dy}px)`
    // How much of a hand that is, over the thumb where it hides nothing, to the side it points to: a little, more, half, and all of it, with which he goes over in the end.
    const { lean } = thumbed(dx, dy)
    ring.style.setProperty('--much', String(Math.abs(lean)))
    ring.dataset.side = lean < 0 ? 'left' : 'right'
    ring.dataset.all = String(Math.abs(lean) > 0.95)
  }
  for (const f of fingers.values()) {
    show(f.does === 'steer' ? ring : hold, f)
    if (f.does === 'steer') push(f, f.x + f.dx, f.y + f.dy)
  }
  const end = (e: PointerEvent): void => lift(e.pointerId)
  const never = (e: Event): void => { if (!(e.target as Element).closest?.(UI)) e.preventDefault() }

  // ---- a gamepad
  let was: boolean[] = []
  let triggers = false
  const pad = (): Input | null => {
    let g: Gamepad | null = null
    for (const p of pads()) if (p?.connected && (!g || p.mapping === 'standard')) g = p
    if (!g) return null
    const now = g.buttons.map((b) => b.pressed || b.value > 0.4)
    const own = wants.left() && !wants.open() ? 2 : 0
    const [x, y] = [g.axes[own] ?? 0, -(g.axes[own + 1] ?? 0)]
    const fresh = (i: number): boolean => !!now[i] && !was[i]
    if (now.some((on, i) => on && !was[i]) || Math.hypot(x, y) > 0.4) setHands('pad')
    const flick = flicked(x, y)
    if (fresh(9)) wants.pause()
    else if (wants.open()) {
      const go = CROSS.find(([i]) => fresh(i))?.[1] ?? flick
      if (go) move(go)
      if (fresh(0)) (document.activeElement as HTMLElement | null)?.click?.()
      if (fresh(1)) wants.press('Escape')
    } else {
      if (fresh(0)) wants.press(' ')
      if (fresh(1)) wants.press('Escape')
      if (fresh(3)) wants.clip()
      if (fresh(12)) wants.press('w')
      if (fresh(8)) wants.press('l')
    }
    was = now
    if (wants.open()) return {}
    const pull = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0)
    if (Math.abs(pull) > 0.1) triggers = true
    else if (y > 0.3 && y > Math.abs(x)) triggers = false
    const s = stick(x, y, triggers)
    const cross = { drive: Number(now[12] ?? 0) - Number(now[13] ?? 0), lean: Number(now[15] ?? 0) - Number(now[14] ?? 0) }
    return { drive: cross.drive || pull || s.drive, lean: cross.lean || s.lean, jump: now[0] || now[5], squeak: now[2] || now[4] }
  }
  // The stick as one of the four ways, when it has just been pushed there. It is watched while he rides too: whoever opens the window has it pushed forward still, and that is no
  // step to the next button.
  let aimed: Way | null = null
  const flicked = (x: number, y: number): Way | null => {
    const far = Math.max(Math.abs(x), Math.abs(y))
    const way = far < 0.6 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? RIGHT : LEFT) : y > 0 ? UP : DOWN
    if (way === aimed || (way && far < 0.7)) return null
    aimed = way
    return way
  }
  /** To the nearest thing that way which one can press in the open window; the first time to where it begins. */
  const move = ([dx, dy]: Way): void => {
    const all = [...el.querySelectorAll<HTMLElement>('[role=dialog] :is(button, a):not(:disabled, [aria-disabled=true], [aria-label=Close])')].filter((b) => b.offsetParent)
    const middle = (b: Element): [number, number] => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }
    const now = all.find((b) => b === document.activeElement)
    if (!now) return (all.find((b) => b.closest('footer')) ?? all[0])?.focus()
    const [x, y] = middle(now)
    let [best, least]: [HTMLElement | null, number] = [null, Infinity]
    for (const b of all) {
      const [u, v] = middle(b), along = (u - x) * dx + (v - y) * dy, aside = Math.abs((u - x) * dy) + Math.abs((v - y) * dx)
      if (along > 6 && along + 2 * aside < least) [best, least] = [b, along + 2 * aside]
    }
    best?.focus()
  }

  // ---- it shakes
  let felt = -1
  const shake = (s: State): void => {
    if (felt < 0 || felt > s.tick) felt = s.tick
    let [strong, weak, long] = [0, 0, 0]
    for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick > felt; i--) {
      const { kind, power } = s.moments[i]!
      const [a, b, ms] = SHAKES[kind] ?? [0, 0, 0]
      const k = clamp(power, 0.25)
      ;[strong, weak, long] = [Math.max(strong, a * k), Math.max(weak, b * k), Math.max(long, ms)]
    }
    felt = s.tick
    if (!long) return
    for (const p of pads()) {
      try {
        void p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: long, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) }).catch(() => {})
      } catch {
        // It does not shake.
      }
    }
  }

  const own: [EventTarget, string, EventListener][] = [
    [window, 'keydown', down as EventListener], [window, 'keyup', up as EventListener], [window, 'blur', letGo], [document, 'visibilitychange', letGo], [el, 'pointerdown', touch as EventListener],
    [window, 'pointermove', drag as EventListener], [window, 'pointerup', end as EventListener], [window, 'pointercancel', end as EventListener],
    [el, 'contextmenu', never], [el, 'touchstart', never], [document, 'gesturestart', never], [el, 'dragstart', never],
  ]
  for (const [on, name, f] of own) on.addEventListener(name, f, { passive: false })
  return {
    read() {
      const on = (a: string, b: string): number => Number(held.has(a) || held.has(b))
      const i: Input = { drive: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), lean: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), jump: held.has('Space'), squeak: held.has('KeyE') || squeaks-- > 0 }
      squeaks = Math.max(0, squeaks)
      for (const f of fingers.values()) {
        if (f.does === 'jump') i.jump = true
        else Object.assign(i, thumbed(f.dx, f.dy))
      }
      const p = pad()
      return p ? { drive: i.drive || p.drive, lean: i.lean || p.lean, jump: i.jump || p.jump, squeak: i.squeak || p.squeak } : i
    },
    ask,
    shake,
    squeak: () => { squeaks = 6 },
    off() {
      for (const [on, name, f] of own) on.removeEventListener(name, f)
      still = fingers
      between(true)
      ring.remove()
      hold.remove()
    },
  }
}

/** Some browsers throw where a page may not ask, in a frame of somebody else's: then there is none. */
function pads(): readonly (Gamepad | null)[] {
  try {
    return navigator.getGamepads?.() ?? []
  } catch {
    return []
  }
}

type Way = readonly [right: number, down: number]
const UP: Way = [0, -1], DOWN: Way = [0, 1], LEFT: Way = [-1, 0], RIGHT: Way = [1, 0]
/** The four buttons of the cross. */
const CROSS: readonly (readonly [button: number, way: Way])[] = [[12, UP], [13, DOWN], [14, LEFT], [15, RIGHT]]

/** How a pad shakes: the heavy motor, the light one, and milliseconds. */
const SHAKES: Record<string, readonly [number, number, number]> = {
  land: [0.55, 0.3, 90], bump: [0.6, 0.5, 110], fall: [1, 0.7, 260], save: [0.1, 0.9, 140], wobble: [0, 0.45, 120], title: [1, 0.8, 320], splash: [0.5, 0.6, 220], thunk: [0.16, 0, 34],
  knock: [0.35, 0.4, 70], hat: [0, 0.8, 180], boing: [0.4, 0.6, 140], slam: [0.9, 0.4, 200],
}

/** Another alphabet has other letters where ours are. */
async function labels(): Promise<void> {
  type Layout = { getLayoutMap?(): Promise<ReadonlyMap<string, string>> }
  try {
    const map = await (navigator as Navigator & { keyboard?: Layout }).keyboard?.getLayoutMap?.()
    if (map) setLabels(Object.fromEntries(Object.entries(CODES).flatMap(([code, k]) => (map.get(code) ? [[k, map.get(code)!.toUpperCase()]] : []))))
  } catch {
    // Not in a frame of somebody else's.
  }
}

/** How wide the stick is that shows a thumb its way, in CSS pixels, where it may lie, as a part of the picture, and how high over its lower edge (page.css). */
const STICK = 116, LIES = { home: 0.08, beside: 0.35 } as const, FOOT = { part: 0.1, least: 22 } as const
/** Metres: half as wide as his cheese is, seen from behind and a little aside. */
const HALF = 0.85
/** Where it lies on nothing of him: at home, or beside him; and nowhere, for the moment in which he goes from the one to the other. On a phone held upright he is above it, however wide he is: there it had been nowhere for as long as he
 * stood in the cellar, and nothing said what to do (a stranger, 2027-01-01). */
export function free(shot: Shot | null, { ride: { at } }: State, left: boolean): keyof typeof LIES | 'nowhere' {
  const him = shot?.see(at)
  if (!shot || !him || him.y < shot.h - Math.max(FOOT.part * shot.h, FOOT.least) - STICK) return 'home'
  const x = left ? shot.w - him.x : him.x, half = (HALF * shot.h) / (2 * Math.tan(shot.wide / 2) * him.far)
  const is = (from: number): boolean => x + half < from * shot.w || x - half > from * shot.w + STICK
  return is(LIES.home) ? 'home' : is(LIES.beside) ? 'beside' : 'nowhere'
}
