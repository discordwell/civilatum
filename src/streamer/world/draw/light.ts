// The light and the air: which there is where the eye stands, and the block of numbers every shader reads.
import { hex, smooth, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye, Look, State, Style, Weather, World } from '../types'
import { waterAt } from '../ride/water'
import type { GL } from './gpu'

const toSun = (round: number, high: number): V3 =>
  [Math.cos(high) * Math.cos(round), Math.sin(high), Math.cos(high) * Math.sin(round)]

const day: Weather = {
  top: hex(0x2f9df0), low: hex(0xcfeefb), sun: toSun(2.5, 0.78), glow: [1.13, 1.08, 0.98], shade: [0.72, 0.77, 0.98],
  haze: [36, 440], clouds: 0.6, rain: 0,
}
/** A light that suits each style, for whoever has none of his own: a map's `weather`, or `Look.weather` over a map made for another one. */
export const LIGHTS: Readonly<Record<Style, Weather>> = {
  trash: day,
  grey: { ...day, top: hex(0xe3e7ec), low: hex(0xf3f5f7), glow: [1.04, 1.03, 1.02], shade: [0.82, 0.84, 0.9], haze: [30, 260], clouds: 0 },
  1985: { ...day, top: hex(0x4a63d8), low: hex(0x9fd3e6), sun: toSun(2.3, 0.62), glow: [1.12, 1.05, 0.92], shade: [0.6, 0.52, 0.72], haze: [90, 700], clouds: 0.5 },
  card: { ...day, top: hex(0xd5d2cb), low: hex(0xe9e6df), sun: toSun(2.4, 0.86), glow: [1.08, 1.04, 0.97], shade: [0.72, 0.7, 0.74], haze: [60, 420], clouds: 0.6 },
  toy: { ...day, top: hex(0x1a86f2), low: hex(0xb9e9ff), sun: toSun(2.6, 1), glow: [1.14, 1.11, 1.02], shade: [0.68, 0.78, 1.04], haze: [80, 760], clouds: 0.75 },
  sunset: { ...day, top: hex(0x5a2a86), low: hex(0xffb04a), sun: toSun(-0.5, 0.2), glow: [1.28, 0.9, 0.62], shade: [0.62, 0.45, 0.8], haze: [40, 440], clouds: 0.5 },
  storm: { ...day, top: hex(0x43306e), low: hex(0xe0583c), sun: toSun(0.35, 0.3), glow: [1.12, 0.7, 0.55], shade: [0.5, 0.42, 0.66], haze: [30, 400], clouds: 1, rain: 0.7 },
}

/** Metres round a place over which its light comes in. */
const BLEND = 45

type Mutable = { -readonly [K in keyof Weather]: Weather[K] }
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const mix3 = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]

/** What a clear night makes of any light. */
const NIGHT = { top: hex(0x101a4a), low: hex(0x3f5fae), glow: [0.52, 0.62, 0.95], shade: [0.2, 0.24, 0.5] } as const

/** The light where the eye is: the map's, near a place with one of its own more and more that, and over all of it what the look asks for. */
export function weather(w: World, at: V3, look: Look, night = 0): Weather {
  const out: Mutable = { ...w.map.weather }
  // Raking light across the ring road. A place with its own sun still takes over.
  if (w.map.id === 'island') out.sun = [-0.56, 0.64, -0.49]
  for (const { light, x, z, rx, rz } of w.map.places) {
    if (!light) continue
    const far = Math.hypot(Math.max(0, Math.abs(at[0] - x) - rx), Math.max(0, Math.abs(at[2] - z) - rz))
    const u = smooth(1 - far / BLEND)
    if (!u) continue
    // The sun one sees goes over with the light, where one of the two has a sun of its own to look at.
    const seen = out.disc ?? out.sun
    if (light.disc || out.disc) out.disc = mix3(seen, light.disc ?? light.sun ?? seen, u)
    for (const k of ['top', 'low', 'sun', 'glow', 'shade'] as const) if (light[k]) out[k] = mix3(out[k], light[k], u)
    for (const k of ['clouds', 'rain'] as const) if (light[k] !== undefined) out[k] = mix(out[k], light[k], u)
    if (light.haze) out.haze = [mix(out.haze[0], light.haze[0], u), mix(out.haze[1], light.haze[1], u)]
  }
  Object.assign(out, look.weather)
  if (night > 0) for (const k of ['top', 'low', 'glow', 'shade'] as const) out[k] = mix3(out[k], NIGHT[k], smooth(night))
  // From high above one looks down through less of it.
  const over = Math.max(0, at[1] - 60)
  out.haze = [out.haze[0] + over, out.haze[1] + over * 1.6]
  // Treat a place's sun as a compass bearing and an hour. Let sunsets go on down to the horizon.
  if (look.style !== '1985' && look.style !== 'grey') {
    const [x, y, z] = out.sun
    const reach = Math.hypot(x, z)
    const hour = Math.atan2(y, reach)
    const high = Math.max(0.19, Math.min(hour, 0.48 + 0.12 * hour))
    out.sun = reach > 1e-4 ? [x, Math.tan(high) * reach, z] : toSun(2.5, high)
    // White balance for daylight. Keep the colour of the lamp, dusk and rain.
    const clear = smooth((out.low[2] - 0.53) * 3) * smooth((out.glow[0] - 0.75) * 3)
    out.glow = mix3(out.glow, [1.09, 1.045, 0.986], clear * 0.68)
    out.shade = mix3(out.shade, [0.67, 0.749, 0.94], clear * 0.55)
  }
  const l = Math.hypot(...out.sun) || 1
  out.sun = [out.sun[0] / l, out.sun[1] / l, out.sun[2] / l]
  return out
}

