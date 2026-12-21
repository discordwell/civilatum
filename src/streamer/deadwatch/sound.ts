// Deadwatch's sounds, synthesized from the store-free primitives in src/ui/audio/synth.ts: a punchy six-shooter, brass
// tinks on a hit, a padlock springing open on a headshot, and the gang's rising lock-on beeps, panned to each one.
import { bell, mallet, mtof, noise, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { cameraOf, project } from './engine'
import type { DeadwatchEvent, DeadwatchState } from './engine'

export interface DeadwatchSound {
  /** Opens the audio; browsers allow it only from a click or a key press, so the view calls it from one. */
  unlock(): void
  play(events: DeadwatchEvent[], s: DeadwatchState): void
  /** The gang's lock-on beeps: level 1, 2, 3 as the shot comes closer; x in frame units, for the pan. */
  ticks(list: { level: number; x: number }[]): void
  /** The round's last seconds, 5 to 1: a beat each, the last one higher. */
  countdown(sec: number): void
  dispose(): void
}

const pan = (x: number) => Math.max(-0.8, Math.min(0.8, x / 900))

export function createSound(volume = 0.5): DeadwatchSound {
  let ctx: AudioContext | null = null
  let out: Out | null = null

  const now = () => ctx!.currentTime + 0.005

  const shot = (o: Out, t: number) => {
    noise(o, { t, d: 0.13, peak: 0.5, hp: 250, lp: 7000, lpTo: 700 })
    tone(o, { t, f: 150, to: 42, glide: 0.11, d: 0.16, a: 0.001, peak: 0.6 })
    tone(o, { t, f: 2600, to: 800, d: 0.03, a: 0.001, peak: 0.08, type: 'square' })
  }

  return {
    unlock() {
      if (!ctx) {
        ctx = new AudioContext()
        const master = ctx.createGain()
        master.gain.value = volume
        const comp = ctx.createDynamicsCompressor()
        comp.threshold.value = -14
        comp.ratio.value = 4
        master.connect(comp)
        comp.connect(ctx.destination)
        out = { ctx, dest: master }
      }
      // Closed while it wakes (the window went in the same press): nothing is left to wake.
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    },
    play(events, s) {
      if (!ctx || !out || ctx.state !== 'running') return
      const o = out
      const t = now()
      const cam = cameraOf(s)
      for (const ev of events) {
        switch (ev.type) {
          case 'shot':
            shot(o, t)
            if (ev.hit.kind === 'shield') {
              bell(o, { t: t + 0.02, f: 3100, ratio: 2, index: 0.8, d: 0.12, peak: 0.16, pan: pan(ev.aim.x) })
            } else if (ev.hit.kind === 'cover' || ev.hit.kind === 'floor' || ev.hit.kind === 'wall') {
              noise(o, { t: t + 0.03, d: 0.06, peak: 0.16, bp: 1800, q: 1.4, pan: pan(ev.aim.x) })
            }
            break
          case 'dry':
            noise(o, { t, d: 0.02, peak: 0.25, hp: 3000 })
            tone(o, { t, f: 1700, d: 0.02, peak: 0.06, type: 'square' })
            break
          case 'reload':
            noise(o, { t, d: 0.03, peak: 0.3, bp: 2600, q: 2 })
            noise(o, { t: t + 0.2, d: 0.45, peak: 0.12, bp: 900, bpTo: 3200, q: 3 })
            break
          case 'reloaded':
            noise(o, { t, d: 0.04, peak: 0.45, bp: 1900, q: 1.5 })
            tone(o, { t, f: 620, to: 400, d: 0.06, peak: 0.12, type: 'triangle' })
            break
          case 'hit':
            bell(o, { t, f: ev.part === 'head' ? 2200 : 1500, ratio: 3.1, index: 1.1, d: 0.14, peak: 0.2 })
            noise(o, { t, d: 0.04, peak: 0.25, lp: 1400 })
            break
          case 'kill':
            noise(o, { t, d: 0.24, peak: 0.42, bp: 1100, bpTo: 260, q: 1.2 })
            tone(o, { t, f: 330, to: 70, d: 0.26, peak: 0.3, type: 'sawtooth', lp: 1400 })
            if (ev.headshot) {
              // The padlock springs open: two bright notes going up.
              bell(o, { t: t + 0.02, f: mtof(88), ratio: 3.5, index: 1.2, d: 0.3, peak: 0.17, send: 0.2 })
              bell(o, { t: t + 0.09, f: mtof(93), ratio: 3.5, index: 1.2, d: 0.4, peak: 0.17, send: 0.2 })
            }
            break
          case 'multikill':
            ;[84, 88, 91, 96]
              .slice(0, Math.min(4, ev.count))
              .forEach((m, i) => mallet(o, { t: t + 0.12 + i * 0.07, f: mtof(m), peak: 0.22, send: 0.3 }))
            break
          case 'enemyFire': {
            const p = pan(project(cam, ev.from.x, ev.from.y, ev.from.z).x)
            tone(o, { t, f: 900, to: 170, glide: 0.13, d: 0.15, peak: 0.2, type: 'sawtooth', lp: 2600, pan: p })
            noise(o, { t, d: 0.08, peak: 0.2, bp: 1500, pan: p })
            if (ev.hurt) {
              tone(o, { t: t + 0.04, f: 95, to: 48, d: 0.28, peak: 0.6 })
              noise(o, { t: t + 0.04, d: 0.2, peak: 0.35, lp: 600 })
            } else if (s.player.cover >= 0.5) {
              // Spent on your wall: a ricochet.
              bell(o, { t: t + 0.05, f: 2700, ratio: 2.2, index: 0.9, d: 0.25, peak: 0.13, pan: p })
            }
            break
          }
          case 'death':
            tone(o, { t, f: 240, to: 60, d: 0.7, peak: 0.3, type: 'sawtooth', lp: 900 })
            break
          case 'respawn':
            mallet(o, { t, f: mtof(72), peak: 0.2 })
            mallet(o, { t: t + 0.1, f: mtof(79), peak: 0.2 })
            break
          case 'cover':
            noise(o, { t, d: 0.09, peak: 0.07, lp: 900 })
            break
          case 'spawn':
            if (ev.kind !== 'deadbolt') break
            tone(o, { t, f: 82, hold: 0.25, d: 0.45, peak: 0.25, type: 'sawtooth', lp: 520 })
            break
          case 'phase':
            if (ev.phase === 'play') {
              mallet(o, { t, f: mtof(79), peak: 0.22 })
              mallet(o, { t: t + 0.09, f: mtof(84), peak: 0.22 })
            } else if (ev.phase === 'over') {
              ;[72, 76, 79, 84].forEach((m, i) => mallet(o, { t: t + i * 0.1, f: mtof(m), peak: 0.22, send: 0.3 }))
            }
            break
          default:
            break
        }
      }
    },
    ticks(list) {
      if (!ctx || !out || ctx.state !== 'running') return
      const t = now()
      for (const k of list) {
        const f = [880, 1175, 1568][k.level - 1] ?? 1568
        const last = k.level === 3
        tone(out, { t, f, d: last ? 0.09 : 0.05, peak: last ? 0.1 : 0.06, type: 'square', lp: 4000, pan: pan(k.x) })
      }
    },
    countdown(sec) {
      if (!ctx || !out || ctx.state !== 'running') return
      mallet(out, { t: now(), f: mtof(sec === 1 ? 84 : 77), peak: 0.2 })
    },
    dispose() {
      void ctx?.close().catch(() => {})
      ctx = null
      out = null
    },
  }
}
