import { out, progress } from '../../builds/titles/frame'
import { launch } from '../timing'

/** The page is drawn on a sheet of this size and is as large as fits into the window (LaunchShow.tsx); all measures of steam/ and shop.css are its. */
export const PAGE = { w: 1600, h: 900 } as const
export interface Rect { x: number; y: number; w: number; h: number }
/** Where the picture stands on the page: beside the list; over it, while everything goes; beside Release; and on the shop's page. */
export const PLACES = {
  check: { x: 544, y: 124, w: 1008, h: 648 },
  clears: { x: 48, y: 124, w: 1504, h: 728 },
  ready: { x: 48, y: 136, w: 880, h: 560 },
  shop: { x: 40, y: 144, w: 360, h: 420 },
} as const satisfies Record<string, Rect>

/** `all`: how much of the window it fills, 0 to 1, whatever the page would give it. */
export interface Framed { on: Rect; all: number }
const between = (a: Rect, b: Rect, u: number): Rect => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: a.w + (b.w - a.w) * u, h: a.h + (b.h - a.h) * u })
const soft = (u: number): number => u * u * (3 - 2 * u)
/** Where the picture is at second `t`; null where the page has none. */
export function framed(t: number): Framed | null {
  if (t < launch.upload) return { on: PLACES.check, all: 1 }
  if (t < launch.check) return null
  if (t < launch.back) return { on: between(PLACES.check, PLACES.clears, soft(progress(t, launch.take + 0.75, 0.7))), all: soft(progress(t, launch.opens, 0.9)) }
  if (t < launch.release + (launch.turned - launch.release) / 2) return { on: PLACES.ready, all: 1 - out(progress(t, launch.back, 0.6)) }
  return t < launch.mom ? { on: PLACES.shop, all: 0 } : null
}
/** How far the page has turned over, in degrees: round to its edge, and from there the other one comes. */
export function turned(t: number): number {
  const u = progress(t, launch.release, launch.turned - launch.release)
  return u < 0.5 ? 90 * (u * 2) ** 2 : -90 * (1 - out(u * 2 - 1))
}
/** The shop's own page is up, and no longer the one behind it. */
export const inShop = (t: number): boolean => progress(t, launch.release, launch.turned - launch.release) >= 0.5
