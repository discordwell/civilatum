// The light and the air: which there is where the eye stands, and the block of numbers every shader reads.
import { clamp, hex, smooth, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Place, State, Style, Weather, World } from '../types'
import { flameAt } from '../alp/hours'
import { bodiesNear } from '../ride/bodies'
import { groundAt } from '../ride/ground'
import { cheeseOf } from '../ride/skid'
import { drowned, waterAt } from '../ride/water'
import { conesOf, MOST_CONES } from './cones'
import { CUTS } from './cuts'
import type { GL } from './gpu'
import { MOST_SKIES, skies } from './heavens'
import type { Reading } from './reading'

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
  alp: { ...day, top: hex(0x3576d2), low: hex(0xfbdcb8), sun: toSun(0.7, 0.4), glow: [1.16, 1, 0.8], shade: [0.5, 0.58, 0.84], haze: [110, 900], clouds: 0.25 },
  storm: { ...day, top: hex(0x43306e), low: hex(0xe0583c), sun: toSun(0.35, 0.3), glow: [1.12, 0.7, 0.55], shade: [0.5, 0.42, 0.66], haze: [30, 400], clouds: 1, rain: 0.7 },
}

/**
 * What a style makes of the light it is given, as somebody who paints films would: how low the sun stands (of the height it was given), how strong and how warm it is, how
 * strong the sky, how much light the film gets, how much dust hangs in the air, how bright that is, and
 * how golden at its foot. The numbers of a `Weather` are colours as one mixes them; from here on they are light.
 */
interface Mood { high: number; sun: number; warm: RGB; dome: number; cool: RGB; film: number; dust: number; air: number; gold: number }
const film: Mood = { high: 0.46, sun: 1.9, warm: [1.2, 0.96, 0.64], dome: 1, cool: [1.05, 1.02, 0.92], film: 0.56, dust: 1, air: 1.55, gold: 0.12 }
const MOODS: Readonly<Record<Style, Mood>> = {
  trash: film,
  // Its hours say all of it themselves (alp/hours.ts).
  alp: { ...film, high: 1, sun: 1.75, warm: [1, 1, 1], cool: [1, 1, 1], film: 0.62, air: 1, gold: 0 },
  grey: { high: 0.7, sun: 0.95, warm: [1.04, 1, 0.94], dome: 0.62, cool: [1, 1, 1], film: 0.82, dust: 0, air: 1.35, gold: 0 },
  1985: { high: 1, sun: 0.72, warm: [1, 1, 1], dome: 0.72, cool: [1, 1, 1], film: 1, dust: 0, air: 1, gold: 0 },
  card: { high: 0.66, sun: 1.5, warm: [1.1, 0.99, 0.82], dome: 0.72, cool: [1, 1, 1], film: 0.72, dust: 0.35, air: 1.45, gold: 0.1 },
  toy: { high: 0.5, sun: 1.7, warm: [1.12, 0.99, 0.76], dome: 0.8, cool: [1.04, 1.02, 0.94], film: 0.62, dust: 0.7, air: 1.55, gold: 0.08 },
  sunset: { high: 0.85, sun: 1.8, warm: [1.14, 0.96, 0.76], dome: 1.25, cool: [1.05, 1, 0.92], film: 0.72, dust: 1.3, air: 1.2, gold: 0 },
  storm: { high: 0.9, sun: 1.6, warm: [1.05, 0.95, 0.85], dome: 0.9, cool: [1, 1, 1], film: 0.7, dust: 0.8, air: 1.1, gold: 0 },
}
/** The light here and now, what the film makes of it, and how much of a night it is here. */
export type Sky = Weather & { mood: Mood; night: number }
/** Paint as light. */
const lin = (c: number): number => (c <= 0 ? 0 : c * (c * (c * 0.305306 + 0.682171) + 0.012523))
const light3 = (c: RGB, k: number, tint: RGB = [1, 1, 1]): RGB => [lin(c[0]) * k * tint[0], lin(c[1]) * k * tint[1], lin(c[2]) * k * tint[2]]

/** Metres round a place over which its light comes in. */
const BLEND = 45

