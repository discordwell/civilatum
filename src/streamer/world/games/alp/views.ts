import type { State, V3 } from '../../types'

// From where one looks at each of the bells when it rings (struck.ts): found by hand, one for each, for each hangs in another place. He stands at about two fifths, the bell in the other third over him, and behind them lies what one has climbed up there for. The lens is on
// its way there before it rings and stands still when it does, so no view may be from before him: as long as he steers, his left is the picture's left.
//
// Whoever moves a bell or the way up to it finds a new one here: `struck.check.ts <bell> v` says what is in the picture, and when.

/** A lens that stands: where, what it looks at, and how wide. */
export interface View { at: V3; aim: V3; wide: number }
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
  // It stays behind in the dark, and he goes out into the light under it.
  yard: { him: [13.7, 22, 42.3], yaw: -1.57, view: { at: [10.2, 23.5, 27.4], aim: [13.5, 24.7, 36.8], wide: 0.8 } },
  // The crow on one side of his hat, and he on the other.
  garden: { him: [162.7, 38.7, 106.3], yaw: 0.8, far: 9, view: { at: [149.6, 40.8, 103.8], aim: [159.6, 41.3, 104.3], wide: 0.71 } },
  // Between the legs of the cock he has come, who still crows.
  hens: { him: [-165.3, 50.2, 80.3], yaw: -2.9, view: { at: [-156.6, 53.2, 86.5], aim: [-165.8, 53, 82.6], wide: 0.85 }, comes: ({ ride: { at, yaw, v } }) => v > 1.5 && at[0] < -157.6 && at[0] > -165.6 && at[1] > 48 && Math.abs(at[2] - 80) < 4 && Math.cos(yaw) < -0.5 },
  mill: { him: [222.2, 74.6, -79.5], yaw: -0.6, far: 9, view: { at: [215.3, 76.8, -77.7], aim: [225.3, 77.5, -77.1], wide: 1.18 } },
  edge: { him: [-69.2, 21.8, 216.8], yaw: -2.8, view: { at: [-68.5, 25.5, 208.4], aim: [-72.1, 24.7, 217.7], wide: 1.01 } },
  // Behind the water: from within its fall, for he comes along the wall, and there is no room on that for the two of them.
  fall: { him: [179.6, 79.3, -256.2], yaw: 0.2, view: { at: [185.0, 81.7, -249.2], aim: [180.1, 82.3, -257.9], wide: 1.08 }, comes: ({ ride: { at, yaw, v } }) => v > 1.5 && at[0] > 168.5 && at[0] < 181 && at[2] < -246 && at[1] > 77 && Math.cos(yaw) > 0 },
  tree: { him: [-156, 74.3, -1.8], yaw: -0.7, view: { at: [-162.2, 75.4, -12.4], aim: [-158.5, 76.6, -3.1], wide: 0.8 } },
  // From the beginning of the last yard of honey on.
  hives: { him: [-176.5, 52.3, 19.1], yaw: 0.3, view: { at: [-183.7, 53.4, 9.8], aim: [-177.3, 54.4, 17.5], wide: 0.81 }, comes: (s) => s.held === 'tree.honey' && s.ride.at[1] > 46.5 },
  // It hangs under him, on the tip that he bends down.
  wood: { him: [-134.2, 81.5, -189.7], yaw: -2, view: { at: [-143.4, 80.5, -197.4], aim: [-136.8, 82.2, -189.9], wide: 0.8 } },
  // So far off that the one under his throat is in it too, and the whole of him.
  greg: { him: [-13.6, 94, -214], yaw: -1.2, view: { at: [-33.5, 95, -212.3], aim: [-23.9, 92.8, -209.4], wide: 0.93 } },
  hut: { him: [-0.2, 89.6, 51], yaw: -1.7, view: { at: [-6.7, 91.8, 47.1], aim: [0, 92.5, 54.6], wide: 1.18 } },
  cairn: { him: [142.4, 109.4, -271.2], yaw: 2.9, view: { at: [150.5, 111.6, -282.0], aim: [143.7, 112, -274.7], wide: 0.71 }, comes: ({ ride: { at } }) => at[1] > 107.9 && Math.hypot(at[0] - 141, at[2] + 274) < 7.5 },
}
/** So far from there, in metres, and so far beside that way it still fits. */
const OFF = 3.4, TURNED = 1.3
export function fits(id: string, at: V3, yaw: number): View | null {
  const v = VIEWS[id]
  return v && Math.hypot(at[0] - v.him[0], at[1] - v.him[1], at[2] - v.him[2]) < OFF && Math.cos(yaw - v.yaw) > Math.cos(TURNED) ? v.view : null
}
