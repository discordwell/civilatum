import type { Place } from '../../../types'
import { fetched } from './fetched'
import { lie } from './land'
import { rest } from './rests'
import { stands } from './things'

// Where the alp ends: a bench for people who look, a rail over the abyss, a wayside cross. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
export const edge: Place = {
  id: 'edge', file: 'edge', x: -10, z: 172, rx: 88, rz: 72,
  land: lie,
  *build(site) {
    yield* stands(site)
    rest(site)
    site.actor(fetched)
    site.spot('gate', 2, 160, S)
    site.spot('view', 10, 199, S)
  },
}
