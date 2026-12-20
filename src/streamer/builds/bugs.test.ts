import { describe, expect, it } from 'vitest'
import { BUG_IDS, BUGS } from './bugs'
import { botInput } from './bot'
import type { Camera } from './camera'
import { DT, bugsOnScreen } from './core'
import { step } from './engine'
import { clockText } from './hudText'
import { BUILDS, TIERS } from './ladder'
import { qYaw, type Vec3 } from './math'
import { reportBug, reportable, startPlaytest } from './playtest'
import { BoxList, CAM_CORNER, fallHole, mirrorRect, picture, pictureOf, project, shownPx } from './picture'
import { STRIDE, buildScene, type Scene } from './render/scene'
import { cloudShapes } from './shapes'
import { afterPacking, frame, hold, play, type Box, type Script } from './testkit'
import { NO_INPUT, type BugId, type Cloud, type DriveState, type Tier } from './types'
import { WATER_Y, roadX } from './world'

// Each bug switch does what its row in builds.md 2.3 says: the same playtest, the same seed and the same input, run
// once with the bug on and once with it off, differ in the way the bug's description promises.

/** Run the same script with and without the bug; `each` sees both runs tick by tick. */
function pair(
  bug: BugId,
  tier: Tier,
  secs: number,
  script: Script = botInput,
  setup?: (s: DriveState) => void,
  offBugs: BugId[] = [],
): { on: DriveState; off: DriveState; onTrace: DriveState[]; offTrace: DriveState[] } {
  const trace = (bugs: BugId[]) => {
    const states: DriveState[] = []
    const s = play(tier, bugs, secs, script, { setup, each: (x) => states.push(snapshot(x)) })
    return { s, states }
  }
  const a = trace([bug])
  const b = trace(offBugs)
  expect(a.s.seen[bug], `${bug} never showed`).toBeDefined()
  return { on: a.s, off: b.s, onTrace: a.states, offTrace: b.states }
}

/**
 * The clean game kept on the road past its goal, for a check that compares later: a drive with nothing to find ends
 * itself 3 s after its goal (engine closeWhenDone), and hornStuck, a sound and a bubble that touch neither the car nor
 * the dice ("a bug draws no dice the clean game does not draw"), leaves one to find.
 */
const RUNS_ON: BugId[] = ['hornStuck']

/** The few fields the checks read, per tick (a full copy of every tick would be slow). */
function snapshot(s: DriveState): DriveState {
  return {
    ...s,
    car: { ...s.car, pos: [...s.car.pos], vel: [...s.car.vel] },
    lap: { ...s.lap },
    loose: [],
    props: [],
    moments: [],
    toasts: [],
    seen: {},
    voice: s.voice && { ...s.voice },
    clouds: s.clouds.map((c) => ({ ...c, pos: [...c.pos] })),
  } as DriveState
}

const maxOf = (xs: number[]) => xs.reduce((a, b) => Math.max(a, b), -Infinity)
const minOf = (xs: number[]) => xs.reduce((a, b) => Math.min(a, b), Infinity)
const vol = (b: Box) => b.h[0] * b.h[1] * b.h[2]
const sideSpeed = (s: DriveState) => Math.abs(s.car.vel[0] * Math.cos(s.car.yaw) - s.car.vel[2] * Math.sin(s.car.yaw))
const grey = (b: Box) => Math.abs(b.col[0] - 0.78) < 0.01 && Math.abs(b.col[2] - 0.8) < 0.01 && Math.abs(b.h[0] - 0.6) < 0.01
/** Drop the car from a height onto open ground, to land hard. */
const dropFrom = (y: number) => (s: DriveState) => {
  s.car.pos = [s.car.pos[0], s.car.pos[1] + y, s.car.pos[2]]
  s.car.grounded = false
}

