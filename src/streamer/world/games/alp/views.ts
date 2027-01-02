import { POOL } from '../../alp/stream'
import type { State, V3 } from '../../types'

// From where one looks at each of the bells when it rings (struck.ts): found by hand, one for each, for each hangs in another place. He stands at about two fifths, the bell in the other third over him, and behind them lies what one has climbed up there for. The lens is on
// its way there before it rings and stands still when it does, so no view may be from before him: as long as he steers, his left is the picture's left.
//
// The one in the door of the cellar has none: there he rolls on into the sun, and the lens with him. One that waited for him in the dark saw him through all of the light that comes in, as pale as a ghost (2027-01-01).
//
// Whoever moves a bell or the way up to it finds a new one here: `struck.check.ts <bell> v` says what is in the picture, and when.

/** A lens that stands: where, what it looks at, and how wide; and by what part of the way it goes nearer to him when he laughs, if not by a third. */
export interface View { at: V3; aim: V3; wide: number; nears?: number; /** Ticks it stands where nothing holds him, if he is thrown only then. */ stands?: number; /** It goes round a point with him and stops when he stops: it was made for him standing there. */ round?: { x: number; z: number; him: V3 } }
interface Made {
  view: View
  /** Where he is when it rings, and the way he goes there: from elsewhere it does not fit, and then struck.ts looks for one. */
  him: V3
  yaw: number
  /** From so many metres before that on the lens sets out; left out: three wheels, or as far as he comes in the time it takes. Or from when on, where that is not straight on. */
  far?: number
  comes?(s: State): boolean
}
export const VIEWS: Readonly<Record<string, Made>> = {
  // The crow on one side of his hat, and he on the other.
  garden: { him: [162.7, 38.7, 106.3], yaw: 0.8, far: 9, view: { at: [149.6, 40.8, 103.8], aim: [159.6, 41.3, 104.3], wide: 0.71 } },
  // Between the legs of the cock he has come, who still crows.
  hens: { him: [-165.3, 50.2, 80.3], yaw: -2.9, view: { at: [-156.6, 53.2, 86.5], aim: [-165.8, 53, 82.6], wide: 0.85 }, comes: ({ ride: { at, yaw, v } }) => v > 1.5 && at[0] < -157.6 && at[0] > -165.6 && at[1] > 48 && Math.abs(at[2] - 80) < 4 && Math.cos(yaw) < -0.5 },
  mill: { him: [222.2, 74.6, -79.5], yaw: -0.6, far: 9, view: { at: [213.3, 76.8, -77.4], aim: [223.3, 77.4, -77.6], wide: 0.97 } },
  edge: { him: [-69.2, 21.8, 216.8], yaw: -2.8, view: { at: [-68.5, 25.5, 208.4], aim: [-72.1, 24.7, 217.7], wide: 1.01 } },
  // Behind the water there is no room on the wall for the two of them, and from outside that hangs before him: so it comes along behind him, round the pool.
  fall: { him: [179.6, 79.3, -256.2], yaw: 0.2, view: { at: [173.8, 81.5, -252.0], aim: [183.2, 82.2, -255.4], wide: 1.08, round: { x: POOL.x, z: POOL.z, him: [180.6, 79.5, -255.9] } }, comes: ({ ride: { at, yaw, v } }) => v > 1.5 && at[0] > 170.5 && at[0] < 181 && at[2] < -248 && at[1] > 77 && Math.cos(yaw) > 0 },
  tree: { him: [-156, 74.3, -1.8], yaw: -0.7, view: { at: [-161.1, 77, -13], aim: [-158.2, 77.1, -3.4], wide: 0.81, stands: 112 } },
  // From the last of the honey on: before that one would see nothing but his wheel over the edge of the hive.
  hives: { him: [-176.5, 52.3, 19.1], yaw: 0.3, view: { at: [-183.7, 53.4, 9.8], aim: [-177.3, 54.4, 17.5], wide: 0.81 }, comes: (s) => s.held === 'tree.honey' && s.ride.at[1] > 48.4 },
  // It hangs under him, on the tip that he bends down.
  wood: { him: [-134.2, 81.5, -189.7], yaw: -2, view: { at: [-143.4, 80.5, -197.4], aim: [-136.8, 82.2, -189.9], wide: 0.8 } },
  // That one hangs under his throat, and from nowhere are the three of them in one picture and the mouse no dot in it: here it is his face that comes round when it has rung (alp/folk/greg.ts), and it has to stay in it.
  greg: { him: [-13.6, 94, -214], yaw: -1.2, view: { at: [-21.3, 97.1, -222.1], aim: [-17.3, 96.8, -212.9], wide: 0.93, nears: 0.12 } },
  // (As it goes nearer all of the bell stays in the picture, and the sky over it: it is what one has climbed up there for. Two art directors, 2027-01-02: "the prize runs out of frame".)
  hut: { him: [-0.2, 89.6, 51], yaw: -1.7, view: { at: [-8.3, 91.6, 43.6], aim: [-2.4, 92.3, 51.7], wide: 0.86, nears: 0.08 } },
  // For the last turn round it, up on the uppermost stones: until then its own lens goes round with him (alp/places/rocks/eyes.ts), and comes to rest right here.
  cairn: { him: [142.4, 109.4, -271.2], yaw: 2.9, view: { at: [150.5, 111.6, -282.0], aim: [143.7, 112, -274.7], wide: 0.71, nears: 0.08 }, comes: ({ ride: { at } }) => at[1] > 107.9 && Math.hypot(at[0] - 141, at[2] + 274) < 7.5 },
}
/** So far from there, in metres, and so far beside that way it still fits. */
const OFF = 3.4, TURNED = 1.3
export function fits(id: string, at: V3, yaw: number): View | null {
  const v = VIEWS[id]
  return v && Math.hypot(at[0] - v.him[0], at[1] - v.him[1], at[2] - v.him[2]) < OFF && Math.cos(yaw - v.yaw) > Math.cos(TURNED) ? v.view : null
}
