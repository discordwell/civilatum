import { clamp } from '../../deadwatch/ending/mesh'
import type { Floor } from '../types'
import { FLOORS, opened, PACE, stripOf } from './floors'
import type { Held, Mixer } from './mixer'

// A wheel on a floor, as long as it rolls: the floor's strip, as fast as he goes, through what floor and wheel ring at.

interface Bed {
  floor: Floor
  voice: Held
  open: BiquadFilterNode
  gain: number
  /** When it was last rolled on. */
  used: number
}

/** `soft`: a tyre takes off the edge, and no more than so many Hz come through. */
export function rolling(mx: Mixer, soft = 20000) {
  const beds: Bed[] = []
  const lay = (floor: Floor, t: number): Bed => {
    const f = FLOORS[floor]
    const { w, gain } = stripOf(floor)
    const { ctx } = mx
    const open = ctx.createBiquadFilter()
    const voice = mx.hold(w, t, 'ground', (src) => {
      const sum = ctx.createGain()
      const bare = ctx.createGain()
      bare.gain.value = f.bare
      src.connect(open).connect(bare).connect(sum)
      for (const [hz, q, g] of f.body) {
        const band = ctx.createBiquadFilter()
        band.type = 'bandpass'
        band.frequency.value = hz
        band.Q.value = q
        const k = ctx.createGain()
        k.gain.value = g * Math.min(1, soft / hz)
        src.connect(band).connect(k).connect(sum)
      }
      return sum
    })
    return { floor, voice, open, gain, used: t }
  }
  return {
    /** `v` m/s over the ground, `press` how hard: 0 in the air, 1 as he sits there, more when he leans on its edge. */
    on(floor: Floor, v: number, press: number, pan: number, t: number) {
      const speed = Math.abs(v)
      let bed = beds.find((b) => b.floor === floor)
      if (!bed && speed > 0.1 && press > 0) beds.push((bed = lay(floor, t)))
      for (const b of beds) {
        const here = b === bed
        if (here) b.used = t
        // Louder with the speed, and he is never loud when he creeps.
        const k = here ? press * clamp(speed / PACE, 0, 2.2) ** 0.8 * b.gain : 0
        b.voice.gain(k, t, press ? 0.035 : 0.012)
        if (speed > 0.05) b.voice.rate.setTargetAtTime(clamp(speed / PACE, 0.05, 5), t, 0.03)
        b.open.frequency.setTargetAtTime(Math.min(soft, opened(FLOORS[b.floor], speed)), t, 0.05)
        b.voice.pan(pan, t)
      }
      for (let i = beds.length - 1; i >= 0; i--) {
        if (t - beds[i].used < 0.4 && beds.length < 4) continue
        beds[i].voice.end(t)
        beds.splice(i, 1)
      }
      // Nobody rolls: nothing has to run.
      if (bed && (speed < 0.05 || !press) && bed.voice.level === 0) bed.used = Math.min(bed.used, t)
    },
    end(t: number) {
      for (const b of beds.splice(0)) b.voice.end(t)
    },
  }
}