export const MOST_PLACES = 12
export const MOST_BEAMS = 6
/** How every shader calls these numbers. In vec4s, as std140 lays them. */
export const AIR = `
layout(std140) uniform Air {
  mat4 sunNear, sunFar;
  vec4 eyeTime;    // the eye, seconds
  vec4 keyWind;    // towards the sun, how much things sway
  vec4 topClouds;
  vec4 lowRain;
  vec4 glowFrom;   // what the sun paints; where the haze begins
  vec4 shadeTo;    // what lies in the shadow; where it is all haze
  vec4 foot;       // where he stands, how near it is under him
  vec4 sizes;      // a texel of the near and of the wide shadow, a pixel at a metre, the sea
  vec4 lay;        // the land: half its side, a cell, points on a side; how broad he is
  vec4 discNight;  // towards the sun one sees; 1 at night
  vec4 heart;      // what has to stay in sight; 1 if anything has
  vec4 eaten;      // the storm's front: where in x, which way (0: there is none), metres of grey, metres over which its squares drop out
  vec4 tide;       // how high the water stands where he is; how flat the sun is pressed; the way he faces, and how bright the lamp on his helmet is
  vec4 lens;       // quality, penumbra, bounced light, detail
  vec4 motion;     // velocity along the ground, seconds of wake, spare
  vec4 beams[${MOST_BEAMS * 2}]; // headlights, two for each car: from where, and how far (0: no more of them); the way they shine, level
  vec4 spots[${MOST_PLACES}]; // each place: its middle, its reach, how finished
};
#define eye eyeTime.xyz
#define time eyeTime.w
#define key keyWind.xyz
#define top topClouds.xyz
#define low lowRain.xyz
#define glow glowFrom.xyz
#define shade shadeTo.xyz
`
/** Before the places come so many vec4s. */
const HEAD = 15 + MOST_BEAMS * 2
const FLOATS = 32 + HEAD * 4 + MOST_PLACES * 4
const NO_SEA = -1e6

export interface Air {
  set(w: World, s: State, look: Look, sky: Weather, from: Eye, near: Float32Array, wide: Float32Array,
    texels: readonly [number, number], pixel: number, lens: readonly number[]): void
  dispose(): void
}

export function air(gl: GL): Air {
  const buffer = gl.createBuffer()
  const d = new Float32Array(FLOATS)
  // Where there is no place everything is finished.
  for (let i = 0; i < MOST_PLACES; i++) d[32 + (HEAD + i) * 4 + 3] = 1
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
  gl.bufferData(gl.UNIFORM_BUFFER, d.byteLength, gl.DYNAMIC_DRAW)
  return {
    set(w, s, look, sky, from, near, wide, texels, pixel, lens) {
      d.set(near, 0)
      d.set(wide, 16)
      const { ride } = s
      const put = (i: number, v: readonly number[], last: number) => {
        d.set(v, 32 + i * 4)
        d[32 + i * 4 + 3] = last
      }
      put(0, from.at, s.tick / 60)
      put(1, sky.sun, look.calm ? 0.15 : 1)
      put(2, sky.top, sky.clouds)
      put(3, sky.low, sky.rain)
      put(4, sky.glow, sky.haze[0])
      put(5, sky.shade, sky.haze[1])
      put(6, ride.at, s.fall ? 0 : Math.exp(-ride.air / 9))
      put(7, [texels[0], texels[1], pixel], w.map.sea ?? NO_SEA)
      put(8, [w.land.half, w.land.cell, w.land.side], ride.kind === 'wheel' ? 1 : 2.4)
      const { disc = sky.sun } = sky
      const wet = s.fall?.him.at ?? ride.at
      const l = Math.hypot(...disc) || 1
      put(9, [disc[0] / l, disc[1] / l, disc[2] / l], s.night ?? 0)
      put(10, from.on ?? [0, 0, 0], from.on ? 1 : 0)
      const { front } = look
      put(11, front ? [front.x, front.way, front.grey ?? 45] : [0, 0, 1], front?.drops ?? 20)
      // At night, on the cheese, his lamp is lit.
      const lit = ride.kind === 'wheel' && !s.fall && !s.held ? s.night ?? 0 : 0
      put(12, [waterAt(w, wet[0], wet[2]) ?? NO_SEA, sky.flat ?? 0, ride.yaw], lit)
      d.set(lens, 32 + 13 * 4)
      const v = ride.kind === 'wheel' ? ride.v : 0, side = ride.kind === 'wheel' ? ride.side : 0
      const a = Math.cos(ride.yaw), b = Math.sin(ride.yaw)
      put(14, [a * v + b * side, a * side - b * v, Math.min(1.2, s.tick / 60)], 0)
      const beams = [...(look.beam ? [look.beam] : []), ...(look.beams ?? []), ...w.actors.flatMap((a) => (a.shines && s.cast[a.id] !== undefined ? a.shines(s.cast[a.id], s) : []))]
      for (let i = 0; i < MOST_BEAMS; i++) {
        const { at = [0, 0, 0], way: [x, z] = [1, 0], reach = 0 } = beams[i] ?? {}
        put(15 + i * 2, at, reach)
        put(16 + i * 2, [x, 0, z], 0)
      }
      w.map.places.slice(0, MOST_PLACES).forEach((p, i) => {
        const done = look.style === 'grey' ? 0 : look.finish?.[p.id] ?? 1
        put(HEAD + i, [p.x, p.z, p.rx ? Math.hypot(p.rx, p.rz) : w.map.half * 1.2], done)
      })
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d)
    },
    dispose: () => gl.deleteBuffer(buffer),
  }
}
