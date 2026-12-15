// Helpers for the builds' tests and scripts: drive a playtest from a script, and read a frame's boxes.
import { botInput } from './bot'
import { DT } from './core'
import { step } from './engine'
import { startPlaytest } from './playtest'
import { STRIDE, buildScene, newView, type Scene } from './render/scene'
import { NO_INPUT, type BugId, type DriveInput, type DriveState, type Tier } from './types'

export type Script = (s: DriveState) => DriveInput

/** Drive a playtest for `secs` seconds of ticks (or until it ends), calling `each` after every tick. */
export function play(
  tier: Tier,
  bugs: readonly BugId[],
  secs: number,
  script: Script = botInput,
  opts: { seed?: number; setup?: (s: DriveState) => void; each?: (s: DriveState) => void } = {},
): DriveState {
  const s = startPlaytest({ tier, seed: opts.seed ?? 7, bugs })
  opts.setup?.(s)
  const ticks = Math.round(secs / DT)
  for (let i = 0; i < ticks && s.phase !== 'over'; i++) {
    step(s, script(s))
    opts.each?.(s)
  }
  return s
}

/** Get through the title screen and the packing minute the way the bot does, then follow `drive`. */
export const afterPacking =
  (drive: Script): Script =>
  (s) =>
    s.phase === 'drive' && !s.card ? drive(s) : botInput(s)

export const hold =
  (input: Partial<DriveInput>): Script =>
  () => ({ ...NO_INPUT, ...input })

export interface Box {
  c: [number, number, number]
  h: [number, number, number]
  col: [number, number, number]
}

/** The boxes of the frame this state draws, copied out of the scene's shared buffer. */
export function frame(s: DriveState, wallTime = 1): { scene: Scene; boxes: Box[] } {
  const scene = buildScene(s, newView(), wallTime)
  const a = scene.boxes
  const boxes: Box[] = []
  for (let i = 0; i < scene.count; i++) {
    const o = i * STRIDE
    boxes.push({
      c: [a[o]!, a[o + 1]!, a[o + 2]!],
      h: [a[o + 3]!, a[o + 4]!, a[o + 5]!],
      col: [a[o + 10]!, a[o + 11]!, a[o + 12]!],
    })
  }
  return { scene, boxes }
}

/** Every number in the state is finite. */
export function allFinite(s: DriveState): boolean {
  let ok = true
  JSON.stringify(s, (_k, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) ok = false
    return v
  })
  return ok
}
