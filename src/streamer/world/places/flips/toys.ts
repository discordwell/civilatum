import { turned } from '../../../deadwatch/ending/mesh'
import { lathe } from '../../../roll/props/kit'
import type { LooseKind, Site, State, World } from '../../types'
import { pins } from './plan'
import { C } from './shapes'

/** As big as a car, and as light as a pin. */
export const BIGPIN: LooseKind = {
  id: 'bigpin', shape: 'post', half: [1.1, 3, 1.1], mass: 0.5, bounce: 0.45, noise: 'pin', back: 12,
  draw: (s) => lathe(s, turned([0, -3, 0], 0), [[0, 0.62], [0.3, 0.8], [1.5, 1.1], [2.5, 0.98], [3.45, 0.52, C.red], [3.72, 0.46, C.white], [3.95, 0.44, C.red], [4.2, 0.46], [4.95, 0.68],
    [5.5, 0.62], [5.9, 0.36], [6, 0.12]], C.white, 12, 1),
}
export function setPins(site: Site): void {
  for (const [x, z] of pins()) site.loose(BIGPIN, x, z)
}
/** Every pin back in its place, for a new evening. */
export function standPins(w: World, s: State): void {
  s.loose = s.loose.filter((l) => w.loose[l.i].kind !== BIGPIN)
}
