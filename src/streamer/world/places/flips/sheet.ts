import { hex, Sink, turned } from '../../../deadwatch/ending/mesh'
import { at, block } from '../../../roll/props/kit'
import { measure, write } from '../../signs'
import { STUFF } from '../../types'
import { C } from './shapes'

// What the lot has to say to him himself: the name of what he has just done, and where the cannon is about to shoot him.

const sheets = new Map<string, Sink>()
/** Its paper: as white as a screen it was what one saw first, and him second. */
const PAPER = hex(0xcfbd97)
/** Pale, and as bright by itself as a screen is, on two legs, or without any its middle in the origin; it faces +x. The sun is behind it here, and the first ones of cardboard had been black before it (a stranger could not read them, 2026-12-31). */
export function sheet(text: string, under: string, legs = 0): Sink {
  const id = `${text}|${under}|${legs}`
  let s = sheets.get(id)
  if (!s) {
    sheets.set(id, (s = new Sink()))
    const hand = { high: 1.15, wide: 8.6, lines: 2, middle: true, fat: 0.85, seed: text.length } as const, { w, h } = measure(text, hand)
    const [half, high] = [Math.max(w, measure(under, 0.46).w, 2.6) / 2 + 0.55, h / 2 + 0.75], g = turned([0, legs ? legs + high : 0, 0], Math.PI / 2)
    if (legs) for (const x of [-half + 0.5, half - 0.5]) block(s, at(turned([0, 0, 0], Math.PI / 2), [x, (legs + 0.3) / 2, -0.12]), [0.1, (legs + 0.3) / 2, 0.08], C.orange, 0.03, STUFF.wood)
    block(s, at(g, [0, 0, -0.06]), [half + 0.13, high + 0.13, 0.04], C.orange, 0.05, STUFF.screen)
    block(s, g, [half, high, 0.04], PAPER, 0.03, STUFF.screen)
    write(s, at(g, [0, 0.32, 0.07]), text, { ...hand, stuff: STUFF.screen })
    write(s, at(g, [0, -high + 0.42, 0.07]), under, { high: 0.46, middle: true, colour: C.red, stuff: STUFF.screen })
  }
  return s
}
