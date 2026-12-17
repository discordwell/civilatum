import { glimpse, has, on } from './core'
import { READOUTS, cornerToasts, honking, loopShows, readoutBugs, shows, stuckSign } from './hudText'
import { anyShows, carSight, fallHole, groundGrid, holeShapes, picture, pictureFog, rainDrops, type Blockers } from './picture'
import { STRIDE, SceneBuffer, buildScene } from './render/scene'
import { ID, cloudShapes, personShapes } from './shapes'
import type { BugId, DriveState } from './types'

// Once a tick, after the camera moved, the bugs whose proof is a thing on screen rather than an event: a line of the
// HUD, the look of the whole picture, the car, and what lies on the road. Each is counted by the same function that
// draws it (hudText.ts for the HUD, picture.ts and shapes.ts for the picture), so the count is what the frame shows.

const SEEN_BY_ENGINE = new SceneBuffer(2048)

/**
 * What the picture draws that may hide a thing: the scene itself, at the game's clock (the view moves only decoration
 * by the wall's), but for the ground's thousands of blocks, whose grid the engine walks along each line of sight.
 */
export function blockersOf(s: DriveState): Blockers {
  const scene = buildScene(s, s.t, { ground: false, into: SEEN_BY_ENGINE })
  return { boxes: { a: scene.boxes, n: scene.count, stride: STRIDE }, ground: groundGrid(s, scene.camera.eye) }
}

export function showBugs(s: DriveState): void {
  // Once the end card is up nothing more can be reported. A clean build has nothing to count: the Roblox window's
  // autopilot and the bot's playtests (the simulation's, the ladder tests') spent seven eighths of their time working
  // out how much of the car the picture showed, for no bug (2026-12-17: 800 ms a clean Last Exit, now 100 ms).
  if (s.phase === 'over' || s.bugs.length === 0) return
  const at = s.car.pos
  // A line of the HUD that gives a bug away: a toast, a readout, the stuck sign, a card back again, a subtitle, the
  // horn's bubble.
  for (const x of cornerToasts(s)) for (const b of x.bugs ?? []) glimpse(s, b, at)
  if (s.phase === 'drive') for (const r of READOUTS[s.build]) for (const b of readoutBugs(s, r)) glimpse(s, b, at)
  if (stuckSign(s)) glimpse(s, 'pauseSoftlock', at)
  // A card that came back is on screen for as long as it is open, paused game or not.
  if (s.card && s.card.reopened > 0) glimpse(s, 'stopEverySecond', at)
  if (loopShows(s)) glimpse(s, 'voiceLoop', at)
  if (honking(s)) glimpse(s, 'hornStuck', at)
  // The look of the whole picture.
  if (pictureFog(s).wall) glimpse(s, 'fogWall', at)
  if (rainDrops(s) > 0) glimpse(s, 'rainUp', at)
  if (!has(s, 'car')) return
  // The car itself, as far as the picture has it: the title circles it, packing looks into its boot, the drive follows
  // it, and cameraStuck leaves it behind. Each part that gives a bug away counts while that part shows.
  const pic = picture(s)
  // What stands in front, gathered once a tick and only when something might show past it.
  let blk: Blockers | null = null
  const blockers = () => (blk ??= blockersOf(s))
  const car = carSight(s, pic, blockers)
  if (car.any) {
    if (on(s, 'hugeCar')) glimpse(s, 'hugeCar', at)
    // The burst: its parts apart and the fireball, for as long as the scene draws them.
    if (s.car.burst > 0) glimpse(s, 'landingExplodes', at)
    // The ways the car moves wrong, each for as long as it lasts (engine.ts onCar).
    for (const [bug, until] of Object.entries(s.onCar) as [BugId, number][]) if (s.t <= until) glimpse(s, bug, at)
  }
  const wheelShows = () => s.loose.some((l) => l.kind === 'wheel' && anyShows(pic, (e) => e(l.pos, l.size, l.rot, l.color, 0, false), blockers))
  if (!s.car.wheelsOn && (car.any || wheelShows())) glimpse(s, 'wheelsOff', at)
  for (const bug of ['tapeBall', 'familyCubes', 'grandmaRoof'] as const) if (car.parts.has(bug)) glimpse(s, bug, at)
  // The dog at the wheel, and the family packed as cargo, also show on the HUD: the driver's name in the family row
  // while driving, the people in the trunk grid while packing.
  const aboard = s.family.filter((p) => !p.out)
  const hud = (s.phase === 'drive' && shows(s, 'family')) || s.phase === 'pack'
  if (car.parts.has('dogDriving') || (hud && aboard.some((p) => p.name === 'Dog' && p.seat === 0))) glimpse(s, 'dogDriving', at)
  if (car.parts.has('familyInTrunk') || (hud && aboard.some((p) => p.inTrunk))) glimpse(s, 'familyInTrunk', at)
  // What lies on the road, while the picture shows it.
  if (s.phase !== 'drive') return
  // fallThrough: the hole round the car from the tick the floor goes, the car under the floor (the camera looks down
  // the hole at it), and the drop back in from the sky after the respawn.
  const hole = fallHole(s)
  if (hole && (anyShows(pic, (e) => holeShapes(blockers().ground!, e), blockers) || (hole.under && car.any))) glimpse(s, 'fallThrough', at)
  if (s.glitch.fromSky && car.any) glimpse(s, 'fallThrough', at)
  if (on(s, 'cloudsFall')) {
    // From the tick a cloud starts to fall, when it lights up; clouds hang above the picture, so most falls start out
    // of sight.
    const cloud = s.clouds.find((c) => c.state !== 'sky' && anyShows(pic, (e) => cloudShapes(c, e), blockers))
    if (cloud) glimpse(s, 'cloudsFall', cloud.pos)
  }
  const gran = s.family.find((p) => p.name === 'Grandma' && p.out)
  if (gran && anyShows(pic, (e) => personShapes(gran.pos, ID, gran.color, true, s.t, e), blockers)) glimpse(s, 'grandmaRoof', gran.pos)
  if (s.glitch.cargoGone) {
    const box = s.loose.find((l) => l.kind === 'cargo' && anyShows(pic, (e) => e(l.pos, l.size, l.rot, l.color, 0, false), blockers))
    if (box) glimpse(s, 'cargoYeet', box.pos)
  }
}
