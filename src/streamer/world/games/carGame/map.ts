import { turned, type Sink } from '../../../deadwatch/ending/mesh'
import { STUFF, type MapDef, type Paint, type Place, type RGB, type Site, type V3 } from '../../types'
import { heavy, title, wall, WALL } from './boxes'
import { dry } from './dry'
import { flatsActor } from './flats'
import { flightActor } from './flight'
import { greensActor } from './green'
import { LANES, PLATE, START } from './lanes'
import { DARK, down, HOLE, KRAFT, PALE, PAPER, pen } from './paper'
import { planOf, type Plan, type Ramp } from './plan'
import { flatten, hunted, rammed } from './scenes'
import type { Rules } from './state'
import { sunActor } from './sun'
import { trafficActor } from './traffic'
import { bridge, poolActor } from './water'

// The map of a round: the plate alone, with nothing round it, and what the plan puts on it.

const GREY: RGB = [0.6, 0.64, 0.7]
const TILE = 8
const NOWHERE: Paint = { floor: 'plate' }

/** A slab of plastic, a metre thick. (Until job `plate` has it.) */
function plate(site: Site) {
  const { x, z, rx, rz, top } = PLATE
  site.draw((s) => {
    for (let i = 0; i < (2 * rx) / TILE; i++) for (let j = 0; j < (2 * rz) / TILE; j++) {
      const [a, b] = [x - rx + i * TILE, z - rz + j * TILE]
      const c: RGB = (i + j) % 2 ? GREY : [GREY[0] * 0.965, GREY[1] * 0.965, GREY[2] * 0.97]
      s.quad([a, top, b], [a, top, b + TILE], [a + TILE, top, b + TILE], [a + TILE, top, b], [0, 1, 0], c, STUFF.studs)
    }
    const low = top - 1
    const [w, e, n, o] = [x - rx, x + rx, z - rz, z + rz]
    const side: RGB = [0.5, 0.54, 0.61]
    s.quad([w, low, o], [e, low, o], [e, top, o], [w, top, o], [0, 0, 1], side, STUFF.studs)
    s.quad([e, low, n], [w, low, n], [w, top, n], [e, top, n], [0, 0, -1], side, STUFF.studs)
    s.quad([e, low, o], [e, low, n], [e, top, n], [e, top, o], [1, 0, 0], side, STUFF.studs)
    s.quad([w, low, n], [w, low, o], [w, top, o], [w, top, n], [-1, 0, 0], side, STUFF.studs)
    s.quad([w, low, n], [e, low, n], [e, low, o], [w, low, o], [0, -1, 0], side, STUFF.studs)
  }, { solid: true, floor: 'plate', seen: 900 })
}

function wedge(s: Sink, r: Ramp) {
  const [cx, sx] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const at = (d: number, w: number, y: number): V3 => [r.at[0] + cx * d - sx * w, r.at[1] + y, r.at[2] + sx * d + cx * w]
  const [l, w, h] = [r.long, r.wide / 2, r.high]
  const n = 1 / Math.hypot(h, l)
  s.quad(at(0, -w, 0.01), at(0, w, 0.01), at(l, w, h), at(l, -w, h), [-h * n * cx, l * n, -h * n * sx], KRAFT, STUFF.card)
  s.quad(at(l, w, 0), at(l, -w, 0), at(l, -w, h), at(l, w, h), [cx, 0, sx], DARK, STUFF.card)
  s.quad(at(0, w, 0), at(l, w, 0), at(l, w, h), at(0, w, 0.01), [-sx, 0, cx], PALE, STUFF.card)
  s.quad(at(l, -w, 0), at(0, -w, 0), at(0, -w, 0.01), at(l, -w, h), [sx, 0, -cx], PALE, STUFF.card)
}

