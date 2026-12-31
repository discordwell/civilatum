import type { Place, State, V3 } from '../../types'
import { rimGuard } from './back'
import { setBalcony } from './balcony'
import { bareFlips, EVENING, STUCK } from './bare'
import { setBox } from './box'
import { setCannon } from './cannon'
import { setCanvas, setSkirt } from './canvas'
import { setJury } from './jury'
import { setCrowd } from './crowd'
import { setFlood } from './flood'
import { setGutter } from './last/gutter'
import { setLate } from './last/late'
import { setPockets } from './last/pockets'
import { setLeft } from './left'
import { apron, deck, loop, pipe, ramp, rim } from './lot'
import { BOX_LATER, CANVAS, DECK, F, LOOP, MACHINE, PIPE, RAMP } from './plan'
import { setChalk, setFloor } from './floor'
import { setMarks } from './marks'
import { setOutside } from './outside'
import { setPins } from './pins'
import { setPopcorn } from './popcorn'
import { evening, setQuake } from './quake'
import { bestBoard, setLater, setScenery } from './scenery'
import { setRim } from './rim'
import { setSkyCar } from './sky-car'
import { setSponsors } from './sponsors'
import { setToys } from './toys'
import { setTricks } from './tricks'

/** What stands there from the first evening on; and what came to it later, when the game had long been deleted. */
const first = (later: boolean) => [rim, deck, ramp, loop(later), pipe, setCanvas, setPins(later), setCannon, setToys, setScenery, setFloor, setMarks(later), setSponsors, setRim, setFlood]
const SINCE = [setSkirt, apron, setTricks, setJury, setSkyCar, setLater, setBalcony, setQuake, setPopcorn, setCrowd, setChalk, setLeft, setOutside, setPockets, setGutter, setLate]

const lot = (later: boolean): Place => ({
  ...bareFlips, ...(later ? { now: (s: State) => evening(s, STUCK.disc!) } : { light: EVENING }),
  *build(site) {
    site.actor(rimGuard)
    site.actor(bestBoard)
    setBox(site, later)
    for (const part of [...first(later), ...(later ? SINCE : [])]) {
      part(site)
      yield
    }
    const top = F + DECK.high
    site.spot('flips', 143, -111, 0.67, F)
    site.spot('gate', 143, -111, 0.67, F)
    site.spot('deck', 139.8, -150, 0, top)
    site.spot('top', 138.5, LOOP.z0, 0, top)
    site.spot('land', CANVAS.x, CANVAS.z, 0, F + CANVAS.high)
    site.spot('canvas', 176, CANVAS.z, 0, F)
    site.spot('loop', 170, LOOP.z0, 0, F)
    site.spot('pipe', PIPE.x0 - 6, PIPE.z, 0, F)
    site.spot('cannon', 223, -185.4, -2.24, F)
    // Its postcard: from inside the gate, the lot with the sun behind it.
    site.spot('view', 163, -127, 0.5, F)
    site.spot('duckling', BOX_LATER.x, BOX_LATER.z - 4, Math.PI / 2, F)
    site.spot('machine', MACHINE.x, MACHINE.z, MACHINE.yaw, F)
    // In at the gate, along the pipe, past the canvas, the pins, the cannon and the loop, and back: 45 s.
    site.way({ id: 'tour', speed: 6, points: ([[143, -111], [152, -121], [163, -134], [176, -139.2], [196, -139.2], [212, -140.5], [218.5, -148], [219, -160], [207, -165], [198, -170], [193, -181], [180, -183], [179.8, -172], [179, -164], [174.5, -156], [174.5, -149],
      [168, -139], [155, -126], [147, -114], [143, -111]] as const).map(([x, z]): V3 => [x, F, z]) })
    site.way({ id: 'line', points: [[138, top, -150], [142, top, -150], [158, F, -150], [RAMP.x1, F + RAMP.high, -150], [195, F + 1.2, -150], [214, F, -150], [230, F, -150]] })
    site.way({ id: 'loop', points: [[138, top, -152], [138, top, -186], [142, top, LOOP.z0], [158, F, LOOP.z0], [186, F, LOOP.z0], [206, F, LOOP.z1], [226, F, -184]] })
    site.way({ id: 'back', points: [[236, F, -142], [226, F, -140.5], [150, F, -140.5], [146, F, -122], [139.6, F, -113], [138.2, F, -117], [138.2, top, -146], [138, top, -150]] })
  },
})

/** fliplot final FINAL 2: the stunt park, a flat lot in a bowl. */
export const flips = lot(true)
/** The same, as it was when it was a game. */
export const flipsThen = lot(false)
