// Helpers for the builds' tests and scripts: play a car prototype from a script.
import { botInput } from './bot'
import { DT } from './core'
import { step } from './engine'
import { BUILDS } from './ladder'
import { startDrive } from './playtest'
import type { BugId, CarBuild, DriveInput, DriveState, PlayState } from './types'

export type Script = (s: DriveState) => DriveInput

/** Drive a playtest for `secs` seconds of ticks (or until it ends), calling `each` after every tick. */
export function play(
  build: CarBuild,
  bugs: readonly BugId[],
  secs: number,
  script: Script = botInput,
  opts: { seed?: number; setup?: (s: DriveState) => void; each?: (s: DriveState) => void } = {},
): DriveState {
  const cfg = BUILDS[build]
  const s = startDrive(cfg, { tier: cfg.tier, seed: opts.seed ?? 7, bugs })
  opts.setup?.(s)
  const ticks = Math.round(secs / DT)
  for (let i = 0; i < ticks && s.phase !== 'over'; i++) {
    step(s, script(s))
    opts.each?.(s)
  }
  return s
}

/** Every number in the state is finite. */
export function allFinite(s: PlayState): boolean {
  let ok = true
  JSON.stringify(s, (_k, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) ok = false
    return v
  })
  return ok
}
