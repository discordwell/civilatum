// tsx src/streamer/world/games/flipLot/flip.check.ts: what happens in the lot, printed: the line with W and without, getting out.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import type { Evening } from './state'
import * as go from './go'
import { rules as game } from './rules'

const level = Number(process.argv[2] ?? 0)
const w = buildNow(game.maps!(level))
function fresh(): State {
  const s = create(w, { ride: 'stunt', seed: 1 })
  s.game = game.begin(s, w, level)
  return s
}
function tick(s: State, key: Input) {
  const r = s.game as Evening
  const k = game.input!(r, s, w, key)
  if (!game.holds!(r, s)) step(w, s, k)
  game.step(r, s, w, k)
}
const f = (n: number) => n.toFixed(1)
type Keys = (s: State, t: number) => Input
function play(name: string, seconds: number, keys: Keys) {
  console.log(`\n-- ${name}`)
  const s = fresh(), r = s.game as Evening
  for (let i = 0; i < 25; i++) tick(s, {})
  game.key!(r, 'w', s, w)
  let last = r.last, words = ''
  for (let t = 0; t < seconds * 60; t++) {
    tick(s, keys(s, t))
    for (const m of s.moments) if (m.tick === s.tick && m.weight > 1 && m.kind !== 'trick') console.log(`${f(s.tick / 60).padStart(6)} s  ${m.kind}${m.what ? ` ${m.what}` : ''} ${m.power.toFixed(2)}   at ${m.at.map(f).join(' ')}${m.kind === 'trampoline' || m.kind === 'thrown' ? `  v ${f(Math.hypot(s.ride.v, s.ride.side))}` : ''}`)
    if (process.env.EACH && t % Number(process.env.EACH) === 0) console.log(`${f(s.tick / 60).padStart(6)}     ${(s.fall?.him.at ?? s.ride.at).map(f).join(' ')}  v ${f(s.ride.v)} ${f(s.ride.vy)} air ${s.ride.air} ${s.fall ? 'fall' : ''} ${s.held ?? ''} jury ${(s.cast['flips.jury'] as any).at.map(f).join(' ')}`)
    const now = r.go ? go.name(r.go) : ''
    if (now && now !== words) console.log(`${''.padStart(10)}${now} x${go.times(r.go!)}`)
    words = now
    if (r.last && r.last !== last) console.log(`${f(s.tick / 60).padStart(6)} s  === ${r.last!.name}  ${r.last!.points}   (all: ${r.total})${r.show?.got ? '  SEEN' : ''}`)
    last = r.last
  }
}
const which = process.argv[3]
const all: Record<string, [number, Keys]> = {
  'the autopilot': [Number(process.env.SEC ?? 150), (s) => game.bot(s.game as Evening, s, w)],
  'W held': [14, () => ({ drive: 1 })],
  'nothing held': [14, () => ({})],
  'W, and out at the top': [16, (s, t) => ({ drive: t < 330 ? 1 : -1, jump: s.ride.at[0] > 206 && !s.fall && s.ride.vy < 2 && s.ride.air > 20 })],
}
for (const [name, [sec, keys]] of Object.entries(all)) if (!which || name.includes(which)) play(name, sec, keys)
