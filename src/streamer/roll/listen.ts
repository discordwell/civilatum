import type { Out } from '../../ui/audio/synth'
import { bot } from './bot'
import { courseOf } from './course'
import { create, step } from './engine'
import { openTitle, wake } from './menu'
import type { Heard } from './music'
import { ear, type Sounding } from './sound'
import { dt, type Begin } from './state'
import type { Moment, State } from './types'

// Whole stretches of Big Cheese put on an audio clock at once, for a check that measures them (ui/audio/check.ts) or
// writes them into a file (listen.check.mjs): the same ear as on the desk, a tick after the other.

/** How long after the button the last of it has rung out. */
const AFTER = 5

/** The tune as it is written: the wheel rolls from the foot to the button at one pace, and nothing else happens. */
export function tune(o: Out, from: number, heard?: Heard): number {
  const s = create({ seed: 5 })
  const listens = ear({ sounds: false, heard })
  let t = from
  for (let end = Infinity; t < end; t += dt) {
    s.tick++
    if (!s.goal)
      Object.assign(s, { speed: s.feel.speed, x: s.x + s.feel.speed * dt, angle: s.angle + s.feel.speed * dt })
    if (s.x >= courseOf(s).goal && !s.goal) {
      s.goal = true
      end = t + AFTER
    }
    listens.tick(s, o, t)
  }
  return t - from
}

/** A climb of the bot, from the foot to the button. Returns the seconds it takes. */
export function climb(
  o: Out,
  from: number,
  begin: Begin,
  how: Sounding = {},
  watch?: (s: State, t: number) => void,
): number {
  const s = create(begin)
  const listens = ear(how)
  let t = from
  for (let end = Infinity; t < end && t < from + 240; t += dt) {
    step(s, bot(s))
    listens.tick(s, o, t)
    watch?.(s, t)
    if (s.goal && end === Infinity) end = t + AFTER
  }
  listens.hush(t)
  return t - from
}

/** The title for so long, then a key and the first metres. */
export function title(o: Out, from: number, sec: number, how: Sounding = {}): number {
  const s = create({ seed: 5 })
  const listens = ear(how)
  openTitle(s)
  let t = from
  for (; t < from + sec + 4; t += dt) {
    if (s.menu && t >= from + sec) wake(s)
    step(s, { drive: 1 })
    listens.tick(s, o, t)
  }
  listens.hush(t)
  return t - from
}

/** Every sound that happens once, by name, each out of a climb in which nothing else is heard. */
export function singles(): { name: string; play(o: Out, t: number): void }[] {
  const at = (x: number, more: (s: State) => void) => (o: Out, t: number) => {
    const s = create({ seed: 5 })
    const listens = ear({ tune: false })
    Object.assign(s, { x, tick: 1000 })
    listens.tick(s, o, t)
    s.tick++
    more(s)
    listens.tick(s, o, t + dt)
    listens.hush(t + dt * 2)
  }
  const once = (name: string, kind: Moment['kind'], weight = 1, power = 1, by?: NonNullable<State['fall']>['by']) => ({
    name,
    play: at(75, (s) => {
      if (by)
        s.fall = {
          kind: by === 'car' ? 'drop' : by === 'canvas' ? 'well' : 'slip',
          by,
          hang: 0.14,
          hit: by === 'canvas' ? 1.7 : 0.75,
          time: 0,
        } as State['fall']
      s.moments.push({ tick: s.tick, kind, weight, power, x: 75 })
    }),
  })
  const hop = at(75, (s) => {
    s.launch = s.tick
  })
  /** The lean goes up from nothing to a fall. */
  const creak = (o: Out, t: number) => {
    const s = create({ seed: 5 })
    const listens = ear({ tune: false })
    for (let i = 0; i < 108; i++) {
      Object.assign(s, { tick: s.tick + 1, lean: i / 108 })
      listens.tick(s, o, t + i * dt)
    }
    listens.hush(t + 108 * dt)
  }
  return [
    once('thunk, once a turn', 'thunk'),
    { name: 'jump', play: hop },
    once('jump on the thunk', 'thunk', 4),
    once('landing', 'land', 1, 0.7),
    { name: 'creak, the lean from 0 to a fall', play: creak },
    once('saved', 'save', 3),
    once('BONK', 'bonk'),
    once('BOING', 'boing'),
    once('BOING, up the well', 'up', 4),
    once('HONK', 'honk', 1, 0.6),
    once('cone', 'cone'),
    once('suitcase', 'case'),
    once('red rail', 'rail'),
    once('splash', 'splash'),
    once('a gust', 'gust'),
    once('he slips', 'fall', 2, 0.2, 'ox'),
    once('a long fall', 'fall', 5, 1, 'canvas'),
    ...(['floor', 'ox', 'tyres', 'spring', 'mattress', 'umbrella', 'grandma'] as const).map((by) =>
      once(`caught: ${by}`, 'land', 1, 1, by),
    ),
    once('HONK, from a turn above', 'honk', 1, 1, 'car'),
    once('BOING, from the top', 'boing', 1, 1, 'canvas'),
    once('the button', 'goal', 5),
    // Only with a bug on.
    once('small cheese is big again', 'pop'),
    once('a giant lands', 'quake'),
    once('flat on its face', 'flop'),
    once('keels over', 'timber'),
    once('no jump', 'nope'),
    once('to the moon', 'moon'),
    once('a flamingo', 'squeak'),
    once('the picture turns over', 'whip'),
    once('into the cheese', 'swell'),
    once('the cheese bumps into him', 'nudge'),
  ]
}
