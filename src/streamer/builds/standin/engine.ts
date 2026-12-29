import type { Input, MapDef, Moment, Spot, State, World } from '../../world/types'

// The least there can be of the open world's engine: a plate one rolls about on, and off its edge one falls. Until the
// real one is here.

const TICK = 1 / 60

export function* buildWorld(map: MapDef): Generator<void, World, void> {
  yield
  const on = (x: number, z: number): boolean => Math.abs(x) <= map.half && Math.abs(z) <= map.half
  return {
    map,
    land: { half: map.half, side: 0, cell: 2, y: new Float32Array(0), floor: new Uint8Array(0), tint: new Float32Array(0), place: new Uint8Array(0) },
    solid: { under: (x, _y, z) => (on(x, z) ? { y: 0, n: [0, 1, 0], floor: 'plate' } : null), touch: () => [], ray: () => null },
    blocks: [], copies: [], loose: [], actors: [], rails: [], airs: [], waters: [], hats: [], spots: { start: map.start }, ways: {},
  }
}

export function create(w: World, o: { seed: number; bugs: readonly string[]; at?: Spot; found?: readonly string[] }): State {
  const { at, yaw } = o.at ?? w.map.start
  return {
    map: w.map.id, seed: o.seed, dice: o.seed | 0, tick: 0, bugs: [...o.bugs],
    ride: { kind: 'wheel', at, yaw, v: 0, side: 0, vy: 0, turn: 0, lean: 0, leanV: 0, up: [0, 1, 0], floor: 'plate', air: 0, crouch: 0, radius: 1, danger: 0 },
    fall: null, rail: null, input: { drive: 0, lean: 0, jump: false, squeak: false }, place: null, safe: { at, yaw }, loose: [], cast: {},
    hats: [...(o.found ?? [])], sway: (o.found ?? []).map(() => [0, 0]), found: [...(o.found ?? [])], rider: null, moments: [], game: null,
  }
}

const say = (s: State, kind: Moment['kind'], weight: number): void => {
  s.moments.push({ tick: s.tick, kind, weight, at: s.ride.at, power: 1 })
  if (s.moments.length > 60) s.moments.shift()
}

export function step(w: World, s: State, input: Input): void {
  s.tick++
  const r = s.ride
  if (r.kind !== 'wheel') return
  if (s.fall) {
    const { him } = s.fall
    him.at = [him.at[0], him.at[1] + him.v[1] * TICK, him.at[2]]
    him.v = [0, him.v[1] - 18 * TICK, 0]
    if (s.tick < s.fall.on) return
    s.fall = null
    Object.assign(r, { at: s.safe.at, yaw: s.safe.yaw, v: 0, lean: 0 })
    return say(s, 'up', 1)
  }
  const { drive = 0, lean = 0, jump = false, squeak = false } = input
  s.input = { drive, lean, jump, squeak }
  r.v += Math.max(-6 * TICK, Math.min(4 * TICK, drive * 8 - r.v))
  r.lean += (lean * 0.4 - r.lean) * 0.08
  r.yaw -= r.lean * 3 * TICK * Math.min(1, Math.abs(r.v) / 3)
  r.turn += r.v * TICK
  r.at = [r.at[0] + Math.cos(r.yaw) * r.v * TICK, 0, r.at[2] - Math.sin(r.yaw) * r.v * TICK]
  if (w.solid.under(r.at[0], 1, r.at[2])) return
  const part = { at: r.at, q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] } as const
  s.fall = { kind: 'drop', tick: s.tick, him: { ...part }, thing: { ...part }, up: s.tick + 60, on: s.tick + 90 }
  say(s, 'fall', 4)
}