/** Down there all that is far is green, and one does not see far; near by everything has its own colours, and the light has come through waves (shade.ts, mirrorball). */
const DEEP: Partial<Weather> = { top: [0.04, 0.5, 0.62], low: [0.1, 0.56, 0.62], sun: [0.25, 1, 0.2], glow: [0.92, 1.02, 1.1], shade: [0.5, 0.72, 0.8], haze: [7, 50], clouds: -0.25, rain: 0 }

type Mutable = { -readonly [K in keyof Weather]: Weather[K] }
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const mix3 = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]

/** What a clear night makes of any light. */
const NIGHT = { top: hex(0x0b1240), low: hex(0x3a5fb0), glow: [0.4, 0.5, 0.84], shade: [0.25, 0.27, 0.58] } as const

/** How near a point is to a place, for its light: 1 in it, 0 far from it. */
export const nearOf = ({ x, z, rx, rz }: Pick<Place, 'x' | 'z' | 'rx' | 'rz'>, at: V3): number =>
  smooth(1 - Math.hypot(Math.max(0, Math.abs(at[0] - x) - rx), Math.max(0, Math.abs(at[2] - z) - rz)) / BLEND)

/** The light where the eye is: the map's, near a place with one of its own more and more that, and over all of it what the look asks for. */
export function weather(w: World, at: V3, look: Look, night = 0, s?: State): Sky {
  const { hour } = look, out: Mutable = { ...w.map.weather, ...hour?.light }
  // How much of the hour there is here: none where time stands still.
  let hours = 1
  for (const place of w.map.places) {
    const { light, now, timeless } = place
    if (!light) continue
    // One that has a light only now and then (the cellar of the alp, while he is in it) has none the rest of the time, nor any hour of its own.
    const here = s && now ? now(s) : null
    if (now && !here && !Object.keys(light).length) continue
    const u = (look.lit?.[place.id] ?? nearOf(place, at)) * (!hour ? 1 : timeless ? (1 - (hour.over ?? 0)) * (timeless === 'day' ? 1 - hour.night : 1) : hour.own)
    if (!u) continue
    const own = here ? { ...light, ...here } : light
    if (own.flat) out.flat = own.flat * u
    if (timeless) hours *= 1 - u
    // The sun goes its way over all the others.
    const lit: Partial<Weather> = !hour ? own : timeless ? { ...w.map.weather, ...own } : { ...own, sun: undefined }
    // The sun one sees goes over with the light, where one of the two has a sun of its own to look at.
    const seen = out.disc ?? out.sun
    if (lit.disc || out.disc) out.disc = mix3(seen, lit.disc ?? lit.sun ?? seen, u)
    for (const k of ['top', 'low', 'sun', 'glow', 'shade'] as const) if (lit[k]) out[k] = mix3(out[k], lit[k], u)
    for (const k of ['clouds', 'rain'] as const) if (lit[k] !== undefined) out[k] = mix(out[k], lit[k], u)
    if (lit.wet) out.wet = mix(out.wet ?? 0, lit.wet, u)
    if (lit.haze) out.haze = [mix(out.haze[0], lit.haze[0], u), mix(out.haze[1], lit.haze[1], u)]
  }
  const mood = MOODS[look.style ?? 'trash'], { weather: other, turned } = s && drowned(w, s, at) ? { weather: DEEP, turned: undefined } : look
  if (mood === film) out.haze = [Math.max(CLEAR, out.haze[0]), out.haze[1]]
  // Late light and long shadows.
  let high = hour ? mix(mood.high, 1, hours) : mood.high
  if (other && turned !== undefined) {
    // Somebody has a light of his own and comes over with it: his sun stands where he says.
    const [x, y, z] = out.sun
    out.sun = [x, y * high, z]
    high = 1
    for (const k of ['top', 'low', 'sun', 'glow', 'shade'] as const) if (other[k]) out[k] = mix3(out[k], other[k], turned)
    for (const k of ['clouds', 'rain'] as const) if (other[k] !== undefined) out[k] = mix(out[k], other[k], turned)
    if (other.haze) out.haze = [mix(out.haze[0], other.haze[0], turned), mix(out.haze[1], other.haze[1], turned)]
    hours *= 1 - turned
  } else Object.assign(out, other)
  // The night of the hour does not come where it is always the same one; the one of the switch does.
  night = Math.min(1, night - Math.min(night, hour?.night ?? 0) * (1 - hours))
  if (night > 0 && look.style !== 'alp') for (const k of ['top', 'low', 'glow', 'shade'] as const) out[k] = mix3(out[k], NIGHT[k], smooth(night))
  // From high above one looks down through less of it.
  const over = Math.max(0, at[1] - 60)
  out.haze = [out.haze[0] + over, out.haze[1] + over * 1.6]
  const l = Math.hypot(...out.sun) || 1
  // The moon may stand higher.
  const [x, y, z] = [out.sun[0] / l, (out.sun[1] / l) * mix(high, look.style === 'alp' ? 1 : 0.85, smooth(night)), out.sun[2] / l]
  const n = Math.hypot(x, y, z) || 1
  out.sun = [x / n, y / n, z / n]
  return { ...out, night, mood: hour?.mood ? { ...mood, ...Object.fromEntries(Object.entries(hour.mood).map(([k, v]) => [k, mix(mood[k as 'sun'], v, hours)])) } : mood }
}

