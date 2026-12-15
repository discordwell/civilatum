// The owner's three rules for the senses (2026-12-14), each played through the path a player's own face and voice
// take: the camera's classifier or the speech captions, the bridge's mapping, and the sim.
import { describe, expect, it } from 'vitest'
import { RAINBOW_HEARD } from '../../content/rainbowHeard'
import { RAINBOW_VIEWERS } from '../../content/chat'
import { BLENDSHAPES, MoodTracker, features } from '../../senses/camera/expression'
import type { Blendshape } from '../../senses/camera/expression'
import type { FaceMood } from '../../senses/camera/types'
import { createGame, dispatch, drainOutbox, step } from '../../sim/core'
import { CHAT } from '../../sim/systems/chat'
import type { Expr } from '../../sim/systems/senses/types'
import type { GameEvent, GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { faceAction, heardAction } from './map'

function liveGame(mic: 'off' | 'level' | 'speech', camera: boolean): GameState {
  const s = createGame(21)
  dispatch(s, { type: 'stream/senses', mic, camera })
  dispatch(s, { type: 'clock/goLive' })
  drainOutbox(s)
  return s
}

// ---------- 1. big expressions ----------

/** A face as MediaPipe would read it: the given blendshapes over a resting face, and a little talking jaw. */
function frame(t: number, shapes: Partial<Record<Blendshape, number>>) {
  const blend = new Float32Array(BLENDSHAPES.length)
  blend[BLENDSHAPES.indexOf('jawOpen')] = 0.05 + 0.08 * Math.abs(Math.sin(t / 130))
  for (const [k, v] of Object.entries(shapes)) blend[BLENDSHAPES.indexOf(k as Blendshape)] = v
  return { t, blend, head: { yaw: 0, pitch: 0, roll: 0 } }
}
const both = (l: Blendshape, r: Blendshape, v: number) => ({ [l]: v, [r]: v })
const GRIN = both('mouthSmileLeft', 'mouthSmileRight', 0.85)
const POLITE = both('mouthSmileLeft', 'mouthSmileRight', 0.3)
/** A warm smile, eyes in it: the camera names it happy, but it is not mugged. */
const PLEASANT = { ...both('mouthSmileLeft', 'mouthSmileRight', 0.5), ...both('eyeSquintLeft', 'eyeSquintRight', 0.2), browInnerUp: 0.1 }
const SCOWL = both('browDownLeft', 'browDownRight', 0.7)

/**
 * Plays a face through the camera's own classifier into the game: readings at 30 a second, a mood event when the mood
 * changes or its strength moves a tenth (as the camera sense sends them), each passed on by the bridge's mapping.
 * Returns the game's face at every tick.
 */
/** What the camera itself named, over the last playFace: its moods with their strengths. */
let named: { mood: FaceMood; strength: number }[] = []

function playFace(s: GameState, script: { sec: number; shapes: Partial<Record<Blendshape, number>> }[]): Expr[] {
  const rest = frame(0, {})
  const tracker = new MoodTracker(features(rest.blend, rest.head))
  const shown: Expr[] = []
  named = []
  let told: { mood: FaceMood; step: number } | null = null
  let ms = 0
  for (const part of script)
    for (let end = ms + part.sec * 1000; ms < end; ) {
      for (let k = 0; k < 3; k++, ms += 1000 / 30) {
        const r = tracker.push(frame(ms, part.shapes))
        const stepped = Math.round(r.strength * 10)
        if (r.mood === null || (told && told.mood === r.mood && told.step === stepped)) continue
        told = { mood: r.mood, step: stepped }
        named.push({ mood: r.mood, strength: r.strength })
        dispatch(s, faceAction(r.mood, r.strength))
      }
      step(s, TICK_SEC)
      shown.push(s.senses.expr)
    }
  return shown
}

describe("the owner's rule: big expressions only", () => {
  // (user, 2026-12-14) "It should force you to have visibly angry or visibly excited expressions. I'm fine with it
  // making you look a little bit ridiculous while you're playing the damn thing."
  it('reads a polite smile held for twelve seconds as no happy face at all: neutral, then bored', () => {
    const s = liveGame('off', true)
    const shown = playFace(s, [{ sec: 2, shapes: {} }, { sec: 12, shapes: POLITE }])
    expect(shown).not.toContain('happy')
    expect(shown.at(-1)).toBe('bored')
  })

  it('keeps a warm smile neutral even when the camera calls it happy: the game asks for more', () => {
    const s = liveGame('off', true)
    const shown = playFace(s, [{ sec: 2, shapes: {} }, { sec: 6, shapes: PLEASANT }])
    expect(named.some((x) => x.mood === 'happy')).toBe(true)
    expect(shown).not.toContain('happy')
  })

  it('counts a mugged grin and a hard scowl once held, each as a reaction chat sees', () => {
    const s = liveGame('off', true)
    const grin = playFace(s, [{ sec: 2, shapes: {} }, { sec: 3, shapes: GRIN }])
    expect(grin.at(-1)).toBe('happy')
    const scowl = playFace(s, [{ sec: 3, shapes: SCOWL }])
    expect(scowl.at(-1)).toBe('frustrated')
  })

  it('lets a grin that only flashes go by', () => {
    const s = liveGame('off', true)
    const shown = playFace(s, [{ sec: 2, shapes: {} }, { sec: 0.6, shapes: GRIN }, { sec: 4, shapes: {} }])
    expect(shown).not.toContain('happy')
  })
})

// ---------- 2. generous shout-outs ----------

/** A rainbow viewer on screen, as chat puts one there. */
function showRainbow(s: GameState, id: string): number {
  const v = RAINBOW_VIEWERS.find((x) => x.id === id)!
  const at = s.clock.sec
  s.chat.rainbow = { id: 777, viewer: v.id, name: v.name, say: v.say, text: '', at, until: at + CHAT.rainbowSec, talk: 0 }
  return 777
}
const shoutedOut = (events: GameEvent[]) => events.some((e) => e.type === 'chat/shoutout')

/** What the sim does with one caption from the recognizer, through the bridge's mapping. */
function hear(id: string, caption: string): boolean {
  const s = liveGame('speech', false)
  showRainbow(s, id)
  const a = heardAction(caption, false)
  if (a) dispatch(s, a)
  return shoutedOut(drainOutbox(s))
}

describe("the owner's rule: generous shout-outs", () => {
  // (user, 2026-12-14) "Also shoutouts should be fairly generous about name recognition."
  it('fires on every rainbow name said alone, with no cue word, as one word or several, and on two of its words', () => {
    for (const v of RAINBOW_VIEWERS) {
      const parts = v.say.split(' ')
      expect(hear(v.id, v.say), v.id).toBe(true)
      expect(hear(v.id, parts.join('')), v.id).toBe(true)
      expect(hear(v.id, `${parts.at(-1)} ${parts[0]}`), v.id).toBe(true)
    }
  })

  it('fires on every line Chrome heard when a name was said, so the matcher never gets stingier', () => {
    const heard = Object.entries(RAINBOW_HEARD).flatMap(([id, row]) => row.voices.map((x) => [id, x] as const))
    expect(heard.length).toBeGreaterThanOrEqual(3 * RAINBOW_VIEWERS.length)
    for (const [id, x] of heard) {
      expect(hear(id, x.heard), `${id}: "${x.heard}"`).toBe(true)
      if (x.firedOn !== null) expect(hear(id, x.firedOn), `${id}: "${x.firedOn}"`).toBe(true)
    }
  })

  it('with no speech model, fires on pointing at the name and talking for 0.6 s', () => {
    const s = liveGame('level', false)
    const id = showRainbow(s, RAINBOW_VIEWERS[0]!.id)
    dispatch(s, { type: 'chat/point', id })
    const events: GameEvent[] = []
    for (let t = 0; t < 0.65; t += TICK_SEC) {
      dispatch(s, { type: 'stream/voice', speaking: true, level: 0.5, yell: false })
      step(s, TICK_SEC)
      events.push(...drainOutbox(s))
    }
    expect(shoutedOut(events)).toBe(true)
  })
})

// ---------- 3. sayable names ----------

describe("the owner's rule: names that sound like Twitch usernames and that the model can pick up", () => {
  // (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
  // should also be something you can say and the model can pick up."
  it('has every rainbow name in the table of what Chrome heard, and none that left the content', () => {
    expect(Object.keys(RAINBOW_HEARD).sort()).toEqual(RAINBOW_VIEWERS.map((v) => v.id).sort())
    for (const v of RAINBOW_VIEWERS) expect(RAINBOW_HEARD[v.id]!.say, v.id).toBe(v.say)
  })

  it('has every name, said alone, heard whole and shouted out for at least two of three voices', () => {
    for (const [id, row] of Object.entries(RAINBOW_HEARD)) {
      expect(row.voices.length, id).toBeGreaterThanOrEqual(3)
      expect(row.voices.filter((x) => x.whole && x.firedOn !== null).length, id).toBeGreaterThanOrEqual(2)
    }
  })
})