function lay(site: Site, p: Plan) {
  plate(site)
  const row = { at: [-32, PLATE.top, 266] as V3, yaw: 0 }
  title(site, row, p.title, p.news)
  const middle: V3 = [PLATE.x, PLATE.top, PLATE.z]
  for (const { at, yaw, heavy: stone } of p.walls) {
    wall(site, { at, yaw }, stone ? [5, 0] : undefined)
    if (!stone) continue
    const w = WALL.column(5)
    const f = turned([at[0] + Math.sin(yaw) * w, at[1] + WALL.brick[1], at[2] + Math.cos(yaw) * w], yaw)
    site.draw((s) => heavy(s, f), { solid: true, floor: 'stone' })
  }
  for (const pool of p.pools) {
    bridge(site, pool)
    site.actor(poolActor(pool, (s) => prey(s.game as Rules | null), (s) => { if (s.game) (s.game as Rules).bitten = s.tick }))
  }
  p.rooms.forEach((name, i) => { if (name === 'todo') dry(site, i) })
  if (p.holes.length) site.draw((s) => p.holes.forEach(({ at, r }, k) => {
    const n = 26
    const edge = (i: number): V3 => {
      const a = (i / n) * Math.PI * 2, q = r * (1 + 0.035 * Math.sin(i * 2.3 + k) + 0.02 * Math.sin(i * 5.1))
      return [at[0] + Math.cos(a) * q, at[1] + 0.03, at[2] + Math.sin(a) * q]
    }
    s.room(n * 3)
    for (let i = 0; i < n; i++) for (const q of [[at[0], at[1] + 0.03, at[2]] as V3, edge((i + 1) % n), edge(i)]) s.corner(q[0], q[1], q[2], 0, 1, 0, HOLE, STUFF.flat)
    const lane = LANES.find((l) => Math.abs(l.uw(at)[1]) < 14)!
    pen(s, down(turned([at[0], at[1] + 0.04, at[2]], lane.yaw)), 'HOLE', { high: 1.7, colour: PAPER, seed: k + 2 })
  }))
  if (p.ramps.length) {
    site.draw((s) => p.ramps.forEach((r) => wedge(s, r)), { solid: true, floor: 'card' })
    site.draw((s) => p.ramps.forEach((r, k) => {
      const tilt = Math.atan2(r.high, r.long)
      const f = turned([r.at[0] + Math.cos(r.yaw) * r.long * 0.45, r.at[1] + r.high * 0.45 + 0.02, r.at[2] - Math.sin(r.yaw) * r.long * 0.45], r.yaw, 0, tilt)
      pen(s, down(f), 'RAMP', { high: 1.3, seed: k + 1 })
    }))
  }
  site.actor(flatsActor(p.flats, middle))
  site.actor(greensActor(p.greens, middle))
  if (p.flight) {
    site.actor(flightActor(p, (s) => !!(s.game as Rules | null)?.boxes, (s, hits) => { if (s.game) rammed(s.game as Rules, s, hits) }))
    site.actor(trafficActor())
  }
  site.actor(sunActor(p, (s) => hunted(s), (s) => { if (s.game) flatten(s.game as Rules, s) }, (s) => { if (s.game) (s.game as Rules).dark = s.tick }))
  LANES.forEach((l, i) => {
    const [x, , z] = l.at(6, 0)
    site.spot(`lane${i + 1}`, x, z, l.yaw, PLATE.top)
    site.way({ id: `lane${i + 1}`, points: p.way[i]! })
  })
  site.spot('start', START.at[0], START.at[2], START.yaw, PLATE.top)
}

/** On the bridge it cannot have him. */
const prey = (r: Rules | null): number => (r && r.dry < 0.2 ? r.wet : 0)

const maps = new Map<number, MapDef>()
export function mapOf(round: number): MapDef {
  let m = maps.get(round)
  if (m) return m
  const plan = planOf(round)
  const place: Place = { id: 'plate', file: 'CAR GAME (1)', x: PLATE.x, z: PLATE.z, rx: PLATE.rx, rz: PLATE.rz, build: (site) => lay(site, plan) }
  m = {
    id: `carGame.${round}`, half: 300, cell: 4, sea: null, land: () => NaN, paint: () => NOWHERE, places: [place],
    weather: { top: [0.498, 0.663, 0.906], low: [0.827, 0.898, 0.973], sun: [-0.5, 0.78, 0.36], glow: [1.08, 1.05, 0.98], shade: [0.66, 0.69, 0.86], haze: [110, 520], clouds: 0, rain: 0 },
    start: START,
  }
  maps.set(round, m)
  return m
}