/** Nothing nearer than this is paler for the air before it. */
const CLEAR = 40
/** The lamp that somebody holds for him, beside the camera: so far round towards the side the sun is on, and so high. */
const BESIDE = 0.7, OVER = 0.61
/**
 * Towards that lamp, from him. It is only for him and his cheese and throws no shadow (felt.ts). Straight into the sun or straight away from it there is no side for it to be on: it goes over from one to the other there and
 * does not jump.
 */
export function lantern(eye: V3, him: V3, sun: V3): V3 {
  const a = Math.atan2(eye[2] - him[2], eye[0] - him[0]), round = Math.sin(Math.atan2(sun[2], sun[0]) - a)
  const b = a + BESIDE * Math.max(-1, Math.min(1, round * 2.2))
  return [Math.cos(OVER) * Math.cos(b), Math.sin(OVER), Math.cos(OVER) * Math.sin(b)]
}
/**
 * The dark under his cheese, at every hour and in any shade: the point of the ground straight below it, how dark it is there, and how many times its size. Where it stands it is a small dark oval; the higher it flies the wider and the
 * weaker, and it stays where he will come down: so a still picture says that he flies.
 */
export function touch(w: World, s: State): { at: V3; dark: number; large: number } {
  const { ride, fall } = s, [x, y, z] = fall && ride.kind === 'wheel' ? cheeseOf(s, fall).at : ride.at
  // Fallen over it lies there, broad, with its middle a hand above the ground.
  const flies = ride.air > 0 || !!fall, foot = fall ? 0.5 : 0
  const level = flies ? groundAt(w, bodiesNear(w, s), x, y + 0.2, z)?.y : y
  if (level === undefined || (fall && ride.kind === 'car')) return { at: [x, y, z], dark: 0, large: 1 }
  const high = Math.max(0, y - foot - level)
  return { at: [x, level, z], dark: high < 3 ? 0.75 - 0.15 * high : 0.3 * Math.exp((3 - high) / 5), large: (fall ? 1.35 : 1) + 0.2 * Math.min(high, 6) }
}
/** What the sun and the sky give, as the shaders count it. */
export function shines(sky: Sky): { glow: RGB; shade: RGB } {
  const { mood } = sky, night = smooth(sky.night)
  return { glow: light3(sky.glow, mix(mood.sun, 1.1, night), mix3(mood.warm, [1, 1, 1], night)), shade: light3(sky.shade, mix(mood.dome, 0.9, night), mood.cool) }
}
/** How much light the film gets. */
export const exposure = ({ mood, night }: Sky, { blaze = 0 }: Look): number => mix(mood.film, 0.92, smooth(night)) * (1 + 0.12 * blaze)

export const MOST_PLACES = 12
export const MOST_BEAMS = 6
/**
 * How much of the lamp on his helmet and of the headlights there is in the air at a point: what one sees of a light at night before it falls on anything. Each cone is brightest
 * along its middle and near where it comes from.
 */
