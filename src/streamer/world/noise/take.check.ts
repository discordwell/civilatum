// tsx src/streamer/world/noise/take.check.ts <folder> [names that match]: whole stretches of play, rendered without a browser and
// faster than they last, as 44.1 kHz files for the ear (.drafts/streamer/tools/ear). WA is where node-web-audio-api lies: it is no part of the game.
//   ride.<place>   a minute of somebody who plays: he follows the roads, hurries, dawdles, jumps, squeaks
//   up  first  falls  saves  night  drop  storm  still  floor.<id>  game.<id>  one.<sound>
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { buildGraph } from '../../ui/audio/engine'
import type { Out } from '../../../ui/audio/synth'
import { GAMES } from '../games'
import { fallOnto } from '../isle/sky'
import { buildNow } from '../land/build'
import { pilot } from '../land/pilot'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import { diceOf } from '../ride/dice'
import type { Input, State, World } from '../types'
import { bufferOf } from './mixer'
import { FLOOR_IDS } from './floors'
import { run, scene, type Told } from './scenes'
import { SOUND_IDS, sound } from './sounds'

const RATE = 44100
// Some games bring a style sheet along; there is no page here to put it on.
registerHooks({ load: (url, context, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context)) })
const wa = createRequire(`${process.env.WA ?? `${process.env.HOME}/ear/wa`}/x.js`)('node-web-audio-api') as Record<string, unknown>
for (const k of ['OfflineAudioContext', 'AudioBuffer', 'AudioContext']) (globalThis as Record<string, unknown>)[k] = wa[k]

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
/** What happened, in pieces of four seconds, to lay beside what the ear says of them (`ear --windows`). */
let diary: string[] = []
let [fast, seen] = [0, new Set<string>()]
function tell(s: State, i: number): void {
  fast += Math.abs(s.ride.v) / 240
  for (const m of s.moments) if (m.tick === s.tick && m.kind !== 'thunk') seen.add(m.what && m.kind !== 'say' ? `${m.kind}:${m.what}` : m.kind)
  if (s.ride.air > 20) seen.add('AIR')
  if (i % 240 !== 239) return
  diary.push(`${Math.round(i / 60) - 4}: ${fast.toFixed(1)} m/s ${s.ride.floor} ${s.place ?? '-'} ${[...seen].join(' ')}`)
  ;[fast, seen] = [0, new Set()]
}
let island: World | null = null
const isle = (): World => (island ??= buildNow(MAPS.island!))
interface Trip { from?: string; sec: number; seed?: number; hats?: string[]; night?: number; keys?: (w: World, s: State) => Input; each?: (s: State, w: World, i: number) => void }
function trip(o: Out, { from, sec, seed = 5, hats = [], night, keys = player(seed), each }: Trip): Told {
  const w = isle()
  const s = create(w, { ride: 'wheel', seed, found: hats, ...(from ? { at: w.spots[from]! } : null) })
  if (night) s.night = night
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
    return { style: s.style ?? g.style, eye: eyeOf(w, s, 1.78), ...w.map.places.find((p) => p.id === s.place)?.hear?.(s), ...g.hear?.(s.game, s, w) }
  })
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
interface Take { name: string; sec: number; draw(o: Out): Told | void | Promise<Told> }
const TAKES: readonly Take[] = [
  ...['knock', 'mouth', 'ground', 'knock mouth', 'thunk', 'tread bed', 'band', 'knock mouth ground'].map((m): Take => ({ name: `lab.no.${m.replaceAll(' ', '-')}`, sec: 60, draw: (o) => { (globalThis as { MUTE?: string }).MUTE = m; const r = trip(o, { from: FROM.ring, sec: 58 }); (globalThis as { MUTE?: string }).MUTE = ''; return r } })),
  ...['exit', 'heap', 'coast', 'storm'].flatMap((at) => ['knock', 'mouth', 'ground', 'air', 'knock mouth ground'].map((m): Take => ({ name: `lab.${at}.${m.replaceAll(' ', '-')}`, sec: 60, draw: async (o) => { (globalThis as { MUTE?: string }).MUTE = m; const r = at === 'storm' ? await played(o, 'lastExit', 58) : trip(o, { from: FROM[at], sec: 58 }); (globalThis as { MUTE?: string }).MUTE = ''; return r } }))),
  { name: 'lab.pilot', sec: 60, draw: (o) => trip(o, { from: FROM.ring, sec: 58, keys: pilot() }) },
  ...Object.entries(FROM).map(([id, from]): Take => ({ name: `ride.${id}`, sec: 60, draw: (o) => trip(o, { from, sec: 58 }) })),
  { name: 'up', sec: 60, draw: (o) => trip(o, { from: 'heap.foot', sec: 58, keys: pilot(), hats: ['box', 'party', 'duck'] }) },
  { name: 'first', sec: 30, draw: (o) => played(o, 'bigCheese', 29) },
  { name: 'falls', sec: 60, draw: (o) => trip(o, { from: FROM.ring, sec: 58, keys: tipsy(false) }) },
  { name: 'saves', sec: 60, draw: (o) => trip(o, { from: FROM.ring, sec: 58, keys: tipsy(true) }) },
  { name: 'night', sec: 60, draw: (o) => trip(o, { from: FROM.trail, sec: 58, night: 1 }) },
  { name: 'storm', sec: 60, draw: (o) => played(o, 'lastExit', 58) },
  { name: 'drop', sec: 12, draw: (o) => trip(o, { sec: 11, keys: () => ({ drive: 1 }), each: (s, w, i) => void (i === 6 && fallOnto(s, w.spots['rally.land']!, 3)) }) },
  { name: 'long', sec: 1200, draw: (o) => trip(o, { from: FROM.ring, sec: 1198, seed: 11, hats: ['box', 'duck', 'teapot'] }) },
  ...Object.keys(GAMES).map((id): Take => ({ name: `game.${id}`, sec: 47, draw: (o) => played(o, id, 45) })),
  ...FLOOR_IDS.map((f): Take => ({ name: `floor.${f}`, sec: 6, draw: (o) => scene(o, 'wheel', (t) => (t < 5.6 ? { v: 3 + 1.4 * t, lean: 0, floor: f } : null), { band: 'none' }) })),
  ...FLOOR_IDS.map((f): Take => ({ name: `under.${f}`, sec: 16, draw: (o) => scene(o, 'wheel', (t) => (t < 15 ? { v: 7.6, lean: 0, floor: f } : null), {}) })),
  ...SOUND_IDS.map(({ id, group }): Take => ({ name: `one.${id}`, sec: 2.5, draw: ({ ctx, dest }) => {
    const src = ctx.createBufferSource()
    src.buffer = bufferOf(sound(`${group}.${id}`)!)
    src.connect(dest)
    src.start(0.1)
  } })),
]

