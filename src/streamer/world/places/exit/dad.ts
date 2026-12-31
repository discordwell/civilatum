import { atIn, hex, WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, line as rod, puff } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { mole } from '../../cast/figures/mole'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { STUFF, type Actor, type Site, type State } from '../../types'
import type { FamilyMe } from './family'
import { deck } from './line'

// Dad. They have been looking for him since the last exit, and he for them: he has climbed up to where one sees the road. Every few minutes they stop right beside him, look at the tree, and drive on.

/** On the deck of the tree house, on the storm's side of it, where nobody comes by who goes over to the wire (line.ts); and which way he stands. */
const AT: V3 = [-1.7, 0, 2.1], TURNED = 0.35
/** From so far he sees them come and puts his hand up; so near they are there. Ticks for his hand to go up or down; until he has understood that they do not see him; and between one time he scratches his head and the next, and how long he does. */
const SEES = 30, HERE = 9, HAND = 16, SIGHS = 58, WONDERS = { every: 520, long: 95 }

/** The bulb he has hung out for them, on the corner post of the washing line (line.ts): it hangs over the deck and shines on him, and from the road one sees by it who stands there. */
const BULB: V3 = [2.2, 2.5, 4.2], POST: V3 = [2.66, 1.3, 4.55]
const WAY = ((x: number, z: number) => [x / Math.hypot(x, z), z / Math.hypot(x, z)] as const)(AT[0] - BULB[0], AT[2] - BULB[2])

interface DadMe { /** 0 to 1: how far his hand is up, and how far it is at the back of his head. */ wave: number; scratch: number; /** Since when they are here; and since when they are gone again, 0: he has not seen them go. */ here: number; gone: number; /** Somebody has squeaked at him. */ heard: number }

export const dad: Actor<DadMe> = {
  id: 'exit.dad', at: atIn(deck, AT), wakes: 130, seen: 190,
  begin: () => ({ wave: 0, scratch: 0, here: 0, gone: 0, heard: 0 }),
  step(me, s) {
    const them = s.cast.family as FamilyMe | undefined, far = them ? Math.hypot(them.at[0] - dad.at[0], them.at[2] - dad.at[2]) : Infinity
    const here = far < HERE && Math.abs(them!.v) < 1.6
    if (here) me.here ||= s.tick
    // Whoever stands on their roof then hears somebody there breathe in.
    if (me.here && s.tick === me.here + SIGHS && them!.on) say(s, 'sees', 2, atIn(deck, [AT[0], 1.2, AT[2]]))
    if (!here && me.here && far > HERE + 4) [me.here, me.gone] = [0, s.tick]
    // He waves them in. They stand before him, and nobody looks: his hand goes to the back of his head. They drive on, and it goes up once more.
    const waves = here ? s.tick - me.here < 30 : far < SEES && (!me.gone || s.tick - me.gone < 130)
    if (far > SEES + 10) me.gone = 0
    const wonders = here ? s.tick - me.here > 46 : !waves && (s.tick % WONDERS.every < WONDERS.long || s.tick - me.heard < 60)
    me.wave = clamp(me.wave + (waves ? 1 : -1) / HAND)
    me.scratch = clamp(me.scratch + (wonders && !me.wave ? 1 : -1) / HAND)
  },
  heard(me, s) { me.heard = s.tick },
  shines: () => [{ at: atIn(deck, [BULB[0], BULB[1], BULB[2]]), way: WAY, reach: 11 }],
  body: () => [{ shape: 'box', f: { ...deck, o: atIn(deck, [AT[0], 0.6, AT[2]]) }, half: [0.42, 0.6, 0.42], floor: 'cloth' }],
  draw(me, sink, s) {
    const smooth = (u: number): number => u * u * (3 - 2 * u)
    mole(sink, { ...turnedAt(), o: atIn(deck, AT) }, { wave: smooth(me.wave), scratch: smooth(me.scratch), live: { ...lives(s, me), him: looksAt(me, s) } })
  },
}
const turnedAt = () => { const [c, n] = [Math.cos(TURNED), Math.sin(TURNED)]; return { x: [c, 0, -n] as V3, y: [0, 1, 0] as V3, z: [n, 0, c] as V3 } }
/** At them while he waves; else at whoever is about, and up to him if he stands on their roof. */
function looksAt(me: DadMe, s: State): V3 {
  const them = s.cast.family as FamilyMe | undefined, him = lives(s, me).him!
  return me.wave && them && !me.here ? [them.at[0], them.at[1] + 4, them.at[2]] : him
}

function bulb(s: Sink): void {
  const top: V3 = [POST[0], 3, POST[2]], out: V3 = [BULB[0], 3, BULB[2]]
  rod(s, deck, POST, top, 0.05, ink, 6)
  rod(s, deck, top, out, 0.035, ink, 6)
  rod(s, deck, out, [BULB[0], BULB[1] + 0.2, BULB[2]], 0.025, ink, 5)
  lathe(s, { ...WORLD, o: atIn(deck, BULB) }, [[0.14, 0.09], [0.24, 0.07], [0.26, 0.001]], ink, 10)
  puff(s, at(deck, BULB), [0.14, 0.16, 0.14], hex(0xffd98a), 10, STUFF.glow)
}
export function theDad(site: Site): void {
  site.actor(dad)
  site.draw(bulb, { seen: 160 })
}
