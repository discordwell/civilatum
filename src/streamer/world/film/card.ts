import { add, atIn, box, clamp, cross, dot, hex, mul, Sink, smooth, stamp, sub, unit } from '../../deadwatch/ending/mesh'
import { weather } from '../draw/light'
import { confetti } from '../isle/finds'
import { KINDS, LETTER, ROW } from '../places/plate/title'
import { newWheel } from '../ride/state'
import { INK, letter, measure, RED, write } from '../signs'
import { heightAt } from '../solid'
import { STUFF, type Eye, type Frame, type Game, type Moment, type State, type V3, type World } from '../types'
import type { Great } from './best'
import { between, cast, still } from './crowns'

// The end of a film: a shelf of cardboard up in the sky over the place where it happened. The letters of the game's title fall onto it, each with its note, he comes
// down on top of them, and on the edge of the shelf stands what it was, and where one can play.

/** Where one can play it: Big Cheese has a page of its own, the others live in Streamer Mode. */
const SITE = 'discordwell.com/streamer'

export interface Card {
  /** Its foot, in the middle of the shelf: x to the right in the picture, z to whoever looks. */
  at: Frame
  title: Stands[]
  /** Where he comes down, and how wide and high all of it is. */
  his: V3
  wide: number
  high: number
  line: string
  where: string
}
interface Stands { draw(s: Sink): void; k: number; at: V3; turn: number; id: string }

/** Pictures: each letter falls so long, one after the other; then he; then the shelf turns its front to us. */
const FALLS = 15, NEXT = 4, HIS = 58, TELLS = 66

/** The same for what the places say (ride/moments.ts `say`), by the word they use for it. */
const THINGS: Readonly<Record<string, string>> = {
  flat: 'flat for two seconds.', tock: 'met a flamingo.', toss: 'thrown by an ox.', twang: 'launched by a ruler.', strike: 'all ten.', burst: 'straight through.', whirl: 'taken by the wind.', zip: 'wound in by a tape measure.', space: 'gone to space.',
  'race-won': 'beat five ducks.', 'race-lost': 'lost to a duck.',
}
/** What was funny about it, in a tired person's words. Nothing, if it was not. */
export function lineOf(g: Great, s: State): string {
  const m = Math.round(g.metres ?? 0), hats = s.hats.length
  const lost = `${hats ? `${hats} ${hats === 1 ? 'hat' : 'hats'}, 0 lost` : 'helmet: ok'}.`
  switch (g.what) {
    case 'fall': return `fell ${m} m. ${lost}`
    case 'tip': return g.name === 'bonk' ? 'the cheese stopped. he did not.' : m < 1 ? 'fell off. no reason.' : `fell ${m} m. ${lost}`
    case 'splash': return m > 3 ? `fell ${m} m. the cheese floats.` : 'the cheese floats.'
    case 'jump': return m > 7 ? `${m} m. on a cheese.` : ''
    case 'cannon': return `${m} m by cannon. ${lost}`
    case 'save': return 'did not fall.'
    case 'hat': return hats > 1 ? `hats: ${hats}. at once.` : 'found a hat.'
    case 'thing': return THINGS[g.name ?? ''] ?? ''
    case 'ride': return ''
  }
}

/** The title in the letters of its world, on a shelf whose middle is the origin; and where on it he has room. */
function titled(game: Game<any> | null): { title: Stands[]; his: V3; wide: number; high: number } {
  if (!game || game.ride === 'wheel') {
    // The logo's own nine, a little closer together; BIG stands to the left, and he beside it, on CHEESE.
    const k = 3.5 / LETTER.high
    const title = ROW.map(({ across, up, turn }, i): Stands => ({
      draw: KINDS[i]!.draw, k, id: KINDS[i]!.id, turn: turn * 1.6, at: [(up ? across - 6.3 : across) * k, (up + LETTER.high / 2) * k, 0],
    }))
    return { title, his: [6.4 * k, LETTER.high * k, 0], wide: 26 * k, high: 2 * LETTER.high * k }
  }
  const rows = game.title.replace(/ \(\d+\)$/, '').toUpperCase().split(' ')
  const high = 3
  const title = rows.flatMap((row, r) => {
    const kinds = [...row].map((c, i) => letter(c, 'card', high, i + r * 20))
    const all = kinds.reduce((w, l) => w + l.half[2] * 2 + 0.1, 0)
    let x = -all / 2
    return kinds.map((l): Stands => {
      x += l.half[2] * 2 + 0.1
      return { draw: l.draw, k: 1, id: l.id, turn: 0, at: [x - l.half[2] - 0.05, (rows.length - 1 - r) * high + high / 2, 0] }
    })
  })
  const wide = Math.max(...title.map((t) => t.at[0])) - Math.min(...title.map((t) => t.at[0])) + high
  return { title, his: [0, rows.length * high, 0], wide, high: rows.length * high + 1 }
}