const CHECKS: Record<BugId, () => void> = {
  // ---- car
  fallThrough() {
    const { onTrace, offTrace, on } = pair('fallThrough', 1, 12, hold({}))
    expect(minOf(onTrace.map((s) => s.car.pos[1]))).toBeLessThan(-2)
    expect(on.stats.respawns).toBeGreaterThan(0)
    expect(minOf(offTrace.map((s) => s.car.pos[1]))).toBeGreaterThan(0)
  },
  wheelsOff() {
    const { on, off } = pair('wheelsOff', 1, 4, hold({ throttle: 1 }))
    expect(on.car.wheelsOn).toBe(false)
    expect(on.loose.filter((l) => l.kind === 'wheel')).toHaveLength(4)
    expect(Math.hypot(on.car.vel[0], on.car.vel[2])).toBeLessThan(4.5)
    expect(off.car.wheelsOn).toBe(true)
  },
  hornStuck() {
    const { on, off } = pair('hornStuck', 1, 1, hold({ throttle: 1 }))
    expect(on.hornOn).toBe(true)
    expect(off.hornOn).toBe(false)
  },
  steerInverted() {
    const { on, off } = pair('steerInverted', 1, 3, hold({ throttle: 1, steer: 1 }))
    // Positive steer is a right turn, which lowers yaw; backwards steering raises it.
    expect(off.car.yaw).toBeLessThan(-0.5)
    expect(on.car.yaw).toBeGreaterThan(0.5)
  },
  cameraStuck() {
    const { on, off } = pair('cameraStuck', 1, 4, hold({ throttle: 1 }))
    const dist = (s: DriveState) => {
      const e = frame(s).scene.camera.eye
      return [Math.hypot(e[0] - s.spawn.pos[0], e[2] - s.spawn.pos[2]), Math.hypot(e[0] - s.car.pos[0], e[2] - s.car.pos[2])]
    }
    const [onSpawn, onCar] = dist(on)
    const [, offCar] = dist(off)
    expect(onSpawn).toBeLessThan(12)
    expect(onCar).toBeGreaterThan(30)
    expect(offCar).toBeLessThan(15)
  },
  reverseOnly() {
    const { on, off } = pair('reverseOnly', 1, 3, hold({ throttle: 1 }))
    expect(on.car.pos[2]).toBeLessThan(on.spawn.pos[2] - 5)
    expect(off.car.pos[2]).toBeGreaterThan(off.spawn.pos[2] + 5)
  },
  hugeCar() {
    const { on, off } = pair('hugeCar', 1, 0.5, hold({}))
    // The biggest box in the frame is the car's body, eight times too big; collisions stay the same.
    expect(maxOf(frame(on).boxes.map(vol))).toBeGreaterThan(100)
    expect(maxOf(frame(off).boxes.map(vol))).toBeLessThan(10)
    expect(on.car.pos).toEqual(off.car.pos)
  },

  // ---- track and blockyWorld
  gatesShuffled() {
    const { on, off, onTrace } = pair('gatesShuffled', 2, 40)
    // After the first gate the counter is full, and the lap never finishes.
    const firstGate = onTrace.find((s) => s.lap.passed > 0)!
    expect(firstGate.lap.passed).toBe(3)
    expect(on.goalReached).toBe(false)
    expect(off.goalReached).toBe(true)
  },
  iceRoad() {
    // A short hard turn, then hands off: on ice the sideways slide never stops.
    const turn: Script = (s) => ({ ...NO_INPUT, throttle: s.t < 2.5 ? 1 : 0, steer: s.t > 2 && s.t < 2.5 ? 1 : 0 })
    const { on, off } = pair('iceRoad', 2, 4, turn)
    expect(sideSpeed(on)).toBeGreaterThan(3)
    expect(sideSpeed(off)).toBeLessThan(0.5)
  },
  treeTrampoline() {
    // Park the car facing one of the trees in the middle of the lot and drive into it.
    const atTree = (s: DriveState) => {
      const tree = s.props.find((p) => p.kind === 'tree' && Math.abs(p.pos[0]) < 40 && Math.abs(p.pos[2]) < 40)!
      s.car.pos = [tree.pos[0], 0.95, tree.pos[2] - 8]
      s.car.yaw = 0
      s.car.rot = qYaw(0)
    }
    const { onTrace, offTrace } = pair('treeTrampoline', 2, 4, hold({ throttle: 1 }), atTree)
    expect(maxOf(onTrace.map((s) => s.car.pos[1]))).toBeGreaterThan(25)
    expect(maxOf(offTrace.map((s) => s.car.pos[1]))).toBeLessThan(2)
  },
  timerHours() {
    const { on, off } = pair('timerHours', 2, 3.5, hold({ throttle: 1 }))
    expect(clockText(on)).toBe('0:00:00:03 h')
    expect(clockText(off)).toBe('0:03.5')
  },
  cloudsFall() {
    const { on, off } = pair('cloudsFall', 2, 9)
    expect(on.clouds.filter((c) => c.state === 'down').length).toBeGreaterThan(0)
    expect(off.clouds.every((c) => c.state === 'sky')).toBe(true)
  },

  // ---- ramps and tricks
  bounceDoubles() {
    const { onTrace, offTrace } = pair('bounceDoubles', 3, 6, hold({}), dropFrom(10))
    // Dropped from 10 m: a doubled bounce climbs higher than the drop; a normal one settles.
    const afterFirst = (t: DriveState[]) => t.slice(t.findIndex((s) => s.car.bounces > 0 || s.car.grounded))
    expect(maxOf(afterFirst(onTrace).map((s) => s.car.pos[1]))).toBeGreaterThan(12)
    expect(maxOf(afterFirst(offTrace).map((s) => s.car.pos[1]))).toBeLessThan(4)
  },
  gravityQuits() {
    const { onTrace, offTrace } = pair('gravityQuits', 3, 30)
    // After a landed flip the next jump rises and keeps rising.
    expect(maxOf(onTrace.map((s) => s.car.pos[1]))).toBeGreaterThan(40)
    expect(maxOf(offTrace.map((s) => s.car.pos[1]))).toBeLessThan(25)
  },
  spinForever() {
    const yawRates = (t: DriveState[]) =>
      t.slice(1).map((s, i) => (s.car.grounded && t[i]!.car.grounded && s.car.wrecked <= 0 ? Math.abs(s.car.yaw - t[i]!.car.yaw) / DT : 0))
    const { onTrace, offTrace } = pair('spinForever', 3, 25)
    expect(maxOf(yawRates(onTrace))).toBeGreaterThan(4)
    expect(maxOf(yawRates(offTrace))).toBeLessThan(BUILDS.flipLot.car.turnRate + 0.1)
  },
  scoreNegative() {
    const { on, off } = pair('scoreNegative', 3, 20)
    const tricks = on.moments.filter((m) => m.kind === 'trick')
    expect(tricks.length).toBeGreaterThan(0)
    for (const m of tricks) expect(m.kind === 'trick' && m.points).toBeLessThan(0)
    expect(on.score).toBeLessThan(0)
    expect(off.score).toBeGreaterThan(0)
  },
  everythingKickflip() {
    const { on, off } = pair('everythingKickflip', 3, 20)
    const names = (s: DriveState) => s.moments.flatMap((m) => (m.kind === 'trick' ? [m.name] : []))
    expect(names(on).length).toBeGreaterThan(1)
    expect(new Set(names(on))).toEqual(new Set(['Kickflip']))
    expect(names(off).length).toBeGreaterThan(1)
    expect(names(off)).not.toContain('Kickflip')
  },
  landingExplodes() {
    let shown: DriveState | null = null
    const { offTrace } = pair('landingExplodes', 3, 20, botInput, undefined)
    play(3, ['landingExplodes'], 20, botInput, {
      each: (s) => {
        if (!shown && s.car.burst > 0.4 && s.car.burst < 0.6) shown = structuredClone(s)
      },
    })
    expect(shown).not.toBeNull()
    expect(offTrace.every((s) => s.car.burst === 0)).toBe(true)
    // The same moment drawn whole and in pieces: a fireball where the car was, and the car's parts metres from where
    // they belong.
    const fire = (b: Box) => b.col[0] === 1 && [0.85, 0.42].some((g) => Math.abs(b.col[1] - g) < 0.001)
    const apart = frame(shown!).boxes.filter((b) => !fire(b))
    const whole = frame({ ...shown!, car: { ...shown!.car, burst: 0 } }).boxes
    expect(frame(shown!).boxes.filter(fire).length).toBeGreaterThan(5)
    expect(whole.filter(fire)).toHaveLength(0)
    const moved = apart.map((b, i) => Math.hypot(b.c[0] - whole[i]!.c[0], b.c[1] - whole[i]!.c[1], b.c[2] - whole[i]!.c[2]))
    expect(maxOf(moved)).toBeGreaterThan(2)
  },

  // ---- family, longRoad, supplies
  familyCubes() {
    const { on, off } = pair('familyCubes', 4, 1)
    expect(frame(on).boxes.filter(grey)).toHaveLength(on.family.length)
    expect(frame(off).boxes.filter(grey)).toHaveLength(0)
  },
  grandmaRoof() {
    const { on, off } = pair('grandmaRoof', 4, 4, hold({}), dropFrom(10))
    const arms = (s: DriveState) => frame(s).boxes.filter((b) => Math.abs(b.h[0] - 0.8) < 0.01 && Math.abs(b.h[1] - 0.06) < 0.01)
    // The first big bounce throws her off; she is left behind on the ground, waving.
    const gran = on.family.find((p) => p.name === 'Grandma')!
    expect(gran.out).toBe(true)
    expect(off.family.find((p) => p.name === 'Grandma')!.out).toBe(false)
    const onRoof = play(4, ['grandmaRoof'], 0.5, hold({}))
    expect(arms(onRoof)).toHaveLength(1)
    expect(arms(play(4, [], 0.5, hold({})))).toHaveLength(0)
  },
  fuelBackwards() {
    const { on, off } = pair('fuelBackwards', 4, 10)
    expect(on.fuel).toBeGreaterThan(0.85)
    expect(off.fuel).toBeLessThan(0.85)
  },
  dogDriving() {
    const { on, off } = pair('dogDriving', 4, 0.5, hold({}))
    const seat = (s: DriveState, name: string) => s.family.find((p) => p.name === name)!.seat
    expect([seat(on, 'Dog'), seat(on, 'Dad')]).toEqual([0, 4])
    expect([seat(off, 'Dog'), seat(off, 'Dad')]).toEqual([4, 0])
  },
  stopEverySecond() {
    const { on, off, onTrace } = pair('stopEverySecond', 4, 40)
    expect(maxOf(onTrace.map((s) => s.card?.reopened ?? 0))).toBeGreaterThan(5)
    // Each answer buys a second of driving before the card is back, so the car only creeps past the stop.
    expect(on.car.pos[2] - on.startZ).toBeLessThan(on.stops.at[0]! + 120)
    expect(on.stops.reached).toBe(1)
    expect(off.car.pos[2] - off.startZ).toBeGreaterThan(off.stops.at[0]! + 300)
  },
  riverFloor() {
    const { onTrace, offTrace } = pair('riverFloor', 4, 50)
    const inRiver = (t: DriveState[]) => t.filter((s) => Math.abs(s.car.pos[2] - 560) < 6 && Math.abs(s.car.pos[0] - roadX(s.car.pos[2])) < 8)
    expect(inRiver(onTrace).length).toBeGreaterThan(0)
    expect(minOf(inRiver(onTrace).map((s) => s.car.pos[1]))).toBeLessThan(WATER_Y - 2)
    expect(minOf(inRiver(offTrace).map((s) => s.car.pos[1]))).toBeGreaterThan(WATER_Y)
  },

  // ---- packing, storm, damage
  cargoYeet() {
    const { on, off } = pair('cargoYeet', 5, 30, afterPacking(botInput))
    const packed = on.packing!.placed.length
    expect(packed).toBeGreaterThan(3)
    expect(on.loose.filter((l) => l.kind === 'cargo')).toHaveLength(packed)
    expect(on.repairs).toBe(0)
    expect(off.loose.filter((l) => l.kind === 'cargo')).toHaveLength(0)
    expect(off.repairs).toBeGreaterThan(0)
  },
  fogWall() {
    const { on, off } = pair('fogWall', 5, 25)
    expect(frame(on).scene.look.fogFar).toBeLessThanOrEqual(11)
    expect(frame(off).scene.look.fogFar).toBeGreaterThan(100)
  },
  familyInTrunk() {
    const { on, off } = pair('familyInTrunk', 5, 0.5, hold({}))
    expect(on.packing!.placed.map((p) => p.id)).toEqual(['mom', 'kid', 'grandma'])
    expect(on.family.filter((p) => p.inTrunk).map((p) => p.name)).toEqual(['Mom', 'Kid', 'Grandma'])
    expect(off.packing!.placed).toHaveLength(0)
    expect(off.family.some((p) => p.inTrunk)).toBe(false)
  },
  stormAhead() {
    const { on, off } = pair('stormAhead', 5, 40)
    expect(on.storm.dir).toBe(-1)
    expect(on.endReason).toBe('storm')
    expect(on.car.pos[2] - on.startZ).toBeLessThan(400)
    expect(off.storm.z).toBeLessThan(off.car.pos[2])
  },
  rainUp() {
    const { on, off } = pair('rainUp', 5, 22)
    const drops = (s: DriveState, wall: number) =>
      frame(s, wall).boxes.filter((b) => Math.abs(b.h[0] - 0.015) < 1e-4 && Math.abs(b.h[1] - 0.4) < 1e-4).map((b) => b.c[1])
    const dy = (s: DriveState) => {
      const a = drops(s, 1)
      const b = drops(s, 1.05)
      expect(a.length).toBeGreaterThan(50)
      return a.reduce((sum, y, i) => sum + (b[i]! - y), 0) / a.length
    }
    expect(dy(on)).toBeGreaterThan(0)
    expect(dy(off)).toBeLessThan(0)
  },
  tapeBall() {
    // A door already lost and two repairs packed: the repair lands 1.5 s later.
    const damaged = (s: DriveState) => {
      s.phase = 'drive'
      s.car.partsLost = 1
      s.repairs = 2
    }
    const { on, off } = pair('tapeBall', 5, 3, hold({}), damaged)
    expect(on.car.partsLost).toBe(0)
    // Three bands a repair, so the second repair already makes a ball of it.
    expect(on.car.tape).toBe(3)
    expect(off.car.partsLost).toBe(0)
    expect(off.car.tape).toBe(0)
    const tapeColor = (s: DriveState) => frame(s).boxes.filter((b) => Math.abs(b.col[0] - 0.66) < 0.001 && Math.abs(b.col[2] - 0.7) < 0.001)
    expect(tapeColor(on).length).toBeGreaterThan(0)
    expect(tapeColor(off)).toHaveLength(0)
  },

  // ---- dashboard, voices, menus, weather
  headlightsOff() {
    const { on, off } = pair('headlightsOff', 6, 55)
    expect(on.night).toBeGreaterThan(0.5)
    expect(on.lights).toBe(false)
    expect(frame(on).scene.look.headlights).toBeNull()
    expect(off.lights).toBe(true)
    expect(frame(off).scene.look.headlights).not.toBeNull()
  },
  voiceLoop() {
    const { onTrace, offTrace } = pair('voiceLoop', 6, 30)
    const lines = (t: DriveState[]) => new Set(t.filter((s) => s.voice).map((s) => s.voice!.t)).size
    expect(lines(onTrace)).toBeGreaterThan(8)
    expect(lines(offTrace)).toBeLessThan(5)
  },
  pauseSoftlock() {
    // Drive, pause, unpause, then floor it.
    const script: Script = afterPacking((s) => {
      const k = s.tick - s.driveStartTick
      return { ...NO_INPUT, throttle: k < 120 ? 0 : 1, pause: k === 30 || k === 60 }
    })
    const { on, off } = pair('pauseSoftlock', 6, 30, script)
    expect(on.softlocked).toBe(true)
    expect(Math.abs(on.car.pos[2] - on.startZ)).toBeLessThan(1)
    expect(off.car.pos[2] - off.startZ).toBeGreaterThan(30)
  },
  nightNeverEnds() {
    const { on, off } = pair('nightNeverEnds', 6, 95, botInput, undefined, RUNS_ON)
    expect(on.night).toBe(1)
    expect(off.night).toBe(0)
  },
}