export const RAYS = `
vec3 inAir(vec3 p){
  vec3 sum=vec3(0.);
  if(tide.w>0.){
    vec2 to=vec2(cos(tide.z),-sin(tide.z));
    vec3 d=p-foot.xyz-vec3(to.x*.5,3.,to.y*.5);
    float r=max(length(d),.05), in_=dot(d/r,vec3(to.x*.985,-.174,to.y*.985));
    sum+=vec3(3.,2.1,1.05)*tide.w*smoothstep(.86,.985,in_)*exp(-r*.13)/(1.+r*r*.03);
  }
  for(int i=0;i<${6};i++){
    vec4 from=beams[i*2];
    if(from.w<=0.) break;
    vec3 way=vec3(beams[i*2+1].x,-.03,beams[i*2+1].z), d=p-from.xyz;
    float r=max(length(d),.05), in_=dot(d/r,way);
    sum+=vec3(2.6,1.75,.8)*smoothstep(.9,.99,in_)*exp(-r*.1)/(1.+r*r*.02);
  }
  return sum;
}`

/** How every shader calls these numbers. In vec4s, as std140 lays them. */
export const AIR = `
// For an upper half too, also where it is one for every style (a shadow) and nobody has said which.
#ifdef AS_ALP
#if AS_ALP
#define ON_ALP
#endif
#endif
layout(std140) uniform Air {
  mat4 sunNear, sunFar;
  vec4 eyeTime;    // the eye, seconds
  vec4 keyWind;    // towards the sun, how much things sway
  vec4 topClouds;  // the sky overhead, as light (as are the next three)
  vec4 lowRain;    // the sky at its foot
  vec4 glowFrom;   // what comes from the sun; where the haze begins
  vec4 shadeTo;    // what comes from the sky; where it is all haze
  vec4 foot;       // where he stands, how near it is under him
  vec4 sizes;      // a texel of the near and of the wide shadow, a pixel at a metre, the sea
  vec4 lay;        // the land: half its side, a cell, points on a side; how broad he is
  vec4 discNight;  // towards the sun one sees; 1 at night
  vec4 heart;      // what has to stay in sight; 1 if anything has, and more where the wires before it are gone (to 2: all); 3 while time stands still
  vec4 eaten;      // the storm's front: where in x, which way (0: there is none), metres of grey, metres over which its squares drop out
  vec4 tide;       // how high the water stands where he is; how flat the sun is pressed; the way he faces, and how bright the lamp on his helmet is
  vec4 overhead;   // the picture of the world from above: its middle in x and z, half a side (0: there is none); how wet everything is
  vec4 film;       // how much light the film gets; how fine the picture may be, 0 to 2; dust in the air; how wide the eye is open
  vec4 well;       // a basket he is in, round (0, 0): how wide, from which height it is dark to which it is light, and how much of all that there is (0: none); on the alp its first three are the gap of the cellar door (alp/shaft.ts)
  vec4 lampAt;     // one lamp, and how far it reaches (0: none)
  vec4 lampHue;    // the light it gives; how bright the mirror ball on his head is, -1: we are under water
  vec4 moment;     // how great the moment is, 0 to 1 (Look.blaze); how far it has gone over from the writing before to the one that is read now, and 1 while nothing is written on anything (reading.ts, CHECKED); the fourth: leaves right before the eye are not there (Eye.near)
  vec4 touch;      // the dark under his cheese: the point of the ground straight below it, and how dark it is there
  vec4 lantern;    // towards the lamp somebody holds for him and his cheese, and for nobody else; and how large that dark is
  vec4 sunray;     // a ray of sun that runs through one of the lights from above: through which one, how far it is, 0 to 1, and which way
  vec4 again;      // where the last pictures are mixed into this one (steady.ts): how far on its dither and its discs are, 0 to 1; what the steps from point to point are to be taken by, 1 or less; 1 and more if they are, and a pixel has one sample, and how many of four pictures it has been since; and how much finer than its points what is painted may be, as steps of the smaller copies of a picture (0, or less than that)
  vec4 cones[${MOST_CONES * 2}]; // light from above, two for each (cones.ts)
  vec4 reads[2];   // the writing that is read now and the one before: the middle, and how far it reaches (reading.ts)
  vec4 beams[${MOST_BEAMS * 2}]; // headlights, two for each car: from where, and how far (0: no more of them); the way they shine, level
  vec4 spots[${MOST_PLACES}]; // each place: its middle, its reach, how finished
  vec4 hung[${MOST_SKIES}]; // the clouds over where the eye is (heavens.ts); 0: no more of them
};
#define eye eyeTime.xyz
#define time eyeTime.w
#define key keyWind.xyz
#define top topClouds.xyz
#define low lowRain.xyz
#define glow glowFrom.xyz
#define shade shadeTo.xyz
#define WET overhead.w
// A point that is drawn, at a metre: no line may be thinner, or half of the pictures miss it. sizes.z is one of the canvas, and for what is painted.
#define DRAWN (sizes.z/again.y)
${CUTS}`
/** Before the places come so many vec4s. */
const AGAIN = 22, CONES = AGAIN + 1, READS = CONES + MOST_CONES * 2, BEAMS = READS + 2
const HEAD = BEAMS + MOST_BEAMS * 2
const SKIES = HEAD + MOST_PLACES
const FLOATS = 32 + (SKIES + MOST_SKIES) * 4
const NO_SEA = -1e6
/** So far the colours run that come back from one point (Look.tide): past every edge of the map. */
const TIDE = 560