/** Somewhere up in the air over him with nothing in between: the sun behind whoever looks. */
function stage(w: World, s: State, high: number): Frame {
  const near = s.ride.at
  const { sun } = weather(w, near, {}), noon = Math.atan2(sun[2], sun[0])
  const land = (x: number, z: number): number => Math.max(heightAt(w.land, x, z) || 0, w.map.sea ?? -99)
  const all: { f: Frame; score: number; eye: V3; points: V3[] }[] = []
  const out = Math.hypot(near[0], near[2]) || 1
  for (const up of [15, 24, 36, 60, 100]) for (const away of [0, 45]) for (const turn of [0, 0.45, -0.45, 0.9, -0.9]) {
    const o: V3 = [near[0] * (1 + away / out), 0, near[2] * (1 + away / out)]
    const foot: V3 = [o[0], land(o[0], o[2]) + up, o[2]]
    const z: V3 = [Math.cos(noon + turn), 0, Math.sin(noon + turn)], x = cross([0, 1, 0], z)
    const eye = add(add(foot, z, 30), [0, 1, 0], high * 0.6)
    if (eye[1] < land(eye[0], eye[2]) + 8) continue
    const points = [[-0.8, 0.1], [0.8, 0.1], [0, 0.5], [-0.8, 1.4], [0.8, 1.4], [-0.4, -0.2], [0.4, -0.2]].map(([a, b]) => add(add(foot, x, a! * high), [0, 1, 0], b! * high))
    if (points.some((p) => w.solid.ray(eye, add(p, sub(p, eye), 0.35), false, true)) || w.solid.touch(add(foot, [0, 1, 0], high / 2), high * 0.8).length) continue
    // The mountain behind the letters is as yellow as they are: rather the sea and the sky.
    const heap = Math.max(0, dot(mul(z, -1), unit([-foot[0], 0, -foot[2]])))
    const dark = points.filter((p) => w.solid.ray(add(p, z, 2), add(p, unit(sun), 160))).length
    const score = -heap * 0.35 - Math.abs(turn) * 0.5 - Math.abs(up - 24) * 0.012 - away * 0.006 - dark * 0.2
    all.push({ f: { o: foot, x, y: [0, 1, 0], z }, score, eye, points })
  }
  // Nor behind a flamingo of thirty metres.
  all.sort((a, b) => b.score - a.score)
  const sink = all[0] && cast(w, s, { at: all[0].eye, aim: all[0].f.o, up: [0, 1, 0], wide: 0.5 })
  const best = all.find(({ eye, points }) => !points.some((p) => between(sink!, eye, p) || still(w, eye, p)))
  return (best ?? all[0])?.f ?? { o: [near[0], 140, near[2]], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
}

export function carded(w: World, game: Game<any> | null, s: State, g: Great): Card {
  const t = titled(game)
  return { ...t, at: stage(w, s, t.high + 4), line: lineOf(g, s), where: game?.ride === 'wheel' || !game ? `${SITE}/cheese` : SITE }
}

/** Metres of the shelf's front. */
const FRONT = 3.3, DEEP = 1.7
export function cardEye({ at, wide, high }: Card, n: number, shape: number): Eye {
  const tall = high + FRONT + 4.2, side = wide + 2.4
  const angle = 0.5
  // All of it fits, upright and lying; and it comes a little nearer while one reads.
  const far = Math.max(tall, side / shape) / 2 / Math.tan(angle / 2) * (1.04 - 0.05 * smooth(n / 200))
  const mid = (high + 1.4 - FRONT) / 2
  return { at: add(add(at.o, at.z, far), [0, 1, 0], mid + far * 0.1), aim: add(at.o, [0, 1, 0], mid), up: [0, 1, 0], wide: angle, on: add(at.o, [0, 1, 0], high) }
}

const G = 60
/** How high something still is `t` pictures before it is down, and what it does after that: twice a small hop. */
function drop(left: number): number {
  if (left > 0) return (G / 2) * (left / 60) ** 2 * 2.4
  const t = -left / 60
  return t < 0.2 ? 0.45 * Math.sin((t / 0.2) * Math.PI) : t < 0.31 ? 0.12 * Math.sin(((t - 0.2) / 0.11) * Math.PI) : 0
}
const landed = (i: number): number => 3 + FALLS + i * NEXT

/** He, on the card's picture `n`: what of the state is another one for it. The rest is the last of the film. */
export function cardState(card: Card, s: State, n: number): State {
  const { at, his } = card
  const left = HIS - n
  const flat = add(mul(at.x, -0.72), at.z, 0.69)
  const yaw = Math.atan2(-flat[2], flat[0])
  const spot = add(atIn(at, his), [0, 1, 0], Math.max(0, left > 0 ? drop(left) : drop(left) * 0.8))
  const crouch = left > 0 ? 0 : 0.75 * Math.exp(left / 5)
  const ride: State['ride'] = s.ride.kind === 'wheel'
    ? { ...newWheel({ at: spot, yaw }), radius: s.ride.radius, turn: 1.05, air: left > 0 ? 30 : 0, vy: left > 0 ? -8 : 0, crouch }
    : { ...s.ride, at: spot, yaw, pitch: 0, roll: 0, v: 0, side: 0, vy: 0, steer: 0, crouch, air: left > 0 ? 20 : 0, over: 0, burst: 0, drift: 0 }
  const tick = s.tick + n + 1
  const say = (when: number, kind: string, power: number, what?: string): Moment => ({ tick: s.tick + 1 + when, kind, weight: 3, at: spot, power, ...(what === undefined ? null : { what }) })
  const moments = [
    ...card.title.map((_, i) => say(landed(i), 'letter', 0.55, String(i))), say(HIS, 'land', 0.9), say(HIS + 5, 'enough', 0.8), say(TELLS, 'box', 0.5),
  ].filter((m) => m.tick <= tick)
  return {
    ...s, tick, ride, moments, fall: null, rail: null, held: null, foot: null, rider: null, load: null, acting: undefined, act: left > 0 ? null : { kind: 'cheer', tick: s.tick + 1 + HIS },
    sway: s.sway.map(([a, b]) => [a * 0.3 * Math.max(0, left / HIS), b * 0.3 * Math.max(0, left / HIS)]), slick: undefined,
  }
}

const parts = new Map<string, Sink>()
const partOf = ({ id, draw }: Stands): Sink => {
  let p = parts.get(id)
  if (!p) parts.set(id, (p = new Sink())), draw(p)
  return p
}
const BROWN = hex(0xd8a066), DARK = hex(0xb97f49)

/** The letters, the shelf and what is written on it. */
export function drawCard(card: Card, sink: Sink, s: State, n: number): void {
  const { at, title, line, where, wide } = card
  // The letters look along their own x.
  title.forEach((t, i) => {
    const left = landed(i) - n
    if (left > FALLS + 6) return
    const [c, d] = [Math.cos(t.turn), Math.sin(t.turn)]
    const f: Frame = { o: add(atIn(at, t.at), [0, 1, 0], drop(left)), x: add(mul(at.z, c), at.x, d), y: at.y, z: add(mul(at.x, -c), at.z, d) }
    const flat = left <= 0 ? 1 - 0.13 * Math.exp(left / 4) * Math.cos(left / 2.2) : 1.05
    stamp(sink, partOf(t), { ...f, y: mul(f.y, flat) }, t.k)
  })
  const half = wide / 2 + 0.7
  // Two boxes, one put over the other's end, and the front folded down.
  box(sink, { ...at, o: atIn(at, [0, -0.12, 0]) }, [half, 0.12, DEEP], BROWN, STUFF.card)
  const swing = 1 - smooth(clamp((n - 6) / 16)) * (1 + 0.12 * Math.sin(clamp((n - 6) / 30) * Math.PI * 3) * (1 - clamp((n - 6) / 30)))
  const a = swing * 1.45
  const down: Frame = { o: atIn(at, [0, -0.2, DEEP]), x: at.x, y: add(mul(at.y, Math.cos(a)), at.z, -Math.sin(a)), z: add(mul(at.z, Math.cos(a)), at.y, Math.sin(a)) }
  box(sink, { ...down, o: atIn(down, [0, -FRONT / 2, 0]) }, [half, FRONT / 2, 0.09], BROWN, STUFF.card)
  box(sink, { ...down, o: atIn(down, [0, -FRONT + 0.12, 0.02]) }, [half - 0.1, 0.1, 0.09], DARK, STUFF.card)
  // Written letter by letter, as he does it.
  const says = (text: string, high: number, y: number, from: number, colour = INK): void => {
    const now = text.slice(0, Math.max(0, Math.ceil((n - from) * 1.6)))
    if (!now.trim()) return
    const { w } = measure(text, { high }), k = Math.min(1, (half * 2 - 1.4) / w)
    const o = atIn(down, [(-w * k) / 2, y, 0.1])
    write(sink, { ...down, o }, now, { high: high * k, colour, middle: false, seed: 4, wobble: 0.7, fat: 0.62 })
  }
  if (line) says(line, 0.95, -0.42, TELLS, RED)
  says(where, line ? 0.88 : 1.1, line ? -1.92 : -1.1, line ? TELLS + 18 : TELLS)
  confetti(sink, add(s.ride.at, [0, 1, 0], 4.2), clamp((n - HIS) / 110), 11, 34)
}
