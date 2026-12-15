import { chaseAim, inPicture } from './camera'
import { configOf, floorGone, glimpse, has, on } from './core'
import { cornerToasts, fuelPercent, shows, trickPopup } from './hudText'
import type { DriveState } from './types'
import { terrainHeight } from './world'

// Once a tick, in every phase, the bugs whose proof is a thing on screen rather than an event: what the HUD says, what
// the car looks like, and what the car left behind. Each is on screen exactly while that thing shows.

/** A thrown box reads in the chase camera's picture from this near; a person from a little further. */
const CARGO_READS = 25
const PERSON_READS = 35

/** fallThrough's hole in the ground round the car: tiles whose middle is within `r` of (x, z) are not drawn. */
export interface Hole {
  x: number
  z: number
  r: number
  /** The floor's height there, and whether the car has sunk under it. */
  floor: number
  under: boolean
}

/**
 * fallThrough: while the floor is gone, and while the car is under it, the scene leaves the ground round the car out,
 * so you see it drop through. Wide enough that the chase camera, 8.5 m back, looks down through it. The bug is on
 * screen while this hole is (showBugs), so the scene and the report can never disagree about it.
 */
export function fallHole(s: DriveState): Hole | null {
  if (!on(s, 'fallThrough') || s.phase !== 'drive') return null
  const c = s.car.pos
  // The floor the car drives on: with riverFloor, the river's bed.
  const floor = terrainHeight(configOf(s).world, c[0], c[2], on(s, 'riverFloor'))
  const under = c[1] < floor - 0.5
  return floorGone(s) || under ? { x: c[0], z: c[2], r: 11, floor, under } : null
}

/**
 * Some of the hole is in the chase camera's picture: its middle, or a point most of the way to its rim. Over a jump the
 * ground under the car is below the frame, but the hole's far side, ahead of the car, is in it.
 */
function holeInPicture(s: DriveState, h: Hole): boolean {
  const cam = chaseAim(s)
  const k = h.r * 0.7
  return [
    [0, 0],
    [k, 0],
    [-k, 0],
    [0, k],
    [0, -k],
  ].some(([dx, dz]) => inPicture(s, cam, [h.x + dx!, h.floor, h.z + dz!]))
}

export function showBugs(s: DriveState): void {
  // Once the end card is up nothing more can be reported.
  if (s.phase === 'over') return
  const at = s.car.pos
  // A line on the HUD that gives a bug away: a toast, or Flip Lot's trick popup.
  for (const x of cornerToasts(s)) for (const b of x.bugs ?? []) glimpse(s, b, at)
  for (const b of trickPopup(s)?.bugs ?? []) glimpse(s, b, at)
  if (s.phase === 'drive') {
    // A readout that is wrong is on screen the whole time the HUD shows it.
    if (shows(s, 'clock')) glimpse(s, 'timerHours', at)
    if (shows(s, 'gates') && s.glitch.gatesWrong) glimpse(s, 'gatesShuffled', at)
    if (shows(s, 'score') && s.score < 0) glimpse(s, 'scoreNegative', at)
    if (shows(s, 'storm') && s.storm.dir < 0) glimpse(s, 'stormAhead', at)
    if (shows(s, 'fuel') && fuelPercent(s.fuel) > 100) glimpse(s, 'fuelBackwards', at)
    // Once Grandma falls off, the family row shows her struck out (greyed on Trail West) for the rest of the drive.
    if (shows(s, 'family') && s.family.some((p) => p.name === 'Grandma' && p.out)) glimpse(s, 'grandmaRoof', at)
    // The game still says it is paused, and the car will not move (Hud.tsx draws the stuck sign).
    if (s.softlocked) glimpse(s, 'pauseSoftlock', at)
    // fallThrough: the hole round the car from the tick the floor goes, once the car is under the floor wherever the
    // camera is, and the drop back in from the sky after the respawn.
    const hole = fallHole(s)
    if (hole && (hole.under || holeInPicture(s, hole))) glimpse(s, 'fallThrough', at)
    if (s.glitch.fromSky) glimpse(s, 'fallThrough', at)
  }
  // A card that came back is on screen for as long as it is open, paused game or not.
  if (s.card && s.card.reopened > 0) glimpse(s, 'stopEverySecond', at)
  if (!has(s, 'car')) return
  // The car itself: the title circles it, packing looks into its boot, the drive follows it.
  if (on(s, 'hugeCar')) glimpse(s, 'hugeCar', at)
  if (!s.car.wheelsOn) glimpse(s, 'wheelsOff', at)
  if (s.car.tape > 0) glimpse(s, 'tapeBall', at)
  const aboard = s.family.filter((p) => !p.out)
  if (aboard.some((p) => !p.inTrunk)) glimpse(s, 'familyCubes', at)
  if (aboard.some((p) => p.name === 'Dog' && p.seat === 0)) glimpse(s, 'dogDriving', at)
  // In the packing grid while packing, on the roof rack before and after.
  if (aboard.some((p) => p.inTrunk)) glimpse(s, 'familyInTrunk', at)
  const gran = s.family.find((p) => p.name === 'Grandma')
  if (gran && !gran.out && !gran.inTrunk) glimpse(s, 'grandmaRoof', at)
  // What the car left on the road, while the chase camera still has it in the picture.
  if (s.phase !== 'drive') return
  const cam = chaseAim(s)
  if (gran?.out && inPicture(s, cam, gran.pos, PERSON_READS)) glimpse(s, 'grandmaRoof', gran.pos)
  if (s.glitch.cargoGone) {
    const box = s.loose.find((l) => l.kind === 'cargo' && inPicture(s, cam, l.pos, CARGO_READS))
    if (box) glimpse(s, 'cargoYeet', box.pos)
  }
}
