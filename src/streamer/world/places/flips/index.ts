import { mix, rise } from '../../land/noise'
import type { Place, RGB, State, V3, Weather } from '../../types'
import { rimGuard } from './back'
import { setBalcony } from './balcony'
import { setBox } from './box'
import { setCannon } from './cannon'
import { setCanvas } from './canvas'
import { setJury } from './jury'
import { setCrowd } from './crowd'
import { setFlood } from './flood'
import { setLeft } from './left'
import { deck, loop, pipe, ramp, rim } from './lot'
import { BOX, CANVAS, DECK, edge, F, LIP, LOOP, MACHINE, PIPE, RAMP } from './plan'
import { asphalt, setChalk, setFloor } from './floor'
import { setMarks } from './marks'
import { setPins } from './pins'
import { setPopcorn } from './popcorn'
import { evening, setQuake } from './quake'
import { bestBoard, setLater, setScenery } from './scenery'
import { setRim } from './rim'
import { setSkyCar } from './sky-car'
import { setSponsors } from './sponsors'
import { setToys } from './toys'

const pit: RGB = [0.16, 0.09, 0.22]
/** Under the canvas it is hollow, or it could not sag. */
const under = (x: number, z: number): boolean => Math.abs(x - CANVAS.x) < CANVAS.half[0] - 1.5 && Math.abs(z - CANVAS.z) < CANVAS.half[1] - 1.5

/** The last ten minutes of a summer day, for ever. */
const EVENING: Partial<Weather> = { top: [0.42, 0.36, 0.78], low: [1, 0.62, 0.36], glow: [1.14, 0.95, 0.76], shade: [0.5, 0.42, 0.74], sun: [0.79, 0.574, -0.2],
  // The disc stands lower than its light: over the sea, a little to the left of straight ahead from the deck.
  disc: [0.973, 0.156, -0.171] }
/** Years later it has got stuck farther to the north: whoever comes in at the gate sees it through the loop, all the way to the canvas, and every shadow of the lot comes to meet him. */
const STUCK: Partial<Weather> = { ...EVENING, shade: [0.56, 0.46, 0.75], sun: [0.471, 0.503, -0.725], disc: [0.545, 0.062, -0.839] }

/** What stands there from the first evening on; and what came to it later, when the game had long been deleted. */
const FIRST = [rim, deck, ramp, loop, pipe, setCanvas, setPins, setCannon, setToys, setScenery, setFloor, setMarks, setSponsors, setRim, setFlood]
const SINCE = [setJury, setSkyCar, setLater, setBalcony, setQuake, setPopcorn, setCrowd, setChalk, setLeft]

const lot = (later: boolean): Place => ({
  id: 'flips', file: 'fliplot final FINAL 2', x: 194, z: -152, rx: 72, rz: 64,
  land(x, z, y) {
    const e = edge(x, z)
    if (e < LIP + 1.5) return under(x, z) ? F - 1.3 : F
    // Outside its rim the grass comes up to it, and never over it.
    return mix(Math.min(Math.max(y, F - 0.5), F + 1.4), y, rise(LIP + 2, LIP + 14, e))
  },
  paint(x, z) {
    if (edge(x, z) > LIP) return null
    if (under(x, z)) return { floor: 'road', tint: pit }
    return { floor: 'road', tint: asphalt(x, z) }
  },
  timeless: true, light: later ? STUCK : EVENING, ...(later && { now: (s: State) => evening(s, STUCK.disc!) }),
  *build(site) {
    site.actor(rimGuard)
    site.actor(bestBoard)
    setBox(site, later)
    for (const part of later ? [...FIRST, ...SINCE] : FIRST) {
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
    site.spot('duckling', BOX.x, BOX.z + 4, Math.PI / 2, F)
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