describe('every bug in the table', () => {
  it('has a check, and belongs to a feature some build has', () => {
    expect(Object.keys(CHECKS).sort()).toEqual([...BUG_IDS].sort())
    expect(BUG_IDS).toHaveLength(34)
    for (const id of BUG_IDS) expect(BUILDS.lastExit.features).toContain(BUGS[id].feature)
  })

  it.each(BUG_IDS)('%s changes the build the way its description says', (id) => CHECKS[id]())

  it.each(BUG_IDS)('%s cannot show in a build without its feature', (id) => {
    const first = TIERS.find((t) => BUILDS[t.build].features.includes(BUGS[id].feature))!
    for (const t of TIERS.filter((x) => x.tier < first.tier)) {
      expect(startPlaytest({ tier: t.tier, seed: 1, bugs: [id] }).bugs).toEqual([])
    }
  })
})

// verify-builds-r1 found cloudsFall counted as on screen from the start of a fall, high above the chase camera's view,
// so B filed it and it blocked the Blocky World stamp with nothing in the picture.
it('cloudsFall is on screen only while a fallen or falling cloud is in the drawn picture', () => {
  const W = 590
  const H = 400
  const mr = mirrorRect(W, H)
  // Some of the box's outline lies in a w x h view (a box reaching behind the camera is in it if any corner is ahead).
  const inView = (camera: Camera, w: number, h: number, c: Vec3, half: Vec3) => {
    const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
      project(camera, w, h, [c[0] + (k & 1 ? half[0] : -half[0]), c[1] + (k & 2 ? half[1] : -half[1]), c[2] + (k & 4 ? half[2] : -half[2])]),
    )
    const ahead = pts.filter((p) => p !== null) as [number, number][]
    if (ahead.length < 8) return ahead.length > 0
    const xs = ahead.map((p) => p[0])
    const ys = ahead.map((p) => p[1])
    return maxOf(xs) > 0 && minOf(xs) < w && maxOf(ys) > 0 && minOf(ys) < h
  }
  const pictured = (scene: Scene, c: Cloud) => {
    let seen = false
    cloudShapes(c, (at, half) => {
      seen ||= inView(scene.camera, W, H, at, half) || (scene.mirror !== null && inView(scene.mirror, mr.w, mr.h, at, half))
    })
    return seen
  }
  for (const [tier, seed] of [[2, 3], [2, 7], [6, 7]] as const) {
    const s = startPlaytest({ tier, seed, bugs: ['cloudsFall'] })
    let onScreen = 0
    let shown = 0
    for (let i = 0; i < 60 * 30 && s.phase !== 'over'; i++) {
      step(s, botInput(s))
      if (!bugsOnScreen(s).includes('cloudsFall')) continue
      onScreen++
      const scene = buildScene(s, i * DT, { tile: 12 })
      if (s.clouds.some((c) => c.state !== 'sky' && pictured(scene, c))) shown++
    }
    expect(onScreen, `tier ${tier} seed ${seed} never showed it`).toBeGreaterThan(30)
    // The engine counts from the camera the scene draws (picture.ts), so every counted tick has a cloud in the picture.
    expect(shown, `tier ${tier} seed ${seed}`).toBe(onScreen)
  }
})

