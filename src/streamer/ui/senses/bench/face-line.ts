// Scores the big-face line on recorded camera readings (SPEC 11): every mood the camera reported over a reel of acted
// lines is played into the real sim, at the times it came, and the game's own rule (SENSES.bigFace and bigFaceKeep)
// decides which faces count. For each acted intensity it prints the share of clips whose face crossed the line, as
// a sweep of lines, so the choice can be read off the table.
//
//   npx tsx src/streamer/ui/senses/bench/face-line.ts <manifest.json> <record.json> [<manifest> <record> ...]
//
// A manifest is a reel's segment list (face-reel.mjs's intensity.json, or the camera check's accuracy.json); a record
// holds the camera's mood events with the segment each came in (face-reel.mjs record, or the camera r3 verify's).
import { readFileSync } from 'node:fs'
import { createGame, dispatch, step } from '../../../sim/core'
import { SENSES, cameraFace } from '../../../sim/systems/senses'
import type { Expr } from '../../../sim/systems/senses/types'
import { TICK_SEC } from '../../../sim/types'

interface Segment {
  id: number
  kind: string
  truth: string
  dur: number
  clip?: string
  level?: string
  set?: string
}
interface MoodEvent {
  seg: number
  at: number
  mood: Expr
  strength: number
}
interface Clip {
  group: string
  truth: Expr
  dur: number
  /** The mood events in the clip, at ms from its start; the first is the camera's read as the clip began. */
  events: { t: number; mood: Expr; strength: number }[]
}

/** CREMA-D's file names carry the acted intensity: LO, MD, HI, or XX (unspecified, an ordinary acted line). */
function groupOf(s: Segment): string | null {
  if (s.kind !== 'test' || !s.clip || (s.set !== undefined && s.set !== 'crema')) return null
  const m = /_(NEU|HAP|ANG|DIS)_(LO|MD|HI|XX)$/.exec(s.clip)
  if (!m) return null
  const emotion = m[1] === 'NEU' ? 'neutral' : m[1] === 'HAP' ? 'happy' : 'angry'
  return emotion === 'neutral' ? 'neutral' : `${emotion} ${m[2]}`
}

function clipsOf(manifestPath: string, recordPath: string): Clip[] {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { segments: Segment[] }
  const raw = JSON.parse(readFileSync(recordPath, 'utf8')) as { rec: { moods: MoodEvent[]; segStarts: Record<string, number> } }
  const { moods, segStarts } = raw.rec
  const out: Clip[] = []
  for (const s of manifest.segments) {
    const group = groupOf(s)
    const start = segStarts[s.id]
    if (!group || start === undefined) continue
    const end = start + s.dur * 1000
    const before = moods.filter((m) => m.at < start).at(-1)
    const inside = moods.filter((m) => m.at >= start && m.at < end)
    const events = [
      ...(before ? [{ t: 0, mood: before.mood, strength: before.strength }] : []),
      ...inside.map((m) => ({ t: m.at - start, mood: m.mood, strength: m.strength })),
    ]
    out.push({ group, truth: s.truth as Expr, dur: s.dur, events })
  }
  return out
}

/** Plays one clip's camera reads into a live game with the camera on; what the game's face showed, tick by tick. */
function faces(clip: Clip): Expr[] {
  const s = createGame(1)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: true })
  dispatch(s, { type: 'clock/goLive' })
  const shown: Expr[] = []
  let next = 0
  for (let t = 0; t < clip.dur * 1000; t += TICK_SEC * 1000) {
    while (next < clip.events.length && clip.events[next]!.t <= t) {
      const e = clip.events[next++]!
      dispatch(s, { type: 'stream/face', expr: e.mood, strength: e.strength })
    }
    step(s, TICK_SEC)
    shown.push(s.senses.camera ? cameraFace(s.senses.camera, s.clock.sec) : 'neutral')
  }
  return shown
}

const pct = (a: number, b: number): string => (b === 0 ? '-' : `${Math.round((100 * a) / b)}%`.padStart(4))

/** The longest run of ticks showing `want`, in seconds. */
function longest(f: Expr[], want: (e: Expr) => boolean): number {
  let best = 0
  let run = 0
  for (const x of f) {
    run = want(x) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best * TICK_SEC
}

function table(clips: Clip[], lines: number[], holdSec: number): void {
  const groups = [...new Set(clips.map((c) => c.group))].sort()
  void holdSec
  console.log(`clips crossing the line: the acted kind of face counted at some moment; n = clips`)
  console.log(`${'group'.padEnd(12)} ${'n'.padStart(3)}  ${lines.map((l) => `>=${l.toFixed(2)}`.padStart(7)).join(' ')}`)
  const results: Record<string, Record<string, number>> = {}
  for (const g of groups) {
    const cs = clips.filter((c) => c.group === g)
    const row = lines.map((line) => {
      SENSES.bigFace = line
      SENSES.bigFaceKeep = Math.min(line, KEEP)
      const crossed = cs.filter((c) => {
        const f = faces(c)
        // A neutral line crosses when any big face shows; an acted line when its own kind shows.
        const want = c.truth === 'neutral' ? (x: Expr) => x === 'happy' || x === 'frustrated' : (x: Expr) => x === c.truth
        return longest(f, want) >= holdSec
      }).length
      ;(results[g] ??= {})[line] = crossed / cs.length
      return pct(crossed, cs.length).padStart(7)
    })
    console.log(`${g.padEnd(12)} ${String(cs.length).padStart(3)}  ${row.join(' ')}`)
  }
}

const KEEP = SENSES.bigFaceKeep
const args = process.argv.slice(2)
if (args.length < 2 || args.length % 2) throw new Error('usage: face-line.ts <manifest> <record> [<manifest> <record> ...]')
const clips: Clip[] = []
for (let i = 0; i < args.length; i += 2) clips.push(...clipsOf(args[i]!, args[i + 1]!))
console.log(`game rule: bigFace (swept), bigFaceKeep ${KEEP}; ${clips.length} clips`)
// The sweep runs the game's rule as it stands, hold included, then again with no hold for comparison.
const HOLD = SENSES.bigFaceHoldSec
for (const hold of [HOLD, 0]) {
  SENSES.bigFaceHoldSec = hold
  console.log(`\nheld ${hold} s before it counts`)
  table(clips, [0.5, 0.6, 0.7, 0.8, 0.9], TICK_SEC)
}
