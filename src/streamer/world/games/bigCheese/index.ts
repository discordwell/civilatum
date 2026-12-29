import { islandEye } from '../../isle/eyes'
import { postcard } from '../../isle/tour'
import { island } from '../../land/island'
import * as opening from '../../places/plate/opening'
import { underLook } from '../../places/under'
import { pennant } from '../../../roll/toys'
import { turned } from '../../../deadwatch/ending/mesh'
import { cheer } from '../../isle/finds'
import { heightAt } from '../../solid'
import type { Game } from '../../types'
import * as last from './endview'
import { inShaft } from './end'
import { shows } from './odd'
import * as oddly from './oddview'
import { Over } from './Over'
import { begin, bot, FLAG, input, key, step, type Rules } from './rules'

// Big Cheese: the whole island at once. Nobody has to do anything; the button is on top of the mountain in the middle.

const game = (beta: boolean): Omit<Game<Rules>, 'id' | 'title' | 'goal'> => ({
  map: island, ride: 'wheel', style: 'trash',
  begin: (s, w, level) => begin(s, w, level, beta),
  input, step, key,
  holds: (r) => r.pause !== null,
  eye(r, s, w, own) {
    const now = oddly.eye(r.odd, s, own) ?? islandEye(w, s, own, postcard(r.tour, s, w))
    // The title first, and from there over to whatever eye it is then.
    return (r.end ? last.eye(r.end, s) : null) ?? opening.eye(r.opening, s, now ?? own) ?? now
  },
  look: (r, s) => (r.end && inShaft(r.end) ? { weather: last.DUSK } : null) ?? underLook(s) ?? oddly.look(r.odd, s),
  draw(r, sink, s, w, shot) {
    opening.draw(r.opening, sink)
    oddly.draw(r.odd, sink, s, shot)
    if (r.end) last.draw(r.end, sink, s, w, shot)
    if (!beta || Math.hypot(FLAG.x - shot.at[0], FLAG.z - shot.at[2]) > 330) return
    const t = r.flag ? (s.tick - r.flag) / 60 : 0
    pennant(sink, turned([FLAG.x, heightAt(w.land, FLAG.x, FLAG.z), FLAG.z], 0.6), true, s.tick / 20, Math.min(1, t * 2.4))
    if (r.flag) cheer(sink, s, shot, t / 2.6, r.flag, 6, 60)
  },
  hero: (r, sink, s, w, shot) => oddly.him(r.odd, sink, s, w, shot),
  bot,
  showing: (r, s) => shows(r.odd, r.pause !== null, s),
  Over,
})
const one = (done: boolean): ReturnType<Game['goal']> => ({ have: Number(done), need: 1, done })
export const bigCheese: Game<Rules> = { ...game(false), id: 'bigCheese', title: 'Big Cheese 1.0', goal: (r) => one(r.won) }
export const bigCheeseBeta: Game<Rules> = { ...game(true), id: 'bigCheeseBeta', title: 'Big Cheese (beta)', goal: (r) => one(r.flag > 0) }
