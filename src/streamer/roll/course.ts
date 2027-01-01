import { along, clamp, ease, TAU } from './math'
import { HEAP, RING } from './shape'
import type { Bug, Course, CourseId, Gap, SectionId, Section, Thing, Tilt } from './types'

// The three courses as data, and what the rules and the picture ask of them. tasks/bigcheese.md says why each thing stands
// where it stands.

/** Lips stand where the wedge comes round 1.3 m before the edge, so that every one can be jumped on the thunk. */
const lip = (k: number) => TAU * k + 0.1

/** The canvas stands a little over the way: any hop lands on it, and who only rolls on does not. */
export const CANVAS = 0.35
/** A wheel finds hold on it this far before its cloth begins: its front is over it by then. A wheel fits in before it. */
export const HEM = 0.9
const plan = { z: 0, wide: 1 }
const cone = (x: number, z: number): Thing => ({ kind: 'cone', x, z, long: 0.6, wide: 0.5 })
/** A wheel can stand on the whole of it, this high. */
const flat = (long: number, h: number) => [[0, h], [long, h]] as const

const sections: Section[] = [
  { id: 'plate', from: -6, to: 31, wide: 3.3, kerb: true },
  { id: 'trail', from: 31, to: 69, wide: 1.5, kerb: false },
  { id: 'road', from: 69, to: 119, wide: 2.45, kerb: false },
  { id: 'ramps', from: 119, to: 182, wide: 1.9, kerb: false },
  { id: 'family', from: 182, to: 216, wide: 2.2, kerb: false },
  { id: 'storm', from: 216, to: 236, wide: 1.3, kerb: false },
  { id: 'tower', from: 236, to: 258, wide: 1.2, kerb: false },
]
const tilts: Tilt[] = [
  // Where he comes in the plate hangs down on one side: he leans, and the key is beside him. Out on the island A and D have steered, in here they keep him upright, and whoever found that out at the first thing
  // in his way was stuck there for half a minute (a stranger, 2026-12-31). Nothing can happen to him here.
  { from: 2.6, to: 7.8, by: 0.62, soft: true },
  { from: 34, to: 43, by: -0.45 }, { from: 45.5, to: 54, by: 0.5 },
  { from: 71, to: 79, by: 0.3 }, { from: 107, to: 116, by: -0.34 },
  { from: 132, to: 138, by: 0.45 }, { from: 158.6, to: 164, by: -0.36 },
  // The boards of the tower, each lying a little to its side.
  { from: 236.4, to: 241.3, by: -0.45 }, { from: 241.6, to: 246.6, by: 0.5 }, { from: 247.1, to: 250.8, by: -0.6 },
  { from: 251.3, to: 255.7, by: 0.65 },
]
const gaps: Gap[] = [
  { from: lip(9), to: 66.4, deep: 1.7, fall: 'slip' },
  { from: lip(16), to: 104.8, deep: 0.6, fall: 'slip' },
  // So wide that a mere tap falls short, but not one on the thunk.
  { from: lip(24), to: 156.3, deep: 0.6, fall: 'well' },
  { from: lip(27), to: 173.2, deep: 0.6, fall: 'drop' },
  { from: lip(34), to: 216.5, deep: 0.6, fall: 'well' },
]
/** On top of the spiral: the far side of a jump a little lower than its lip, and two runs down on which the wheel gets away, each with a kicker at its foot. */
const bumps = [
  [lip(16), 0], [104.8, -0.35], [107.5, 0],
  [121, 0], [lip(20), 1.15], [lip(20) + 0.01, 0.3], [130.8, -0.7], [131.6, -0.7], [137.6, 1.75], [138.5, 1.8], [146.4, -1.05], [147.6, -1.05], [lip(24), 0.05], [156.3, -0.3],
  [161, 1.2], [162.3, 1.2], [166.6, -0.75], [167.4, -0.75], [lip(27), 0.05], [173.2, -0.3], [176, 0],
] as const