// verify-builds-w2-r2 found cloudsFall counted 0.5 to 1.7 s after a falling cloud was wholly drawn at the top of the
// picture, so B there was "Nothing broken there": the count left out the top eighth of the frame, and the drawn
// camera, trailing its aim at speed, shows more sky than the aim does.
it('cloudsFall files as soon as a cloud is wholly drawn in the 590x400 picture', () => {
  const W = 590
  const H = 400
  // Where gl.ts draws the rear camera's mirror, with its frame, along the top of the storm builds' picture.
  const strip = Math.round(H * 0.03) + Math.round(H * 0.13) + 4
  const whole = (scene: Scene, c: Cloud) => {
    const xs: number[] = []
    const ys: number[] = []
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        for (const d of [-1, 1]) {
          const corner: Vec3 = [c.pos[0] + a * c.size[0], c.pos[1] + b * c.size[1], c.pos[2] + d * c.size[2]]
          const p = project(scene.camera, W, H, corner)
          if (!p) return false
          xs.push(p[0])
          ys.push(p[1])
        }
      }
    }
    const [x0, x1, y0, y1] = [minOf(xs), maxOf(xs), minOf(ys), maxOf(ys)]
    const eye = scene.camera.eye
    const near = Math.hypot(c.pos[0] - eye[0], c.pos[1] - eye[1], c.pos[2] - eye[2]) < 0.8 * scene.look.fogFar
    // The facecam may cover the top right corner.
    const corner = (x0 + x1) / 2 >= W - CAM_CORNER.w && y1 <= CAM_CORNER.h
    const mirror = scene.mirror !== null && y0 < strip
    return x0 >= 0 && x1 <= W && y0 >= 0 && y1 <= H && y1 - y0 >= 12 && near && !corner && !mirror
  }
  // The verifier's seeds on Trail West and Flip Lot, Cone Rally, and the release under its mirror.
  for (const [tier, seed] of [[4, 3], [3, 3], [3, 13], [2, 7], [6, 7]] as const) {
    const s = startPlaytest({ tier, seed, bugs: ['cloudsFall'] })
    let shown = 0
    for (let i = 0; i < 60 * 25 && s.phase !== 'over'; i++) {
      step(s, botInput(s))
      const scene = buildScene(s, i * DT)
      if (s.phase !== 'drive' || !s.clouds.some((c) => c.state !== 'sky' && whole(scene, c))) continue
      const at = `tier ${tier} seed ${seed} t ${s.t.toFixed(2)}`
      if (shown++ === 0) expect(reportBug(structuredClone(s)), at).toEqual(['cloudsFall'])
      expect(reportable(s), at).toContain('cloudsFall')
    }
    expect(shown, `tier ${tier} seed ${seed}`).toBeGreaterThan(10)
  }
})

