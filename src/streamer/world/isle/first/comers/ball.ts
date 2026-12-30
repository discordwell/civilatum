import { mul, turned } from '../../../../deadwatch/ending/mesh'
import { crumpled, rolled } from '../../../places/heap/ball'
import { say } from '../../../ride/moments'
import { smalls } from '../../../things'
import type { V3 } from '../../../types'
import type { ComerKind } from '../comers'
import { byHim, flat, isFree } from '../feet'
import { shoves } from '../near'
import { behind, now, rolls, roomFor, secs, seenBy } from './move'

// A ball of paper, half as high as his cheese, overtakes him and bounces along before him. Whoever runs it down has it unfolded: there is something written on it.

/** `crumpled` is 2.2 m at size 1. */
const SIZE = 0.38, R = 2.2 * SIZE
const NOTES = ['noteWhy', 'noteFix', 'noteEggs', 'noteClaude'] as const
export const ball: ComerKind = {
  can: (s, w) => s.ride.v > 2.5 && roomFor(s, w, 14, 2.6),
  begin(c, s, w) {
    behind(c, s, w, 15, 2.6)
    Object.assign(c, { v: s.ride.v + 7, does: 'passes' })
    say(s, 'crump', 2, c.at, 0.5)
  },
  step(c, s, w) {
    const r = s.ride, { ahead } = seenBy(s, c.at), t = secs(c, s)
    if (c.does === 'open') return t < 7
    // It bounces, and one hears it.
    const beat = Math.floor(c.hop / 3.4)
    if (beat !== c.m) {
      c.m = beat
      if (flat(c.at, r.at) < 20) say(s, 'knock', 1, c.at, 0.25, 'sack')
    }
    if (isFree(s) && !r.air && Math.hypot(c.at[0] - r.at[0], c.at[2] - r.at[2]) < R + 1 && t > 0.3) {
      if (c.shoves) {
        const { right } = seenBy(s, c.at)
        shoves(s, right > 0 ? 1 : -1)
      }
      now(c, s, 'open')
      say(s, 'crumple', 2, c.at, 1)
      return true
    }
    if (c.does === 'passes') {
      // Whoever has to be shoved is not passed by.
      rolls(c, c.shoves && ahead > -3 ? byHim(s, 1, 0) : byHim(s, 12, 2.6 * c.side), r.v + 7, w)
      if (ahead > 8) now(c, s, 'plays')
      return t < 9
    }
    // To and fro before him, and slower and slower; and in the end off it goes.
    if (t > 7) {
      rolls(c, byHim(s, 60, 40 * c.side), r.v + 9, w, 0.05)
      return t < 9.5
    }
    rolls(c, byHim(s, 13, Math.sin(t * 1.7) * 3), Math.max(2, ahead > 11 ? r.v * 0.7 : r.v * (1.02 - t * 0.05)), w)
    return flat(c.at, r.at) < 60
  },
  draw(c, sink, s) {
    const t = secs(c, s)
    if (c.does !== 'open') {
      const up = Math.abs(Math.sin((c.hop / 3.4) * Math.PI)) * 0.9, go: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)]
      return crumpled(sink, rolled([c.at[0], c.at[1] + R + up, c.at[2]], go, c.hop / SIZE), SIZE)
    }
    // Up it flies, flat, sails to and fro, and lies there to be read.
    const u = Math.min(1, t / 1.6), k = 1 - u, big = Math.min(1, t * 5, (7 - t) * 3) * 1.5
    if (big <= 0) return
    const f = turned([c.at[0] + Math.sin(u * 8) * k * 1.4, c.at[1] + 0.04 + 3.4 * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (u < 0.87 ? 1 : 0), c.at[2]], c.yaw - Math.PI / 2, Math.sin(u * 9) * 0.5 * k, Math.cos(u * 11) * 0.5 * k)
    smalls[NOTES[c.n % NOTES.length]!]!.pose(sink, { o: f.o, x: mul(f.x, big), y: mul(f.y, big), z: mul(f.z, big) }, {})
  },
}