const heap: Thing[] = [
  // the plate
  { ...plan, kind: 'chalk', x: 8, long: 5.4, wide: 1.4 },
  { ...plan, kind: 'bar', x: lip(3) - 0.25, long: 0.5, wide: 3.3, tops: flat(0.5, 0.36) },
  // the trail: the wagon's canvas is all there is over the river
  { ...plan, kind: 'ox', x: 54.4, long: 2.6, z: 3.4 },
  { ...plan, kind: 'canvas', x: 57.3, long: 7.8, wide: 1.9, tops: flat(7.8, CANVAS) },
  // the road
  // None of them on a space bar, neither before the car nor before the gap (tells.ts).
  cone(72.5, 0.6), cone(75.2, -0.7), cone(77.6, 1.5), cone(78.4, -1.6), cone(83.6, -1.8),
  { ...plan, kind: 'car', x: 86, long: 6, z: -0.7, wide: 1.75,
    tops: [[0, 1.05], [1.2, 1.1], [1.9, 1.95], [4.2, 1.95], [4.9, 1.1], [6, 1]] },
  cone(94.6, -1.8), cone(97.2, -1.9),
  // It reaches out over the gap to him, so high that hardly anything but the thunk takes him up there. Its inner edge lies
  // within the narrower way of the ramps, which begins where it ends.
  { ...plan, kind: 'rail', x: 103.2, long: 15.6, z: -1.2, wide: 0.66, tops: [[0, 3.2], [5, 2.9], [10, 1.45], [15.6, 0]] },
  cone(106.9, 1.5), cone(109.3, 1.6), cone(112.2, 0.1), cone(114.8, 1.2),
  // the ramps
  // The jury sits so far past the place where he comes down that he is not in front of its marks. Up the slope it sits in steps.
  { ...plan, kind: 'ducks', x: 133.2, long: 2.4, z: -2.75 },
  { ...plan, kind: 'ducks', x: 160.4, long: 2.4, z: -2.75 },
  { ...plan, kind: 'flag', x: 178, long: 0.4, z: -1.6 },
  { ...plan, kind: 'ducks', x: 179, long: 2.4, z: -2.75 },
  // the family. The cases go round and round: each waits its turn in the wagon.
  ...[0, 1, 2, 3, 4, 5].map((): Thing => ({ kind: 'suitcase', x: 204.6, z: 0, long: 0.9, wide: 0.8 })),
  { ...plan, kind: 'wagon', x: 205, long: 8.7, wide: 2.2, roof: [5.7, 6],
    tops: [[0, 0.1], [0.5, 0.3], [2, 0.3], [2.4, 0.72], [2.9, 0.72], [3.3, 0.3], [4.6, 0.3], [5, 0.72], [5.5, 0.72], [6, 0.5],
      [6.5, 0.85], [8.7, 0.7]] },
  { ...plan, kind: 'grandma', x: 209.4, long: 1.2 },
  { ...plan, kind: 'dog', x: 210.6, long: 0.9, z: -1.1, wide: 0.5 },
  // the storm
  { ...plan, kind: 'cloud', x: 217, long: 18, wide: 2 },
  { ...plan, kind: 'gust', x: 217.8, long: 4, hard: 0.7 },
  { ...plan, kind: 'gust', x: 225.4, long: 4 },
  // the tower
  { ...plan, kind: 'board', x: 236.4, long: 4.7, wide: 1.2, look: 'door' },
  { ...plan, kind: 'board', x: 241.6, long: 5, wide: 1.2, look: 'ladder' },
  { ...plan, kind: 'board', x: 247.1, long: 3.7, wide: 1.2, look: 'sign' },
  { ...plan, kind: 'board', x: 251.3, long: 4.4, wide: 1.2, look: 'surf' },
  { ...plan, kind: 'button', x: 256.2, long: 1.8, wide: 1.2 },
]

/** Points close enough for a smooth climb, with a seam at every edge there is. */
function climb(long: number): [number, number][] {
  const seams = [-6, 6, HEAP.tower, long, ...bumps.map(([x]) => x), ...gaps.flatMap((g) => [g.from, g.to]),
    ...sections.map((s) => s.to), ...Array.from({ length: Math.ceil(long / 4) }, (_, i) => i * 4)]
  return [...new Set(seams)].filter((x) => x <= long).sort((a, b) => a - b).map((x) => [x, HEAP.rise(x) + along(bumps, x)])
}

const full: Course = { id: 'full', shape: HEAP, goal: 256.5, long: 258, built: 258, sections, tilts, gaps, things: heap,
  floor: climb(258), steps: [] }

export const COURSES: Record<CourseId, Course> = {
  full,
  beta: { ...full, id: 'beta', goal: 178, long: 181.5, built: 182 },
  test: {
    id: 'test', shape: RING, goal: 78.3, long: 82.5, built: 88,
    sections: [
      { id: 'grey', from: -2.5, to: 40, wide: 3, kerb: false },
      { id: 'grey', from: 40, to: 53.4, wide: 1, kerb: false },
      { id: 'grey', from: 53.4, to: 83, wide: 3, kerb: false },
    ],
    // The beam tilts one way and then a little the other: who only holds W mostly goes over.
    tilts: [{ from: 40.2, to: 47.7, by: -0.75 }, { from: 47.7, to: 53.3, by: 0.6 }, { from: 62, to: 72, by: 0.5 }],
    gaps: [{ from: lip(9), to: 59.9, deep: 0.6, fall: 'slip' }],
    // A ramp, three steps, a hop each, and the beam.
    floor: [[-2.5, 0], [15, 0], [23, 1.2], [28, 1.2], [28, 1.7], [32, 1.7], [32, 2.2], [36, 2.2], [36, 2.7], [53.4, 2.7],
      [lip(9), 3], [59.9, 3], [72, 3.8], [83, 3.8]],
    steps: [[28, 1.7], [32, 2.2], [36, 2.7]],
    things: [{ ...plan, kind: 'cube', x: 79.6, long: 2, wide: 1 }],
  },
}

