import { chaseAim, inPicture } from './camera'
import { glimpse, has, on } from './core'
import { cornerToasts, shows, trickPopup } from './hudText'
import type { DriveState } from './types'

// Once a tick, in every phase, the bugs whose proof is a thing on screen rather than an event: what the HUD says, what
// the car looks like, and what the car left behind. Each is on screen exactly while that thing shows.

/** A thrown box reads in the chase camera's picture from this near; a person from a little further. */
const CARGO_READS = 25
const PERSON_READS = 35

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
    if (shows(s, 'fuel') && s.fuel > 1) glimpse(s, 'fuelBackwards', at)
    // The game still says it is paused, and the car will not move (Hud.tsx draws the stuck sign).
    if (s.softlocked) glimpse(s, 'pauseSoftlock', at)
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
