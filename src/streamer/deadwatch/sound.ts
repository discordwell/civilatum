// Deadwatch's sounds, synthesized from the store-free primitives in src/ui/audio/synth.ts: a flat pistol crack and a
// shotgun's boom with the hall's slap after them, the wet knock of a hit, and the dead: low throats and dragging feet,
// panned and dimmed by where they are, so one behind you is heard before it is seen.
import { bell, leveled, mallet, mtof, noise, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { placeOf } from './ending/ending'
import { createScore } from './ending/score'
import { createBathSound } from './bathSound'
import { createOfficeSound } from './officeSound'
import { wrap } from './engine'
import type { DeadwatchEvent, DeadwatchState } from './engine'

export interface DeadwatchSound {
  /** Opens the audio; browsers allow it only from a click or a key press, so the view calls it from one. */
  unlock(): void
  /** They stop to hear him: the nearest says "hm?". */
  hm(s: DeadwatchState): void
  /** One step's events, and the throats of the dead near the player; while a match's ending plays, its music. */
  play(events: readonly DeadwatchEvent[], s: DeadwatchState): void
  dispose(): void
}

/** This game against the desk's other sounds. */
export const DEADWATCH_LEVEL = 0.5

/**
 * Where the sounds go: the desk's games bus behind its one mute and its limiter (ui/audio/engine.ts gameOut), or an
 * audio context of its own when nobody hands one over (the part page).
 */
export function createSound(shared?: () => Out | null, volume = DEADWATCH_LEVEL): DeadwatchSound {
  let own: AudioContext | null = null
  let ownOut: Out | null = null
  /** Engine seconds before which no more throats, so a crowd is a murmur and not a wall. */
  let nextGroan = 0
  const dice = (): number => Math.random()
  const score = createScore()

  const outNow = (): Out | null => {
    if (!shared) return own?.state === 'running' ? ownOut : null
    const o = shared()
    return o && leveled(o, volume)
  }

  /** Where a point sounds from: left to right, and how loud over the distance. */
  const from = (s: DeadwatchState, x: number, z: number): { pan: number; near: number } => {
    const p = s.player
    const d = Math.hypot(x - p.x, z - p.z)
    return { pan: 0.85 * Math.sin(wrap(Math.atan2(x - p.x, -(z - p.z)) - p.yaw)), near: 1 / (1 + 0.035 * d * d) }
  }

  const office = createOfficeSound(from)
  const baths = createBathSound(from)

  const groan = (o: Out, t: number, s: DeadwatchState): void => {
    const g = s.ghouls[Math.floor(dice() * s.ghouls.length)]
    if (!g) return
    const { pan, near } = from(s, g.x, g.z)
    const f = (g.kind === 'brute' ? 52 : g.kind === 'runner' ? 128 : 78) * (0.85 + 0.4 * g.look)
    const d = 0.5 + 0.7 * dice()
    tone(o, { t, f, to: f * (0.7 + 0.5 * dice()), glide: d, a: 0.12, d, peak: 0.42 * near, type: 'sawtooth', lp: 420 + 500 * near, pan, vib: [5 + 4 * dice(), 0.35], send: 0.25 })
    noise(o, { t, a: 0.1, d: d * 0.8, peak: 0.1 * near, bp: 480 + 300 * g.look, q: 3, pan, send: 0.2 })
  }

  return {
    unlock() {
      if (shared) return
      if (!own) {
        own = new AudioContext()
        const master = own.createGain()
        master.gain.value = volume
        const comp = own.createDynamicsCompressor()
        comp.threshold.value = -14
        comp.ratio.value = 4
        master.connect(comp)
        comp.connect(own.destination)
        ownOut = { ctx: own, dest: master }
      }
      // Closed while it wakes (the window went in the same press): nothing is left to wake.
      if (own.state === 'suspended') void own.resume().catch(() => {})
    },
    hm(s) {
      const o = outNow()
      const p = s.player
      const g = [...s.ghouls].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
      if (!o || !g) return
      const { pan, near } = from(s, g.x, g.z)
      const f = (g.kind === 'brute' ? 62 : g.kind === 'runner' ? 140 : 92) * (0.9 + 0.3 * g.look)
      const t = o.ctx.currentTime + 0.22
      tone(o, { t, f: f * 0.92, to: f * 1.55, glide: 0.24, a: 0.05, d: 0.3, peak: 0.42 * near, type: 'sawtooth', lp: 620 + 300 * near, pan, send: 0.25 })
    },
    play(events, s) {
      const o = outNow()
      if (!o) return
      if (s.ending) return score.play(o, s.ending, placeOf(s.opens.ground))
      const t = o.ctx.currentTime + 0.005
      if (s.t >= nextGroan || nextGroan - s.t > 5) {
        nextGroan = s.t + Math.max(0.35, 2.4 - 0.18 * s.ghouls.length) * (0.6 + 0.8 * dice())
        groan(o, t, s)
      }
      office.play(o, t, events, s)
      baths.play(o, t, events, s)
      for (const ev of events) {
        switch (ev.type) {
          case 'shot':
            if (ev.gun === 'pistol') {
              noise(o, { t, d: 0.09, peak: 0.55, hp: 300, lp: 9000, lpTo: 900 })
              tone(o, { t, f: 190, to: 48, glide: 0.08, d: 0.13, a: 0.001, peak: 0.6 })
              noise(o, { t: t + 0.05, d: 0.32, peak: 0.1, lp: 1600, lpTo: 300, send: 0.4 })
            } else {
              noise(o, { t, d: 0.2, peak: 0.7, hp: 120, lp: 6000, lpTo: 300 })
              tone(o, { t, f: 120, to: 32, glide: 0.16, d: 0.28, a: 0.001, peak: 0.8 })
              noise(o, { t: t + 0.06, d: 0.55, peak: 0.16, lp: 1100, lpTo: 200, send: 0.5 })
              noise(o, { t: t + 0.34, d: 0.05, peak: 0.22, bp: 1700, q: 2 })
              noise(o, { t: t + 0.46, d: 0.05, peak: 0.24, bp: 1200, q: 2 })
            }
            if (ev.hits.every((h) => h.kind === 'solid')) noise(o, { t: t + 0.03, d: 0.07, peak: 0.12, bp: 2300, q: 1.6 })
            break
          case 'dry':
            noise(o, { t, d: 0.02, peak: 0.25, hp: 3000 })
            tone(o, { t, f: 1500, d: 0.02, peak: 0.06, type: 'square' })
            break
          case 'reload':
            noise(o, { t, d: 0.05, peak: 0.6, bp: 2200, q: 2 })
            noise(o, { t: t + 0.32, d: 0.06, peak: 0.5, bp: 900, q: 2 })
            break
          case 'reloaded':
            noise(o, { t, d: 0.04, peak: 0.4, bp: 1900, q: 1.5 })
            tone(o, { t, f: 520, to: 340, d: 0.05, peak: 0.1, type: 'triangle' })
            break
          case 'swap':
            noise(o, { t, d: 0.08, peak: 0.12, bp: 1300, q: 1.2 })
            break
          case 'hit':
            // Over the crack of the shot that made it, so the ear knows before the eye does.
            noise(o, { t: t + 0.02, d: 0.09, peak: 0.8, lp: 1100, lpTo: 300 })
            bell(o, { t: t + 0.02, f: ev.part === 'head' ? 1900 : 1250, ratio: 2.7, index: 0.6, d: 0.07, peak: 0.28 })
            break
          case 'kill':
            noise(o, { t, d: 0.18, peak: 0.8, lp: 1300, lpTo: 180 })
            tone(o, { t, f: 150, to: 55, d: 0.2, peak: 0.3, type: 'triangle' })
            if (ev.headshot) {
              // The one sound that says head: a hollow crack and a short bright tick over it.
              noise(o, { t, d: 0.05, peak: 0.4, bp: 2600, q: 1.1 })
              bell(o, { t: t + 0.015, f: 2350, ratio: 1.5, index: 0.5, d: 0.14, peak: 0.16, send: 0.15 })
            }
            break
          case 'multikill':
            ;[60, 63, 67].forEach((m, i) => mallet(o, { t: t + 0.1 + i * 0.06, f: mtof(m), peak: 0.2, send: 0.3 }))
            break
          case 'swing': {
            const { pan, near } = from(s, ev.at.x, ev.at.z)
            noise(o, { t, a: 0.05, d: 0.24, peak: 0.95 * near, bp: 700, bpTo: 1700, q: 1.5, pan })
            break
          }
          case 'hurt': {
            const pan = 0.7 * Math.sin(wrap(ev.from - s.player.yaw))
            tone(o, { t, f: 110, to: 46, d: 0.22, peak: 0.6, pan })
            noise(o, { t, d: 0.13, peak: 0.4, lp: 800, pan })
            if (ev.part === 'head') bell(o, { t, f: 3100, ratio: 1.01, index: 0.2, d: 0.7, peak: 0.05, pan })
            break
          }
          case 'spawn': {
            if (ev.kind !== 'brute') break
            tone(o, { t, f: 70, to: 44, hold: 0.4, a: 0.1, d: 0.9, peak: 0.4, type: 'sawtooth', lp: 360, vib: [6, 0.4], send: 0.4 })
            break
          }
          case 'death':
            tone(o, { t, f: 160, to: 38, d: 1, peak: 0.4, type: 'sawtooth', lp: 600 })
            break
          case 'respawn':
            noise(o, { t, d: 0.4, peak: 0.4, lp: 500, lpTo: 2600, a: 0.02 })
            tone(o, { t, f: 60, to: 180, glide: 0.25, d: 0.35, peak: 0.4 })
            break
          case 'pickup':
            noise(o, { t, d: 0.06, peak: 0.7, bp: 1500, q: 2 })
            noise(o, { t: t + 0.12, d: 0.06, peak: 0.8, bp: 1100, q: 2 })
            break
          case 'wave':
            // A low bell with a sour partial: the next lot are coming.
            bell(o, { t, f: mtof(38), ratio: 2.76, index: 1.6, d: 2.6, peak: 0.3, send: 0.6 })
            tone(o, { t, f: mtof(26), a: 0.4, d: 2.2, peak: 0.22, type: 'sawtooth', lp: 240 })
            break
          case 'cleared':
            ;[57, 60, 64].forEach((m) => mallet(o, { t, f: mtof(m), peak: 0.16, d: 1.4, send: 0.5 }))
            break
          case 'footstep':
            noise(o, { t, d: 0.05, peak: ev.running ? 0.3 : 0.18, lp: 700 })
            break
          default:
            break
        }
      }
    },
    dispose() {
      void own?.close().catch(() => {})
      own = null
      ownOut = null
    },
  }
}