/** jumpGone: a plank lies over every gap, and up everything one has to jump. */
function planked(c: Course): Course {
  const lay = (from: number, to: number, tops: [number, number][], at: Pick<Thing, 'z' | 'wide'>): Thing =>
    ({ kind: 'plank', x: from, long: to - from, z: at.z, wide: at.wide, tops })
  /** Up on the one side and down on the other. */
  const over = (from: number, to: number, run: number, high: number, at: Pick<Thing, 'z' | 'wide'>) =>
    lay(from - run, to + run, [[0, 0], [run, high], [to - from + run, high], [to - from + 2 * run, 0]], at)
  const planks = [
    ...c.gaps.map((g) => over(g.from, g.to, 1.3, c.things.some((t) => t.kind === 'canvas' && t.x > g.from && t.x < g.to) ? 0.55 : 0.16,
      { z: 0, wide: width(c, g.from - 0.1) })),
    ...c.things.filter((t) => t.kind === 'bar').map((t) => over(t.x, t.x + t.long, 1.9, t.tops![0][1] + 0.06, t)),
    ...c.things.filter((t) => t.kind === 'car').map((t) => lay(t.x - 3.4, t.x + 0.05, [[0, 0], [3.4, t.tops![0][1] + 0.03]], t)),
    ...c.steps.map(([x, top]) => lay(x - 2.2, x, [[0, 0], [2.2, top - floor(c, x - 0.01)]], { z: 0, wide: width(c, x - 0.1) })),
  ].sort((a, b) => a.x - b.x)
  return { ...c, gaps: [], steps: [], things: [...c.things, ...planks] }
}
/** cannotFall: not where there is no way either. Only the canvas stands up out of the air. */
const solid = (c: Course): Course => ({ ...c, gaps: [], things: c.things.map((t) =>
  t.kind === 'canvas' ? { ...t, tops: [[0, 0], [1, CANVAS], [t.long - 1, CANVAS], [t.long, 0]] } : t) })
const changed = (change: (c: Course) => Course) =>
  Object.fromEntries(Object.values(COURSES).map((c) => [c.id, change(c)])) as Record<CourseId, Course>

/** The course as this run has it: two of the bugs lay it out anew. */
export function courseOf({ course, bugs }: { course: CourseId; bugs?: readonly Bug[] }): Course {
  if (!bugs?.length) return COURSES[course]
  return (bugs.includes('jumpGone') ? PLANKED : bugs.includes('cannotFall') ? SOLID : COURSES)[course]
}
export const floor = (c: Course, x: number) => along(c.floor, x)
export const slope = (c: Course, x: number) => (floor(c, x + 0.4) - floor(c, x - 0.4)) / 0.8
export const sectionAt = (c: Course, x: number): Section =>
  c.sections.find((s) => x < s.to) ?? c.sections[c.sections.length - 1]
export const width = (c: Course, x: number) => sectionAt(c, x).wide
export const gapAt = (c: Course, x: number) => c.gaps.find((g) => x > g.from && x < g.to)
export const nextGap = (c: Course, x: number) => c.gaps.find((g) => x < g.to)

const PLANKED = changed(planked)
const SOLID = changed(solid)

/** How far the boards tilt at x, -1 to 1: it comes and goes over 2 m. */
export function tilt(c: Course, x: number) {
  const t = c.tilts.find((k) => x > k.from && x < k.to)
  return t ? t.by * ease(clamp(Math.min(x - t.from, t.to - x) / 2)) : 0
}
/** Metres behind a soft one in which nobody goes over either: there he comes upright by himself, whatever he still holds down. As far as the first thing in his way: with four of them every beginner fell once
 * right behind it (roll.check.ts). */
const RIGHTS = 9.4
export function soft(c: Course, x: number): 'on' | 'behind' | null {
  const t = c.tilts.find((k) => k.soft && x > k.from && x < k.to + RIGHTS)
  return t ? (x < t.to ? 'on' : 'behind') : null
}
/** Metres the way drops for each metre outwards where it tilts. */
export const STEEP = 0.45
/** The height of the way at x, z, its tilt with it. */
export const ground = (c: Course, x: number, z = 0) => floor(c, x) - z * tilt(c, x) * STEEP

/** Where each section can be started from by hand, and what the page calls it. */
export const STARTS: readonly { id: SectionId; name: string; x: number }[] = [
  { id: 'plate', name: 'Plate', x: 0 },
  { id: 'trail', name: 'Trail', x: 32 },
  { id: 'road', name: 'Road', x: 69.5 },
  { id: 'ramps', name: 'Ramps', x: 120 },
  { id: 'family', name: 'Family', x: 180 },
  { id: 'storm', name: 'Storm', x: 217 },
  { id: 'tower', name: 'Tower', x: 236 },
]