export interface Seen {
  /** Metres a texel of each shadow covers. */
  texels: readonly [number, number]
  /** Metres a pixel covers a metre away. */
  pixel: number
  /** How fine the picture may be: 0 plain, 1 most of it, 2 all. */
  fine: number
  /** The world from above: its middle, and half a side of it. */
  over: readonly [x: number, z: number, half: number]
  /** What can be read in it; left out, all that is written. */
  reading?: Reading
}
export interface Air {
  /** `seen`: what the picture is taken with. */
  set(w: World, s: State, look: Look, sky: Sky, from: Eye, near: Float32Array, wide: Float32Array, seen: Seen): void
  /** Another picture of the same: only its dither is another one. `n`: the how manieth, or nothing where a picture stands for itself. `finer`: points of the canvas for each that is drawn. */
  turns(n: number | null, finer?: number): void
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
    set(w, s, look, sky, from, near, wide, { texels, pixel, fine, over, reading }) {
      const { mood } = sky, night = smooth(sky.night)
      d.set(near, 0)
      d.set(wide, 16)
      const { ride } = s
      const put = (i: number, v: readonly number[], last: number) => {
        d.set(v, 32 + i * 4)
        d[32 + i * 4 + 3] = last
      }
      put(0, from.at, s.tick / 60)
      put(1, sky.sun, look.calm ? 0.15 : 1)
      const airy = mix(mood.air, 1, night)
      put(2, light3(sky.top, airy), sky.clouds)
      put(3, mix3(light3(sky.low, airy), light3([sky.low[0], sky.low[1] * 0.9, sky.low[2] * 0.7], airy * 1.4), mood.gold * (1 - night)), sky.rain)
      const { glow, shade } = shines(sky)
      put(4, glow, sky.haze[0])
      put(5, shade, sky.haze[1])
      put(6, ride.at, s.fall ? 0 : Math.exp(-ride.air / 9))
      put(7, [texels[0], texels[1], pixel], w.map.sea ?? NO_SEA)
      put(8, [w.land.half, w.land.cell, w.land.side], ride.kind === 'wheel' ? 1 : 2.4)
      const { disc = sky.sun } = sky
      const wet = s.fall?.him.at ?? ride.at
      const l = Math.hypot(...disc) || 1
      put(9, [disc[0] / l, disc[1] / l, disc[2] / l], sky.night)
      put(10, from.on ?? [0, 0, 0], from.on ? (from.still ? 3 : 1 + (from.open ?? 0)) : 0)
      const { front } = look
      put(11, front ? [front.x, front.way, front.grey ?? 45] : [0, 0, 1], front?.drops ?? 20)
      // At night, on the cheese, his lamp is lit. (On the alp only in the red of the evening: after that it is the moon, and what burns beside the way.)
      const lit = ride.kind === 'wheel' && !s.fall && !s.held ? sky.night * (look.style === 'alp' ? 1 - flameAt(look.hour?.at ?? 0) : 1) : 0
      // Looked at from under water he is not seen through it; and through a hole in the world he falls past the sea and does not get wet (isle/cursor).
      const level = (s.held === 'cursor' ? null : waterAt(w, wet[0], wet[2], wet[1])) ?? NO_SEA
      put(12, [from.at[1] < level - 0.2 ? NO_SEA : level, sky.flat ?? 0, ride.yaw], lit)
      put(13, over, Math.max(sky.rain, sky.wet ?? 0))
      const ball = s.top?.id === 'disco' && ride.kind === 'wheel' && !s.fall ? s.top : null
      // It goes with the beat: the moment of the thunk.
      const party = drowned(w, s, from.at) ? -1 : ball ? ball.on * (0.85 + 0.9 * Math.max(0, 1 - (s.tick - ball.tick) / 16)) : 0
      put(14, [exposure(sky, look), fine, mood.dust * (1 - 0.6 * night) * Math.min(1, (sky.low[0] + sky.low[1] + sky.low[2]) * 2)], from.wide)
      const { well, lamp } = look
      put(16, lamp?.at ?? [0, 0, 0], lamp?.reach ?? 0)
      put(17, lamp?.hue ?? [0, 0, 0], party)
      put(18, [look.blaze ?? 0, reading?.u ?? 1, Number(reading?.blank ?? false)], look.style === 'alp' ? 0 : from.near ?? 0)
      const under = touch(w, s)
      put(19, under.at, under.dark)
      put(20, lantern(from.at, s.fall?.him.at ?? ride.at, sky.sun), under.large)
      put(READS, reading?.now?.mid ?? [0, 0, 0], reading?.now?.r ?? -1)
      put(READS + 1, reading?.was?.mid ?? [0, 0, 0], reading?.was?.r ?? -1)
      put(15, well ? [well.wide, well.dark, well.light] : look.style === 'alp' ? look.gap ?? [0, 0, 0] : [0, 0, 1], well?.much ?? 0)
      const lights = conesOf(w, s), caught = lights.findIndex((c) => c.flash), away = Math.hypot(from.aim[0] - from.at[0], from.aim[2] - from.at[2]) || 1
      // Across the picture, whoever looks from wherever.
      put(21, [caught, lights[caught]?.flash ?? 0, (from.at[2] - from.aim[2]) / away], (from.aim[0] - from.at[0]) / away)
      for (let i = 0; i < MOST_CONES; i++) {
        const { at = [0, 0, 0], r = 0, hue = [0, 0, 0], high = 1 } = lights[i] ?? {}
        put(CONES + i * 2, at, r)
        put(CONES + 1 + i * 2, hue, high)
      }
      const beams = [...(look.beam ? [look.beam] : []), ...(look.beams ?? []), ...w.actors.flatMap((a) => (a.shines && s.cast[a.id] !== undefined ? a.shines(s.cast[a.id], s) : []))]
      for (let i = 0; i < MOST_BEAMS; i++) {
        const { at = [0, 0, 0], way: [x, z] = [1, 0], reach = 0 } = beams[i] ?? {}
        put(BEAMS + i * 2, at, reach)
        put(BEAMS + 1 + i * 2, [x, 0, z], 0)
      }
      w.map.places.slice(0, MOST_PLACES).forEach((p, i) => {
        const done = look.style === 'grey' ? 0 : look.finish?.[p.id] ?? 1
        if (look.tide) return put(HEAD + i, [look.tide.x, look.tide.z, TIDE], clamp((look.tide.r + 9) / (TIDE + 18), 0.001, 1))
        put(HEAD + i, [p.x, p.z, p.rx ? Math.hypot(p.rx, p.rz) : w.map.half * 1.2], done)
      })
      d.fill(0, 32 + SKIES * 4)
      d.set(skies(w, from.at, s.tick / 60, sky.clouds, nearOf), 32 + SKIES * 4)
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d)
    },
    turns(n, finer = 1) {
      d.set(n === null ? [0, 1, 0, 0] : [(n * 0.61803399) % 1, 1 / Math.max(1, finer), 1 + (n % 4), -Math.log2(Math.max(1, finer))], 32 + AGAIN * 4)
      gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
      gl.bufferSubData(gl.UNIFORM_BUFFER, (32 + AGAIN * 4) * 4, d, 32 + AGAIN * 4, 4)
    },
    dispose: () => gl.deleteBuffer(buffer),
  }
}
