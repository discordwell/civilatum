import type { Out } from '../../../ui/audio/synth'
import { begun, tick as pageTick } from '../../cheese/run'
import { cheese } from '../../cheese/game'
import { GAMES } from '../games'
import { fallOnto } from '../isle/sky'
import { hats as HATS } from '../hats'
import { stick } from '../isle/pocket'
import { KINDS } from '../isle/pocket/all'
import { buildNow } from '../land/build'
import { pilot } from '../land/pilot'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import { diceOf } from '../ride/dice'
import { DEEP } from '../places/under/plan'
import type { GiftKind, Input, Spot, State, Wheel, World } from '../types'
import { ALP_TAKES } from './alp/takes'
import { RATE } from './dsp'
import { bufferOf } from './mixer'
import { FLOOR_IDS } from './floors'
import { run, scene, type Told } from './scenes'
import { SOUND_IDS, sound } from './sounds'

// Whole stretches of play, for take.check.ts, which renders them into files: with Node, or in a browser with `--chrome`.

/** Seconds between two lines of the diary; 0: none is kept. */
export const diary = { every: 0, lines: [] as string[] }

/** Somebody who plays: he goes where the road goes, and does what comes into his head. */
function player(seed: number): (w: World, s: State) => Input {
  const [auto, dice] = [pilot(), diceOf(seed, 'keys')]
  let [mood, left, jump, squeak] = [1, 200, 0, 0]
  return (w, s) => {
    const i = auto(w, s)
    if (left-- <= 0) [mood, left] = [dice() < 0.68 ? 1 : dice() < 0.75 ? 0 : -1, 60 + Math.floor(dice() * 240)]
    if (mood < 1 && Math.abs(s.ride.v) < 2.5) mood = 1
    if (!jump && dice() < 0.0035) jump = 5 + Math.floor(dice() * 26)
    if (jump) jump--
    if (!squeak && dice() < 0.0014) squeak = 6
    if (squeak) squeak--
    return { ...i, drive: mood, jump: jump > 0, squeak: squeak > 0 }
  }
}
/** What happened, in pieces of some seconds, to lay beside what the ear says of them (`ear --windows`). */
let [fast, seen] = [0, new Set<string>()]
function tell(s: State, i: number): void {
  const EVERY = 60 * diary.every
  if (!EVERY) return
  fast += Math.abs(s.ride.v) / EVERY
  for (const m of s.moments) if (m.tick === s.tick && m.kind !== 'thunk') seen.add(m.what && m.kind !== 'say' ? `${m.kind}:${m.what}` : m.kind)
  if (s.ride.air > 20) seen.add('AIR')
  if (i % EVERY !== EVERY - 1) return
  diary.lines.push(`${Math.round((i - EVERY) / 60)}: ${fast.toFixed(1)} m/s ${s.ride.floor} ${s.place ?? '-'} ${[...seen].join(' ')}`)
  ;[fast, seen] = [0, new Set()]
}
let island: World | null = null
const isle = (): World => (island ??= buildNow(MAPS.island!))
interface Trip { /** Seconds that go by before anybody listens. */ skip?: number; from?: string | Spot; sec: number; seed?: number; hats?: string[]; night?: number; keys?: (w: World, s: State) => Input; each?: (s: State, w: World, i: number) => void }
function trip(o: Out, { skip = 0, from, sec, seed = 5, hats = [], night, keys = player(seed), each }: Trip): Told {
  const w = isle()
  const s = create(w, { ride: 'wheel', seed, found: hats, ...(from ? { at: typeof from === 'string' ? w.spots[from]! : from } : null) })
  if (night) s.night = night
  for (let i = 0; i < skip * 60; i++) step(w, s, keys(w, s))
  return run(o, w, s, 0.05, (i) => {
    if (i / 60 > sec) return null
    each?.(s, w, i)
    step(w, s, keys(w, s))
    tell(s, i)
    return { eye: eyeOf(w, s, 1.78), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s) }
  })
}
async function played(o: Out, id: string, sec: number, level = 0): Promise<Told> {
  const g = await GAMES[id]!()
  const w = buildNow(g.maps?.(level) ?? g.map)
  const s = create(w, { ride: g.ride, seed: 1 })
  s.game = g.begin(s, w, level)
  return run(o, w, s, 0.05, (i) => {
    if (i / 60 > sec) return null
    if (i === 90) g.key?.(s.game, 'w', s, w)
    const keys = g.bot(s.game, s, w)
    const input = g.input?.(s.game, s, w, keys) ?? keys
    if (!g.holds?.(s.game, s)) step(w, s, input)
    g.step(s.game, s, w, input)
    tell(s, i)
    return { style: s.style ?? g.style, eye: eyeOf(w, s, 1.78), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s), ...g.hear?.(s.game, s, w) }
  })
}
/** The page of its own, as a stranger meets it: it plays by itself, and after four seconds he takes the keys. */
function page(o: Out, sec: number): Told {
  const w = buildNow(cheese.maps?.(0) ?? cheese.map)
  const s = begun(w, 0)
  const keys = player(5)
  return run(o, w, s, 0.05, (i) => {
    if (i / 60 > sec) return null
    pageTick(w, s, i < 240 ? {} : keys(w, s))
    tell(s, i)
    return { style: s.style ?? 'trash', eye: eyeOf(w, s, 1.78), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s), ...cheese.hear?.(s.game as never, s, w) }
  })
}
/** He rolls for so many seconds, squeaks in the fourth, and then stands still. */
const stops = (after: number): ((w: World, s: State) => Input) => {
  const auto = pilot()
  let i = 0
  return (w, s) => ({ ...(++i < after * 60 ? auto(w, s) : null), squeak: i >= 240 && i < 248 })
}
const TOPS = ['cowboy', 'teapot', 'storm', 'disco', 'cuckoo', 'windsock', 'party', 'jack', 'anvil', 'light']
const squeaks = (): ((w: World, s: State) => Input) => {
  const auto = pilot()
  return (w, s) => ({ ...auto(w, s), squeak: s.tick % 2100 < 6 })
}
/** He leans until it goes wrong, or nearly. */
const tipsy = (save: boolean) => {
  let side = 0
  let wait = 0
  const auto = pilot()
  return (w: World, s: State): Input => {
    const r = s.ride
    if (r.kind !== 'wheel' || s.fall) return (wait = 100), { drive: 1 }
    if (wait-- > 0) return auto(w, s)
    if (!side) side = r.lean > 0 ? 1 : -1
    if (save && r.danger > 0.55) return (side = 0), (wait = 150), { drive: 1, lean: -Math.sign(r.lean) }
    return { drive: 1, lean: side }
  }
}
const FROM: Record<string, string | undefined> = { ring: 'plate.gate', plate: 'plate.view', trail: 'trail.view', rally: 'rally.gate', coast: 'coast.gate', flips: 'flips.view', exit: 'exit.gate', heap: 'heap.view' }
export interface Take { name: string; sec: number; draw(o: Out): Told | void | Promise<Told> }
export const TAKES: readonly Take[] = [
  ...Object.entries(FROM).map(([id, from]): Take => ({ name: `ride.${id}`, sec: 60, draw: (o) => trip(o, { from, sec: 58 }) })),
  // One ride is one ride: three more of each, for whoever compares.
  ...Object.entries(FROM).flatMap(([id, from]) => [6, 7, 8].map((seed): Take => ({ name: `more.${id}.${seed}`, sec: 60, draw: (o) => trip(o, { from, sec: 58, seed }) }))),
  { name: 'up', sec: 60, draw: (o) => trip(o, { from: 'heap.foot', sec: 58, keys: pilot(), hats: ['box', 'party', 'duck'] }) },
  // Whoever leans right after the road that sings: eight seconds at one speed.
  { name: 'belt', sec: 14, draw: (o) => trip(o, { from: 'runner.foot', sec: 13, keys: () => ({ drive: 1 }) }) },
  { name: 'first', sec: 30, draw: (o) => played(o, 'bigCheese', 29) },
  { name: 'falls', sec: 60, draw: (o) => trip(o, { from: FROM.ring, sec: 58, keys: tipsy(false) }) },
  { name: 'saves', sec: 60, draw: (o) => trip(o, { from: FROM.ring, sec: 58, keys: tipsy(true) }) },
  { name: 'night', sec: 60, draw: (o) => trip(o, { from: FROM.trail, sec: 58, night: 1 }) },
  { name: 'storm', sec: 60, draw: (o) => played(o, 'lastExit', 58) },
  // The black room: three squeaks and a purr that gets nearer; and the last square.
  { name: 'cat', sec: 15, draw: (o) => trip(o, { sec: 14, from: { at: [38, DEEP, 190], yaw: -Math.PI / 2 }, keys: (_w, s) => ({ squeak: [90, 330, 640].some((k) => s.tick >= k && s.tick < k + 5) }) }) },
  { name: 'cat.paw', sec: 13, draw: (o) => trip(o, { sec: 12, from: { at: [-30.5, DEEP + 1.5, 231], yaw: Math.PI }, keys: (_w, s) => ({ drive: s.tick < 60 ? 1 : s.tick < 90 ? -1 : 0 }) }) },
  { name: 'drop', sec: 12, draw: (o) => trip(o, { sec: 11, keys: () => ({ drive: 1 }), each: (s, w, i) => void (i === 6 && fallOnto(s, w.spots['rally.land']!, 3)) }) },
  { name: 'page', sec: 34, draw: (o) => page(o, 32) },
  // Whoever he calls with his hat comes along, and stands beside him as long as he stands; and what the duck in the gap of the cheese brings.
  { name: 'herd', sec: 60, draw: (o) => trip(o, { from: FROM.trail, sec: 58, hats: ['cowboy'], keys: stops(15) }) },
  { name: 'herd.rolls', sec: 60, draw: (o) => trip(o, { from: FROM.trail, sec: 58, hats: ['cowboy'], keys: stops(99) }) },
  { name: 'duck', sec: 60, draw: (o) => trip(o, { from: FROM.trail, sec: 58, keys: stops(40), each: (s, w, i) => void (i === 60 && stick(s, w, s.ride as Wheel, { kind: 'duck', home: 'here', n: 0, tick: s.tick })) }) },
  // Each hat uppermost and each thing in the gap: he rolls, squeaks, stops. Whatever goes on by itself then is heard in the second half.
  ...HATS.map(({ id }): Take => ({ name: `top.${id}`, sec: 40, draw: (o) => trip(o, { from: FROM.ring, sec: 39, hats: [id], keys: stops(14) }) })),
  ...(Object.keys(KINDS) as GiftKind[]).map((kind): Take => ({ name: `gap.${kind}`, sec: 40, draw: (o) => trip(o, { from: FROM.ring, sec: 39, keys: stops(14), each: (s, w, i) => void (i === 60 && stick(s, w, s.ride as Wheel, { kind, home: 'here', n: 0, tick: s.tick })) }) })),
  // And as long as he rolls with it: once a turn it says something.
  ...(['none', ...Object.keys(KINDS)] as (GiftKind | 'none')[]).map((kind): Take => ({ name: `with.${kind}`, sec: 40, draw: (o) => trip(o, { from: FROM.ring, sec: 38, keys: pilot(), each: (s, w, i) => void (i === 60 && kind !== 'none' && stick(s, w, s.ride as Wheel, { kind, home: 'here', n: 0, tick: s.tick })) }) })),
  // Twenty minutes of the autopilot, two at a time and each with another hat uppermost, and now and then he squeaks: whatever sticks or rings on is still there in the two seconds after each.
  ...Array.from({ length: 10 }, (_, k): Take => ({ name: `long.${k}`, sec: 122, draw: (o) => trip(o, { from: FROM.ring, skip: 120 * k, sec: 119.9, seed: 11, hats: ['box', 'duck', TOPS[k]!], keys: squeaks() }) })),
  ...Object.keys(GAMES).map((id): Take => ({ name: `game.${id}`, sec: 47, draw: (o) => played(o, id, 45) })),
  ...FLOOR_IDS.map((f): Take => ({ name: `floor.${f}`, sec: 6, draw: (o) => scene(o, 'wheel', (t) => (t < 5.6 ? { v: 3 + 1.4 * t, lean: 0, floor: f } : null), { band: 'none' }) })),
  ...FLOOR_IDS.map((f): Take => ({ name: `under.${f}`, sec: 16, draw: (o) => scene(o, 'wheel', (t) => (t < 15 ? { v: 7.6, lean: 0, floor: f } : null), {}) })),
  // As one meets it in play, and as any ear needs it that is to say what it is: three times, never quite the same.
  ...SOUND_IDS.map(({ id, group }): Take => ({ name: `one.${id}`, sec: 7, draw: ({ ctx, dest }) => {
    let at = 0.1
    for (const [take, power] of [[0, 1], [1, 0.6], [2, 1]] as const) {
      const w = sound(`${group}.${id}`, take, power)!, src = ctx.createBufferSource()
      src.buffer = bufferOf(w)
      src.connect(dest)
      src.start(at)
      at += Math.max(0.55, w.length / RATE + 0.25)
    }
  } })),
  ...ALP_TAKES,
]
