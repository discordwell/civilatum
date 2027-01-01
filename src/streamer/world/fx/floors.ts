import { hex, type RGB } from '../../deadwatch/ending/mesh'
import type { Floor } from '../types'

// What each floor gives back when a wheel of cheese goes over it.

/** The solid pieces: crumbs of the cheese itself, bits of the ground, leaves of grass that sail, sparks, drops; and drops of melted cheese. */
export type Bit = 'crumb' | 'stone' | 'blade' | 'grain' | 'chip' | 'spark' | 'drop' | 'melt'
export interface Gives {
  /** Its dust, and how much of it: 0 none, 1 a dry road of earth. Without a colour the ground's own. */
  dust: number
  tint?: RGB
  /** The floor itself, where it is dark and no land (that knows its own colour): what shall be seen on it has to be lighter. */
  dark?: RGB
  /** What flies, how much of it, and in which colours. */
  bit: Bit
  bits: number
  colours: readonly RGB[]
  /** How plain the way he came is to be seen, 0 to 1, and for how many seconds; in grass, sand and mud draw/tread.ts shows it, on a hard floor only a skid leaves
   * a mark. */
  track: number
  stays: number
}

const [mud, white] = [hex(0x6b4a34), hex(0xffffff)]
export const CRUMBS: readonly RGB[] = [hex(0xffd23f), hex(0xffc02a), hex(0xffe27a), hex(0xf0a81e), hex(0xe23b3f)]
export const RUNS: readonly RGB[] = [hex(0xffc42e), hex(0xffb317), hex(0xffd65c)]
const GREY: readonly RGB[] = [hex(0x8d8a92), hex(0x6f6c78), hex(0xb3aeb0)]
const hard = (dust: number, colours: readonly RGB[] = CRUMBS, bit: Bit = 'crumb'): Gives => ({ dust, bit, bits: 0.25, colours, track: 0, stays: 5 })

/** What the crowd of the race and of the jumps has left on their floors. */
export const CONFETTI: readonly RGB[] = [hex(0xff5d73), hex(0xffd23f), hex(0x35c2b0), hex(0xfff4e0), hex(0x8b6cf0)]

export const GIVES: Record<Floor, Gives> = {
  plate: { ...hard(0.42), bits: 0.5, tint: hex(0xe3d3d6) },
  grass: { dust: 0.3, tint: hex(0xe9e6bc), bit: 'blade', bits: 1.6, colours: [hex(0x8fd14a), hex(0x5fae35), hex(0xb7e066), hex(0x3f8f2f)], track: 0, stays: 7 },
  dirt: { dust: 1, bit: 'stone', bits: 0.8, colours: [mud, hex(0x9a6f4a), hex(0x4f3829), hex(0xb98a5e)], track: 0.4, stays: 8 },
  sand: { dust: 0.8, bit: 'grain', bits: 1, colours: [hex(0xf6dfa4), hex(0xe5c27e), hex(0xfff0c4)], track: 0, stays: 12 },
  mud: { dust: 0.08, bit: 'stone', bits: 1, colours: [mud, hex(0x4a3324)], track: 0, stays: 12 },
  road: { ...hard(1.1, GREY, 'stone'), bits: 0.7, tint: hex(0xcfd2d3), dark: hex(0x4c4854) },
  stone: { ...hard(0.7, [...GREY, ...CRUMBS], 'stone'), tint: hex(0xd8d2c6), bits: 0.5 },
  wood: { ...hard(0.42, [hex(0xd9a566), hex(0xb97f45), ...CRUMBS.slice(0, 2)], 'chip'), tint: hex(0xeed9b4) },
  metal: { ...hard(0, [hex(0xffd27a), hex(0xfff4cf), hex(0xff9a3a)], 'spark'), bits: 1 },
  card: { ...hard(0.42, [hex(0xc89a63), hex(0xe2bb84), hex(0xa87a48)], 'chip'), tint: hex(0xe8cda2) },
  paper: { ...hard(0.12, [white, hex(0xf2ecdc)], 'chip'), tint: hex(0xf6f1e4) },
  cloth: { ...hard(0.2), tint: hex(0xefe6e2) },
  rubber: { ...hard(0.3), tint: hex(0xdcd8dc) },
  ice: { ...hard(0.4, [white, hex(0xbfeaf6)], 'chip'), tint: hex(0xf2fbff), bits: 1 },
  glass: hard(0.1),
  wet: { dust: 0, bit: 'drop', bits: 1, colours: [white, hex(0xe4f7fb), hex(0xbfe9f2)], track: 0, stays: 4 },
  snow: { dust: 1, tint: hex(0xf4f8ff), bit: 'chip', bits: 1.4, colours: [white, hex(0xe6f0fa), hex(0xcfe0f0)], track: 0.35, stays: 14 },
  cloud: { dust: 1.2, tint: white, bit: 'crumb', bits: 0, colours: CRUMBS, track: 0, stays: 0 },
}
