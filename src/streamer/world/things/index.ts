import * as boot from './boot'
import * as attic from './attic'
import * as wheel from './wheel'
import * as card from './card'
import { close, hand, hourglass, pointer, selection } from './cursor'
import * as neighbours from './neighbours'
import * as street from './street'
import * as station from './station'
import * as home from './home'
import * as park from './park'
import * as grove from './grove'

// Each is a Prop for site.put, standing at y=0. loose(item, physics) centres it on half[1] for site.loose.
// For writing, pass within(the placed frame, item.label) to signs.write. Labels are blank, in local metres.
// frame(width, height) makes another dashed selection. Its plane is yz, its foot in the middle of the bottom edge.
export { loose, type Thing, type Motion } from './kit'
export * from './boot'
export * from './attic'
export * from './wheel'
export * from './card'
export * from './cursor'
export * from './neighbours'
export * from './street'
export * from './station'
export * from './home'
export * from './park'
export * from './grove'
// And what everybody has held in a hand, at its true size: a coin, a mug, forty more.
export { smalls } from './small'

// For an actor call item.pose(sink, foot, motion). time in seconds runs the clock, mower, pigeons on the wire,
// washing, sprinkler, sign and hourglass. wave, open, flap and sleep are fractions for the Hendersons, loo
// and lone pigeon. The cake takes tiers remaining (0..7). The cube takes hop in metres, squash as a fraction
// and lean in radians. No motion reads a clock or changes the actor's state.
export const things = {
  ...boot, ...attic, ...wheel, ...card, pointer, hand, hourglass, selection, close,
  ...neighbours, ...street, ...station, ...home, ...park, ...grove,
}

// The boot uses cells, the roof uses metres. A pitched tent and its roll are separate props.
export const packing = {
  toolbox: [2, 1], tape: [1, 1], water: [2, 1], snacks: [2, 2], suitcase: [2, 2], dogCrate: [2, 2], tv: [3, 2],
  tentRoll: [3, 1], mattress: [4, 1], gasCan: [1, 2], lamp: [1, 3], cheese: [2, 2], piano: [4, 2], clock: [1, 4],
  armchair: [2, 2],
} as const satisfies Partial<Record<keyof typeof things, readonly [number, number]>>
