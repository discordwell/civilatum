// The ways of not playing Deadwatch, as scripts: what the audience must never take for play (user, 2026-12-14: "if
// you're just sitting around in Overlock or if you're just playing on autopilot, people are just going to be so
// annoyed"). The scripted players that do play are a person's hands (sim/systems/deadwatch/hand.ts). Seeded, so a match
// one of them is left alone with replays like any other.
import { DT, STILL, wrap } from './engine'
import type { DeadwatchInput, DeadwatchState } from './engine'

/**
 * idle: nothing at all. wall: W held, into a wall and against it. weight: something heavy on the mouse button. frozen:
 * the crosshair parked and the trigger clicked. spin: turning on the spot, never firing. spinfire: the same, clicking
 * all the while; spinclick: slower, with a click about once a second. wave: the mouse waved to and fro, with a click
 * about once a second. spray: the view thrown about and the trigger clicked wherever it lands. wander: walking about
 * and looking around, never firing.
 */
export type BotKind = 'idle' | 'wall' | 'weight' | 'frozen' | 'spin' | 'spinfire' | 'spinclick' | 'wave' | 'spray' | 'wander'
export const BOT_KINDS: readonly BotKind[] = ['idle', 'wall', 'weight', 'frozen', 'spin', 'spinfire', 'spinclick', 'wave', 'spray', 'wander']

export interface DeadwatchBot {
  readonly kind: BotKind
  input(s: DeadwatchState): DeadwatchInput
}

export function dice(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createBot(kind: BotKind, seed = 1): DeadwatchBot {
  const r = dice(seed)
  let nextClick = 0
  let nextLook = 0
  let look = { yaw: 0, pitch: 0 }
  let walk = { fwd: 0, side: 0 }
  /** A click about every `every` seconds: down for a step, up again. */
  const click = (s: DeadwatchState, every: number): boolean => {
    if (s.t < nextClick) return false
    nextClick = s.t + every * (0.8 + 0.4 * r())
    return true
  }
  const answer = (s: DeadwatchState): Partial<DeadwatchInput> => {
    switch (kind) {
      case 'idle':
        return {}
      case 'wall':
        return { walk: { fwd: 1, side: 0 } }
      case 'weight':
        return { trigger: true }
      case 'frozen':
        return { trigger: click(s, 0.6), reload: s.player.mag[s.player.gun] === 0 }
      case 'spin':
      case 'spinfire':
        return { turn: { yaw: 3 * DT, pitch: 0 }, trigger: kind === 'spinfire' && click(s, 0.25) }
      case 'spinclick':
        return { turn: { yaw: 1 * DT, pitch: 0 }, trigger: click(s, 1) }
      case 'wave':
        return { turn: { yaw: 3.8 * Math.cos(Math.PI * s.t) * DT, pitch: 0 }, trigger: click(s, 0.9) }
      case 'spray':
      case 'wander': {
        if (s.t >= nextLook) {
          nextLook = s.t + (kind === 'spray' ? 0.35 : 1.5) * (0.6 + 0.8 * r())
          look = { yaw: s.player.yaw + (r() - 0.5) * 4, pitch: (r() - 0.4) * 0.8 }
          walk = kind === 'spray' ? walk : { fwd: r() < 0.7 ? 1 : 0, side: Math.floor(r() * 3) - 1 }
        }
        const most = 12 * DT
        const near = (v: number): number => Math.max(-most, Math.min(most, v))
        return {
          walk,
          turn: { yaw: near(wrap(look.yaw - s.player.yaw)), pitch: near(look.pitch - s.player.pitch) },
          trigger: kind === 'spray' && click(s, 0.28),
        }
      }
    }
  }
  return { kind, input: (s) => ({ ...STILL, ...answer(s) }) }
}
