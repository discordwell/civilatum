import { setHands, setLabels } from '../world/hands'
import type { Input, State } from '../world/types'

// Every pair of hands: keys, a gamepad, fingers. Whichever moved last are the ones he is in, and every hint on the page turns to them (world/hands.tsx).

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)

/** A stick or a thumb, from -1 to 1 to the right and up. How far it is pushed is how fast he goes, and how far aside how far he leans; pushed aside alone he goes too, for a wheel that
 * stands cannot turn. Pulled back it brakes. `trigger`: something else says how fast. */
export function stick(x: number, y: number, trigger = false): { drive: number; lean: number } {
  const far = Math.hypot(x, y)
  if (far < DEAD) return { drive: 0, lean: 0 }
  // A thumb that means straight on is never quite straight.
  const aside = clamp((Math.abs(x) - SLACK) / (0.94 - SLACK))
  const back = y < -0.25 && -y > Math.abs(x) * 0.8
  return { lean: Math.sign(x) * aside ** 1.15, drive: trigger ? 0 : back ? -clamp((-y - 0.2) / 0.5) : clamp((far - 0.1) / 0.7) }
}
const DEAD = 0.16, SLACK = 0.14

/** Metres of nothing: CSS pixels a thumb goes until it is pushed all the way. */
const REACH = 58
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
}
interface Finger { does: 'steer' | 'jump'; x: number; y: number; dx: number; dy: number }

export interface HandsOn {
  /** Once a picture. */
  read(): Input
  shake(s: State): void
  squeak(): void
  off(): void
}
export function handsOn(el: HTMLElement, wants: Wants): HandsOn {
  const held = new Set<string>()
  const fingers = new Map<number, Finger>()
  let squeaks = 0

  // ---- keys
  const down = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    // A button that has the focus is pressed by them.
    if (wants.open() && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab')) return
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
  ring.append(knob)
  hold.append(document.createElement('i'))
  el.append(ring, hold)
  const show = (it: HTMLElement, f: Finger | null): void => {
    it.dataset.on = String(!!f)
    if (f) it.style.transform = `translate(${f.x}px, ${f.y}px)`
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
    const f: Finger = { does, x, y, dx: 0, dy: 0 }
    fingers.set(e.pointerId, f)
    if (does === 'steer') knob.style.transform = ''
    show(does === 'steer' ? ring : hold, f)
    if (does === 'jump' || free) wants.press(' ')
  }
  const drag = (e: PointerEvent): void => {
    const f = fingers.get(e.pointerId)
    if (f?.does !== 'steer') return
    const box = el.getBoundingClientRect()
    const x = e.clientX - box.left, y = e.clientY - box.top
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
  }
  const end = (e: PointerEvent): void => lift(e.pointerId)
  const never = (e: Event): void => { if (!(e.target as Element).closest?.(UI)) e.preventDefault() }

  // ---- a gamepad
  let was: boolean[] = []
  let triggers = false
  const pad = (): Input | null => {
    const all = navigator.getGamepads?.() ?? []
    let g: Gamepad | null = null
    for (const p of all) if (p?.connected && (!g || p.mapping === 'standard')) g = p
    if (!g) return null
    const now = g.buttons.map((b) => b.pressed || b.value > 0.4)
    const own = wants.left() && !wants.open() ? 2 : 0
    const [x, y] = [g.axes[own] ?? 0, -(g.axes[own + 1] ?? 0)]
    const fresh = (i: number): boolean => !!now[i] && !was[i]
    if (now.some((on, i) => on && !was[i]) || Math.hypot(x, y) > 0.4) setHands('pad')
    if (fresh(9)) wants.pause()
    else if (wants.open()) {
      const go = fresh(12) || fresh(14) ? -1 : fresh(13) || fresh(15) ? 1 : flicks(x, y)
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
  let flicked = 0
  const flicks = (x: number, y: number): number => {
    const way = Math.abs(x) > 0.6 ? Math.sign(x) : Math.abs(y) > 0.6 ? -Math.sign(y) : 0
    const go = way !== flicked ? way : 0
    flicked = way
    return go
  }
  /** To the next thing one can press in the open window. */
  const move = (by: number): void => {
    const all = [...el.querySelectorAll<HTMLElement>('[role=dialog] button:not(:disabled), [role=dialog] a')].filter((b) => b.offsetParent)
    const i = all.indexOf(document.activeElement as HTMLElement)
    all[(i + by + all.length) % all.length]?.focus()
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
    for (const p of navigator.getGamepads?.() ?? []) void p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: long, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) }).catch(() => {})
  }

  const own: [EventTarget, string, EventListener][] = [
    [window, 'keydown', down as EventListener], [window, 'keyup', up as EventListener], [window, 'blur', letGo], [el, 'pointerdown', touch as EventListener],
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
        else Object.assign(i, stick(f.dx / REACH, -f.dy / REACH))
      }
      const p = pad()
      return p ? { drive: i.drive || p.drive, lean: i.lean || p.lean, jump: i.jump || p.jump, squeak: i.squeak || p.squeak } : i
    },
    shake,
    squeak: () => { squeaks = 6 },
    off() {
      for (const [on, name, f] of own) on.removeEventListener(name, f)
      ring.remove()
      hold.remove()
    },
  }
}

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