function wav([l, r]: readonly Float32Array[]): Buffer {
  const b = Buffer.alloc(44 + l!.length * 4)
  b.write('RIFF', 0), b.writeUInt32LE(36 + l!.length * 4, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(2, 22)
  b.writeUInt32LE(RATE, 24), b.writeUInt32LE(RATE * 4, 28), b.writeUInt16LE(4, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(l!.length * 4, 40)
  for (let i = 0; i < l!.length; i++) for (const [k, ch] of [l!, r!].entries()) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i]!)) * 32767), 44 + i * 4 + k * 2)
  return b
}
const [folder = '.', only = '^(ride|up|first|falls|saves|night|storm|drop)'] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })
for (const take of TAKES.filter((t) => new RegExp(only).test(t.name))) {
  const t0 = performance.now()
  const ctx = new OfflineAudioContext(2, Math.ceil(take.sec * RATE), RATE)
  const told = await take.draw({ ctx, dest: buildGraph(ctx).games })
  const t1 = performance.now()
  const buf = await ctx.startRendering()
  writeFileSync(`${folder}/${take.name}.wav`, wav([buf.getChannelData(0), buf.getChannelData(1)]))
  if (process.env.TELL) console.log(diary.join('\n'))
  diary = []
  console.log(take.name, `${((t1 - t0) / 1000).toFixed(1)} s to play, ${((performance.now() - t1) / 1000).toFixed(1)} s to render`, told ? `${told.voices} voices` : '')
}