// verify-builds-w2-r3 found a cloud falling through the top-left band of the storm builds' picture, beside the distance
// readout and left of the rear-cam mirror, not counted: the count left out the top third across the whole width, where
// the mirror covers only the middle. B there was "Nothing broken there". The verifier's three presses.
it.each([
  [5, 215, 5.9],
  [6, 215, 5.87],
  [6, 119, 39.48],
] as const)('tier %i seed %i: B at %s s, on a cloud falling top left of the storm build, files cloudsFall', (tier, seed, at) => {
  const s = startPlaytest({ tier, seed, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 60 && s.t < at; i++) step(s, botInput(s))
  expect(s.t).toBeGreaterThanOrEqual(at)
  expect(reportBug(s)).toEqual(['cloudsFall'])
})

// verify-buildsfix-w3c-r1 found B accepted on both storm builds for a falling cloud that the storm's ceiling hides,
// for 1 to 2 s from about 2 s into the drive in four runs of five: the count took a box's outline with nothing taken
// off for what stands in front, and the scene drew the ceiling by the wall's clock, which the engine cannot know. The
// verifier's four presses are refused; driving on, the cloud comes out from under the ceiling and B files it.
it.each([
  [5, 602, 2.6],
  [6, 637, 3.2],
  [6, 8213, 2.93],
  [5, 605, 3.0],
] as const)("tier %i seed %i: B at %s s, on a falling cloud behind the storm's ceiling, files nothing", (tier, seed, at) => {
  const s = startPlaytest({ tier, seed, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 60 && s.t < at; i++) step(s, botInput(s))
  expect(s.clouds.some((c) => c.state === 'falling')).toBe(true)
  expect(reportBug(structuredClone(s))).toEqual([])
  for (let i = 0; i < 60 * 10 && !bugsOnScreen(s).includes('cloudsFall'); i++) step(s, botInput(s))
  expect(reportBug(s)).toEqual(['cloudsFall'])
})

// verify-buildsfix-w3c-r1: in the full game the desk's facecam sits over the Roblox window's top right, and the engine
// counted what it hides. What lies over the picture (DriveInput.screen's covers, in the window's pixels) hides it.
it('a cloud the facecam covers is not on screen, and shows again once the cover goes', () => {
  const all = { w: 590, h: 400, covers: [{ x: 0, y: 0, w: 590, h: 400 }] }
  const s = startPlaytest({ tier: 5, seed: 215, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 30 && s.t < 6; i++) step(s, { ...botInput(s), screen: all })
  expect(s.seen.cloudsFall).toBeUndefined()
  for (let i = 0; i < 60 * 3 && !bugsOnScreen(s).includes('cloudsFall'); i++) step(s, { ...botInput(s), screen: null })
  expect(bugsOnScreen(s)).toContain('cloudsFall')
})

// builds-open-defects: opaque HUD panels drawn over the picture (the gauges, the family row, toasts) were not cover,
// so a bug showing only under one counted. The view passes each as a cover, as it does the facecam: two panels that
// between them lie over the whole picture hide the cloud, as the facecam over all of it did.
it('a cloud under the HUD panels the view passes is not on screen', () => {
  const panels = { w: 590, h: 400, covers: [{ x: 0, y: 0, w: 590, h: 210 }, { x: 0, y: 200, w: 590, h: 200 }] }
  const s = startPlaytest({ tier: 5, seed: 215, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 30 && s.t < 6; i++) step(s, { ...botInput(s), screen: panels })
  expect(s.seen.cloudsFall).toBeUndefined()
  // With the top panel gone, the cloud in the top of the picture shows again.
  for (let i = 0; i < 60 * 3 && !bugsOnScreen(s).includes('cloudsFall'); i++) {
    step(s, { ...botInput(s), screen: { w: 590, h: 400, covers: [panels.covers[1]!] } })
  }
  expect(bugsOnScreen(s)).toContain('cloudsFall')
})

// builds-open-defects: the engine reckoned visibility at 590x400 only, so other windows drifted by a few ticks. It
// reckons in the window the view says it draws in.
it('reckons what shows in the window the picture is drawn in', () => {
  const s = startPlaytest({ tier: 5, seed: 215, bugs: [] })
  step(s, { ...botInput(s), screen: { w: 840, h: 535, covers: [] } })
  expect(picture(s)).toMatchObject({ w: 840, h: 535 })
  step(s, { ...botInput(s), screen: null })
  expect(picture(s)).toMatchObject({ w: 590, h: 400 })
})

// verify-builds-w2-r1 found fallThrough counted only once the car was 0.5 m under the floor, 0.4 to 1.1 s after the
// scene had opened a hole round it: B pressed at the hole was "Nothing broken there".
it('fallThrough is on screen whenever its hole shows in the picture, and B files it as the floor opens', () => {
  const W = 590
  const H = 400
  const key = (b: Box) => [...b.c, ...b.h].map((v) => v.toFixed(2)).join()
  // The ground the bug leaves out, as the frame drawn with the bug shows it: the void, past whatever stands in front
  // (a kerb along the lot's edge hides a sliver of hole beyond it).
  const holePx = (scene: Scene, gone: Box[]) => {
    const things = new BoxList()
    for (const b of gone) things.add(b.c, b.h, [0, 0, 0, 1], 0)
    const pic = pictureOf(W, H, scene.camera, scene.mirror, { near: scene.look.fogNear, far: scene.look.fogFar })
    return shownPx(pic, things, 1, () => ({ boxes: { a: scene.boxes, n: scene.count, stride: STRIDE } }))[0]!
  }
  for (const tier of [1, 2, 4, 6] as Tier[]) {
    const s = startPlaytest({ tier, seed: 7, bugs: ['fallThrough'] })
    let shown = 0
    let openings = 0
    let was = false
    // Three holes: on Trail West the third opens as the car flies off a ramp, with the ground under it below the frame.
    for (let i = 0; i < 60 * 21 && s.phase !== 'over'; i++) {
      step(s, botInput(s))
      // Drawing two frames a tick is slow: only where the scene leaves a hole.
      if (!fallHole(s)) {
        was = false
        continue
      }
      // The same moment drawn without the bug and with it (last, as the scene's buffer is shared): the ground blocks
      // the bug leaves out, and how plainly they show.
      const clean = structuredClone(s)
      clean.bugs = []
      const whole = frame(clean).boxes
      const { scene, boxes } = frame(s)
      const drawn = new Set(boxes.map(key))
      const gone = whole.filter((b) => b.h[1] >= 0.3 && !drawn.has(key(b)))
      const hole = s.phase === 'drive' && gone.length > 0 && holePx(scene, gone) >= 144
      if (hole) {
        shown++
        expect(bugsOnScreen(s), `tier ${tier} t ${s.t.toFixed(2)}`).toContain('fallThrough')
        if (!was) {
          openings++
          expect(reportBug(structuredClone(s)), `tier ${tier} t ${s.t.toFixed(2)}`).toEqual(['fallThrough'])
        }
      }
      was = hole
    }
    expect(openings, `tier ${tier}: the floor never opened in the picture`).toBeGreaterThan(0)
    expect(shown, `tier ${tier}`).toBeGreaterThan(20)
  }
})

// verify-builds-r2 found bounceDoubles counted as on screen for one second after each landing, while the doubled
// flights last far longer: with the car 92 m up and falling, B said "Nothing broken there".
it('bounceDoubles is on screen for the whole flight of every doubled bounce', () => {
  for (const seed of [7, 2]) {
    const s = startPlaytest({ tier: 3, seed, bugs: ['bounceDoubles'] })
    let bouncing = false
    let flights = 0
    let ticks = 0
    const missed: string[] = []
    for (let i = 0; i < 60 * 60 && s.phase !== 'over'; i++) {
      const falling = !s.car.grounded && s.car.vel[1] < -1
      const respawns = s.stats.respawns
      step(s, botInput(s))
      // A bounce: still in the air, still in one piece, falling one tick and going up the next.
      if (falling && !s.car.grounded && s.car.wrecked <= 0 && s.car.vel[1] > 1) {
        bouncing = true
        flights++
      }
      if (s.car.grounded || s.car.wrecked > 0 || s.stats.respawns > respawns) bouncing = false
      if (!bouncing) continue
      ticks++
      if (!bugsOnScreen(s).includes('bounceDoubles')) missed.push(`t ${s.t.toFixed(2)} y ${s.car.pos[1].toFixed(0)}`)
    }
    expect(flights, `seed ${seed}`).toBeGreaterThan(5)
    expect(ticks / 60, `seed ${seed}: seconds in the air on a bounce`).toBeGreaterThan(8)
    expect(missed.slice(0, 5), `seed ${seed}: ${missed.length} ticks of doubled bounce not on screen`).toEqual([])
  }
})

// verify-builds-r2 found nightNeverEnds counted as on screen from the first tick past 62 s of driving, when the clean
// game's night was 0.999: B filed it before the missing dawn showed at all.
it('nightNeverEnds is on screen only while the clean game would be visibly lighter', () => {
  const brightness = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
  const a = startPlaytest({ tier: 6, seed: 7, bugs: ['nightNeverEnds'] })
  const b = startPlaytest({ tier: 6, seed: 7, bugs: RUNS_ON })
  let shown = 0
  for (let i = 0; i < 60 * 120 && a.phase !== 'over'; i++) {
    step(a, botInput(a))
    step(b, botInput(b))
    if (!bugsOnScreen(a).includes('nightNeverEnds')) continue
    // Every quarter second from the first tick it shows: drawing two frames a tick would make this the slowest test.
    if (shown++ % 15 !== 0) continue
    // Same road, same moment: only the sky differs, and it differs enough to see.
    expect(a.car.pos).toEqual(b.car.pos)
    const dark = brightness(frame(a).scene.look.skyTop)
    const clean = brightness(frame(b).scene.look.skyTop)
    expect(clean, `drive ${(a.t - a.driveStart).toFixed(2)} s`).toBeGreaterThan(2 * dark)
  }
  expect(shown / 60).toBeGreaterThan(10)
})

it('a bug draws no dice the clean game does not draw', () => {
  // Cosmetic switches that touch neither physics nor timing leave the run's dice exactly where they were.
  for (const id of ['hornStuck', 'timerHours', 'familyCubes', 'everythingKickflip', 'voiceLoop'] as const) {
    const tier = TIERS.find((t) => BUILDS[t.build].features.includes(BUGS[id].feature))!.tier
    const a = startPlaytest({ tier, seed: 5, bugs: [id] })
    const b = startPlaytest({ tier, seed: 5, bugs: [] })
    for (let i = 0; i < 60 * 30; i++) {
      step(a, botInput(a))
      step(b, botInput(b))
    }
    expect(a.rng, id).toBe(b.rng)
  }
})
