import { add, atIn, lerp, smooth, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Loaded } from '../../builds/worldGame'
import { progress } from '../../builds/titles/frame'
import { pair, standing } from '../../roll/pose'
import { FACES, turnsInto } from '../../world/hero/faces'
import { newWheel } from '../../world/ride/state'
import { heightAt } from '../../world/solid'
import { drawGreg, topAt } from '../../world/alp/folk/shapes/ox'
import { GREG } from '../../world/alp/places/meadow/plan'
import { lightAt, towards } from '../../world/alp/hours'
import type { Eye, Look, MapDef, State, Style, World } from '../../world/types'
import { launch } from '../timing'
import { framed, inShop, PAGE } from './layout'

export interface Shown {
  s: State
  eye: Eye
  look: Look
  more?: (sink: Sink) => ReturnType<typeof drawGreg>
}

const RAD = Math.PI / 180
const UP: V3 = [0, 1, 0]
const ox = turned(GREG.at, GREG.yaw)
const shoulder = atIn(ox, [2.98, topAt(2.98) - 0.04, 0.43])
const firstLight = lightAt(0.06)
const dawn = lightAt(0.04)
const dusk = lightAt(0.652)

function eye(at: V3, on: V3, pan: number, tilt: number, wide: number, soft: number): Eye {
  return { at, on, aim: add(at, towards(pan, tilt), 10), wide, up: UP, both: true, soft }
}

function turf(w: World, x: number, z: number, lift = 0): V3 {
  return [x, heightAt(w.land, x, z) + lift, z]
}

function close(w: World, s: State, t: number, shape: number): Eye {
  const pan = 33, depth = 4.1, mark = turf(w, 14, 199)
  const forward = towards(pan, 0), across = towards(pan + 90, 0)
  const [x, , z] = add(mark, forward, -depth)
  const speed = 8.4, along = (t - launch.pass) * speed
  const [a, , b] = add(add(mark, forward, -0.55), across, along)
  s.ride = {
    ...newWheel({ at: turf(w, a, b), yaw: (270 - pan) * RAD }),
    v: speed, turn: 2.03 + along, lean: 0.045, floor: 'grass',
  }
  const narrow = smooth((1.2 - shape) / 0.74)
  const passes = smooth((t - launch.pass + 0.56) / 0.32) - smooth((t - launch.pass - 0.28) / 0.39)
  const focus = add(add(mark, across, 1.4), forward, -passes)
  return eye(turf(w, x, z, 0.8), focus, pan, 6 + narrow * 4, 0.75 + narrow * 0.45, 1.85)
}

function wide(w: World, s: State, t: number, shape: number): Eye {
  const d = t - launch.rim, speed = 7.6, along = speed * d
  const foot = turf(w, 102 - along, 198)
  s.ride = {
    ...newWheel({ at: foot, yaw: Math.PI }),
    v: speed, turn: 2 + along, lean: -0.03, floor: 'grass',
  }
  const narrow = smooth((1.4 - shape) / 0.95)
  const pan = 62 + 12 * narrow
  const ahead = towards(pan, 0), across = towards(pan + 90, 0)
  const lead = (4.8 - 1.1 * d) * Math.min(1, shape / 1.55)
  const at = add(add(add(foot, ahead, -24.5), across, lead), UP, 7.2)
  return eye(at, foot, pan, -3.6 + narrow, 0.94 + narrow * 0.14, 0.16)
}

const smile = { ...FACES.glad, low: 0.21, wide: 0.2, shut: 0, mouth: 0.36 }

function turns(s: State, d: number, life: number) {
  const ears = smooth((d - 0.57) / 0.17)
  const sees = smooth((d - 0.78) / 0.25)
  const head = smooth((d - 0.81) / 0.68), body = smooth((d - 0.93) / 0.71)
  const smiles = smooth((d - 1.35) / 0.46)
  const lift = Math.sin(head * Math.PI)
  s.lead = {
    much: 1,
    pose: {
      ...standing(), ...turnsInto(FACES.wonders, smile, smiles),
      mine: 1, gaze: [-2, 4, -8], you: sees,
      yaw: lerp(0.62, -0.36, body), hips: lerp(0.24, -0.17, body),
      turn: lerp(0.78, -0.52, head), nod: 0.18 - head * 0.16 - 0.18 * lift,
      cock: -0.08 + 0.18 * smiles + 0.024 * Math.sin(life * 2.5),
      up: 0.55 + 0.024 * Math.sin(life * 3.1) - 0.09 * lift,
      hands: pair(0.56, 0.05 + 0.09 * ears, 0.39 - 0.28 * smiles),
      ears: 0.06 + 0.75 * ears - 0.43 * body, lop: 0.25 * (ears - body),
      lift: 0.4 + 0.3 * lift, wag: 0.24,
    },
  }
}

// The canvas still covers the whole window. The page crops it first to Release, then to the shop cover.
function aperture(t: number, shape: number) {
  if (t < launch.back) return shape
  const box = framed(t)
  if (!box) return shape
  const scale = Math.min(shape / PAGE.w, 1 / PAGE.h)
  return lerp(box.on.w * scale, shape, box.all) / lerp(box.on.h * scale, 1, box.all)
}

function portrait(s: State, t: number, life: number, shape: number, narrow: number): Eye {
  const d = t - launch.withGreg, inwards = smooth(d / 2.6)
  const frame = aperture(t, shape), shop = inShop(t)
  const height = shop ? 1.42 : 1.12 + narrow * 0.16
  const distance = 7.52 - inwards * 0.57
  // The shop holds the canvas at 24% across. Pan back to the two faces while the page is edge-on.
  const crop = shop ? 0.26 * Math.max(0, shape - frame) : 0
  const lead = shop ? 1.95 : 1.05 - narrow * 0.53
  const bearing = 68 - narrow * 8 - 12 * crop
  const pan = bearing - Math.atan(lead / distance - height * crop) / RAD
  const tilt = shop ? 6.5 : 8.8 - narrow * 9.1
  const at = add(add(shoulder, towards(bearing, 0), -distance), UP, 1.48)
  const foot = add(shoulder, UP, 0.1 * Math.sin(life * 1.1))
  s.ride = {
    ...newWheel({ at: foot, yaw: (239 - bearing) * RAD }),
    v: 0, turn: 2.01, lean: 0.025 * Math.sin(life * 2.1), floor: 'cloth',
  }
  turns(s, d, life)
  const angle = 2 * Math.atan(height * Math.max(1, frame / shape) / 2)
  return eye(at, foot, pan, tilt, angle, 0.69 - 0.25 * narrow)
}

function chewing(sink: Sink, t: number, life: number, narrow: number) {
  const d = t - launch.withGreg
  const heard = smooth((d - 0.38) / 0.3) - smooth((d - 1.47) / 0.8)
  const bite = life * Math.PI * 2 / 0.9
  return drawGreg(sink, ox, {
    now: life, turn: 1.94 - 0.23 * narrow + 0.025 * Math.sin(life * 1.2),
    nod: 0.36 - 0.12 * narrow + 0.022 * Math.cos(bite), tilt: -0.03 - 0.05 * narrow,
    chew: Math.max(0, Math.sin(bite)), slide: Math.sin(bite - 0.9), ring: 0.1 * Math.sin(bite),
    earL: 0.38 + 0.77 * heard, earR: 0.26 + 0.23 * heard, hang: 0.12 - 0.34 * heard,
    lids: 0.21 - 0.1 * heard, up: 0.16,
  })
}

export const REVEALS: {
  map: () => Promise<MapDef>
  style: Style
  director: (w: World, create: Loaded['create']) => (t: number, life: number, shape: number) => Shown
} = {
  map: () => import('../../world/alp/map').then(m => m.alp),
  style: 'alp',
  director(w, create) {
    const s = create(w, { seed: 3, bugs: [], ride: 'wheel', at: w.spots['edge.view']!, found: [] })
    Object.assign(s, { auto: true, held: 'launch', gear: { head: 'helmet' } })
    let previous = -1, aspect = 0
    return (t, life, shape) => {
      const shot = t < launch.rim ? 0 : t < launch.withGreg ? 1 : 2
      const hour = shot === 0 ? firstLight : shot === 1 ? dawn : dusk
      const look = { hour, cut: previous !== shot || aspect !== shape }
      previous = shot
      aspect = shape
      s.night = hour.night
      s.tick = 900 + Math.floor(life * 60)
      s.lead = null
      if (shot === 0) return { s, look, eye: close(w, s, t, shape) }
      if (shot === 1) return { s, look, eye: wide(w, s, t, shape) }
      const narrow = smooth((1.16 - shape) / 0.7) * (1 - smooth((t - launch.back) / 0.6))
      const eye = portrait(s, t, life, shape, narrow)
      return { s, look, eye, more: sink => chewing(sink, t, life, narrow) }
    }
  },
}

export function Title({ t }: { t: number }) {
  if (t < launch.title || t >= launch.back) return null
  const appears = smooth(progress(t, launch.title, 0.66)), goes = smooth(progress(t, launch.back - 0.22, 0.22))
  return <p className="st-title" style={{ opacity: appears * (1 - goes) }}>BIG CHEESE</p>
}
