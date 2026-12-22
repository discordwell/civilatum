// Every sound in the game, synthesized. Two worlds here too: the work laptop speaks in drab 1990s system
// beeps (plain sines and squares, bone dry), the home laptop in glowing FM bells with a room around them, and
// the game layer (tiers, money, the day, getting fired) in brassy, arcade hype.
// Each `play` schedules its voices at time `t` into `o` and returns its length in seconds.
import { bell, mallet, mtof, noise, rng, tone } from './synth'
import type { Out } from './synth'

/** Where a sound comes from. Work is the left laptop, home the right, room and hallway are around you. */
export type Side = 'work' | 'home' | 'room' | 'hallway' | 'center'

/** v: a 0..1 amount (quality, urgency, size). n: an index (agent, tier, stage, keystroke). */
export interface SoundParams {
  v?: number
  n?: number
}

export interface SoundDef {
  /** What the bench calls it. */
  label: string
  /** What sets it off in the game. */
  when: string
  side: Side
  play: (o: Out, t: number, p: SoundParams) => number
  /** Fewest seconds between two of these; closer ones are dropped. Default 0.08. */
  gap?: number
  /** Music level while it plays, 0..1. Big stings push the music down. */
  duck?: number
  /** Higher survives when one moment raises too many sounds. Default 1. */
  prio?: number
  /** How many can play from one moment, queued a `gap` apart (chimes for different agents). Default 1. */
  stack?: number
}

const seq = (notes: number[], t: number, step: number, fn: (m: number, at: number, i: number) => void): void =>
  notes.forEach((m, i) => fn(m, t + i * step, i))

/** Two detuned saws through a filter that opens on the attack: synth brass. */
function brass(o: Out, t: number, f: number, hold: number, peak: number, pan = 0): number {
  const d = 0.35
  for (const det of [-7, 7]) tone(o, { t, f, type: 'sawtooth', detune: det, a: 0.03, hold, d, peak, lp: 3400, lpTo: 1100, pan, send: 0.18 })
  return t + 0.03 + hold + d
}

/** A cartoon "wah": a saw through a bandpass that opens and closes. Sad trombones, wrong answers. */
function wah(o: Out, t: number, f: number, len: number, peak: number, vib?: [number, number]): number {
  return tone(o, { t, f, type: 'sawtooth', a: 0.03, hold: len * 0.55, d: len * 0.45, peak, bp: 420, bpTo: 1300, q: 2.2, vib })
}

function knock(o: Out, t: number, peak: number): void {
  tone(o, { t, f: 175, to: 115, glide: 0.06, d: 0.08, a: 0.001, peak })
  noise(o, { t, d: 0.045, peak: peak * 0.55, bp: 950, q: 1.6 })
}

function timpani(o: Out, t: number, f: number, peak: number): void {
  tone(o, { t, f: f * 1.25, to: f, glide: 0.06, d: 0.5, a: 0.002, peak })
  noise(o, { t, d: 0.08, peak: peak * 0.3, lp: 600 })
}

function confetti(o: Out, t: number, count: number, span: number, seed: number, peak: number): void {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const f = 2400 + r() * 2400
    tone(o, { t: t + r() * span, f, to: f * 1.3, glide: 0.03, d: 0.05, a: 0.002, peak: peak * (0.6 + r() * 0.4), pan: r() * 1.2 - 0.6, send: 0.2 })
  }
}

/** The C-major-ish fanfare, transposed by `key`. Returns its end. */
function fanfare(o: Out, t: number, key: number, big: boolean): number {
  const R = 55 + key // G3 at tier 0
  seq([R + 7, R + 7, R + 7], t, 0.11, (m, at) => brass(o, at, mtof(m), 0.04, 0.05))
  const hit = t + 0.36
  timpani(o, t, mtof(R - 12), 0.14)
  timpani(o, hit, mtof(R - 12), 0.17)
  let end = brass(o, hit, mtof(R + 12), 0.75, 0.05)
  for (const m of [R, R + 4, R + 7]) brass(o, hit, mtof(m), 0.7, 0.03)
  noise(o, { t: hit, a: 0.06, d: 1.3, peak: 0.05, hp: 5200, send: 0.3 })
  seq([R + 24, R + 28, R + 31, R + 36], hit + 0.08, 0.05, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.5, peak: 0.04, ratio: 2, index: 1, send: 0.3 }))
  if (big) {
    // "ta-DAAA": two more hits a fourth up, then the tonic again, with confetti.
    const h2 = hit + 1.15
    for (const m of [R + 5, R + 9, R + 12]) brass(o, h2, mtof(m), 0.12, 0.04)
    timpani(o, h2, mtof(R - 7), 0.16)
    const h3 = h2 + 0.32
    timpani(o, h3, mtof(R - 12), 0.22)
    for (const m of [R, R + 4, R + 7, R + 12]) end = Math.max(end, brass(o, h3, mtof(m), 1.1, 0.035))
    brass(o, h3, mtof(R + 16), 1.1, 0.045)
    confetti(o, h2, 34, 2.0, 99, 0.04)
  }
  return end - t
}

const TABLE = {
  // ---------- UI: the player's own hands ----------
  key: {
    label: 'Key',
    when: 'Mashing a key (every keystroke)',
    side: 'center',
    gap: 0,
    play: (o, t, { n = 0 }) => {
      // A different key under each finger: body, click and an occasional spring, all a little random.
      const r = rng(n * 7919 + 13)
      const body = 150 + r() * 70 + (n % 4) * 22
      tone(o, { t, f: body * 1.7, to: body, glide: 0.022, d: 0.045, a: 0.0015, peak: 0.05 + r() * 0.02 })
      noise(o, { t, a: 0.001, d: 0.016 + r() * 0.012, peak: 0.042 + r() * 0.024, bp: 2400 + r() * 1700, q: 1.3, lp: 6000 })
      if (r() < 0.25) noise(o, { t: t + 0.014 + r() * 0.01, d: 0.012, peak: 0.02, bp: 4000, q: 2 })
      return 0.07
    },
  },
  send: {
    label: 'Send',
    when: 'Enter sends a prompt or a reply',
    side: 'center',
    play: (o, t) => {
      noise(o, { t, a: 0.03, d: 0.16, peak: 0.1, bp: 700, bpTo: 4200, q: 1.2 })
      tone(o, { t: t + 0.06, f: mtof(84), d: 0.1, peak: 0.08, type: 'triangle' })
      tone(o, { t: t + 0.11, f: mtof(91), d: 0.2, peak: 0.08, type: 'triangle' })
      return 0.34
    },
  },
  click: {
    label: 'Click',
    when: 'Any button',
    side: 'center',
    gap: 0.03,
    play: (o, t) => {
      tone(o, { t, f: 2100, to: 1400, d: 0.022, a: 0.001, peak: 0.07, type: 'triangle' })
      noise(o, { t, d: 0.008, peak: 0.035, hp: 3000 })
      return 0.04
    },
  },
  deny: {
    label: 'Deny',
    when: 'A refused action, or N on a permission prompt',
    side: 'center',
    play: (o, t) => {
      tone(o, { t, f: mtof(45), d: 0.07, hold: 0.04, peak: 0.08, type: 'square', lp: 900 })
      tone(o, { t: t + 0.15, f: mtof(41), d: 0.1, hold: 0.05, peak: 0.08, type: 'square', lp: 800 })
      return 0.33
    },
  },
  // (user, 2026-11-30) "type the words instead of keyboard mashing": a typo is small, one short low buzz, so a
  // slip in the middle of a word never sounds like the game refusing you.
  typo: {
    label: 'Typo',
    when: 'Type mode: a key that is not the next letter, or a key with nothing left to type',
    side: 'center',
    gap: 0.04,
    play: (o, t) => {
      tone(o, { t, f: mtof(47), d: 0.05, hold: 0.015, peak: 0.05, type: 'square', lp: 1000 })
      return 0.08
    },
  },
  step: {
    label: 'Footstep',
    when: 'Walking anywhere: one per foot (n alternates the feet), in step with the walk on screen',
    side: 'center',
    gap: 0.05,
    play: (o, t, { n = 0 }) => {
      // A socked heel on a wooden floor: a low thump and the board's short creak of air.
      const r = rng(n * 131 + 7)
      const body = (n % 2 ? 96 : 84) + r() * 10
      tone(o, { t, f: body * 1.5, to: body, glide: 0.03, a: 0.002, d: 0.09, peak: 0.16 + r() * 0.03 })
      noise(o, { t, a: 0.002, d: 0.05 + r() * 0.02, peak: 0.07, lp: 900 + r() * 300 })
      return 0.14
    },
  },
  door: {
    label: 'Door',
    when: 'Going through a door of the building: yours, the front door, the street door',
    side: 'center',
    play: (o, t) => {
      // The latch, the old hinge, and the door falling to behind you.
      noise(o, { t, a: 0.001, d: 0.03, peak: 0.08, bp: 2600, q: 3 })
      tone(o, { t: t + 0.03, f: 2400, to: 1800, d: 0.02, peak: 0.03, type: 'triangle' })
      noise(o, { t: t + 0.06, a: 0.08, d: 0.22, peak: 0.035, bp: 900, bpTo: 600, q: 6 })
      tone(o, { t: t + 0.42, f: 120, to: 70, glide: 0.06, a: 0.003, d: 0.16, peak: 0.16 })
      noise(o, { t: t + 0.42, a: 0.002, d: 0.08, peak: 0.07, lp: 700 })
      return 0.62
    },
  },
  stairs: {
    label: 'Stairs',
    when: 'One flight of the stairwell, up or down: four quick steps on wooden treads',
    side: 'center',
    gap: 0.3,
    play: (o, t) => {
      for (let i = 0; i < 4; i++) {
        const at = t + i * 0.27
        const r = rng(i * 53 + 11)
        tone(o, { t: at, f: 150 + r() * 20, to: 95, glide: 0.03, a: 0.002, d: 0.08, peak: 0.13 })
        noise(o, { t: at, a: 0.002, d: 0.05, peak: 0.06, bp: 500 + i * 60, q: 2, lp: 1600 })
      }
      return 1.15
    },
  },
  open: {
    label: 'Open',
    when: 'A panel, tab or popup opens',
    side: 'center',
    play: (o, t) => tone(o, { t, f: 520, to: 880, d: 0.07, peak: 0.08 }) - t,
  },
  close: {
    label: 'Close',
    when: 'A panel or popup closes',
    side: 'center',
    play: (o, t) => tone(o, { t, f: 880, to: 520, d: 0.07, peak: 0.07 }) - t,
  },

  // ---------- work laptop: the government's own system sounds ----------
  mail: {
    label: 'New mail',
    when: 'emailArrived (n = urgency 1..3)',
    side: 'work',
    gap: 0.25,
    play: (o, t, { n = 1 }) => {
      const notes = n >= 3 ? [76, 76, 81] : n === 2 ? [79, 74] : [76, 72]
      const step = n >= 3 ? 0.09 : 0.13
      seq(notes, t, step, (m, at, i) => tone(o, { t: at, f: mtof(m), d: i === notes.length - 1 ? 0.2 : 0.08, hold: 0.04, peak: n >= 3 ? 0.085 : 0.065, type: 'square', lp: 2200 }))
      return step * notes.length + 0.25
    },
  },
  // (user, 2026-11-30) "Office messages should be more noticeable": Slacker's own sound, unlike any other on the
  // work laptop. A knock on wood, twice, with a brush after it: you hear it from either app.
  ping: {
    label: 'Slacker message',
    when: 'pingArrived: a message in Slacker',
    side: 'work',
    gap: 0.2,
    play: (o, t) => {
      for (const [at, hi] of [[0, 84], [0.1, 88]] as const) {
        tone(o, { t: t + at, f: mtof(hi), to: mtof(hi - 9), glide: 0.05, d: 0.07, peak: 0.16, type: 'sine' })
        noise(o, { t: t + at, d: 0.025, peak: 0.05, bp: 1800 })
      }
      tone(o, { t: t + 0.21, f: mtof(91), d: 0.22, peak: 0.06, type: 'triangle' })
      noise(o, { t: t + 0.2, d: 0.16, peak: 0.025, bp: 5200 })
      return 0.45
    },
  },
  ring: {
    label: 'Meeting ring',
    when: 'Loops while a meeting rings, until you join or it is skipped (v = how late)',
    side: 'work',
    gap: 0.5,
    prio: 3,
    play: (o, t, { v = 0 }) => {
      // Conferral's ringtone: chirpy, corporate, a whole step higher when you are about to miss it.
      const up = v > 0.66 ? 2 : 0
      seq([76, 79, 84, 79, 76, 84], t, 0.12, (m, at, i) => mallet(o, { t: at, f: mtof(m + up), peak: i === 5 ? 0.13 : 0.1, d: i === 5 ? 0.5 : 0.22 }))
      if (v > 0.66) seq([76, 84], t + 0.6, 0.12, (m, at) => tone(o, { t: at, f: mtof(m + up), d: 0.08, peak: 0.04, type: 'square', lp: 2500 }))
      return 1.15
    },
  },
  meetingJoin: {
    label: 'Joined call',
    when: 'meetingJoined',
    side: 'work',
    play: (o, t) => {
      tone(o, { t, f: mtof(72), to: mtof(74), glide: 0.05, d: 0.1, peak: 0.1 })
      tone(o, { t: t + 0.11, f: mtof(79), to: mtof(81), glide: 0.05, d: 0.18, peak: 0.1 })
      return 0.32
    },
  },
  meetingSkip: {
    label: 'Missed call',
    when: 'meetingSkipped',
    side: 'work',
    play: (o, t) => {
      tone(o, { t, f: mtof(79), d: 0.1, peak: 0.1 })
      tone(o, { t: t + 0.12, f: mtof(72), to: mtof(70), d: 0.28, peak: 0.1, lp: 1400 })
      return 0.44
    },
  },
  calledOn: {
    label: 'Called on!',
    when: 'calledOn: your name in the meeting',
    side: 'work',
    duck: 0.4,
    prio: 4,
    play: (o, t) => {
      seq([72, 76, 79, 84], t, 0.04, (m, at) => tone(o, { t: at, f: mtof(m), d: 0.05, peak: 0.07, type: 'square', lp: 3000 }))
      for (const m of [84, 88]) tone(o, { t: t + 0.17, f: mtof(m), a: 0.01, hold: 0.22, d: 0.25, peak: 0.09, type: 'triangle', vib: [7, 25] })
      noise(o, { t: t + 0.17, a: 0.02, d: 0.35, peak: 0.03, hp: 6000 })
      return 0.68
    },
  },
  tick: {
    label: 'Callout tick',
    when: 'Ticks while the callout clock runs (n alternates tick and tock)',
    side: 'work',
    gap: 0.1,
    play: (o, t, { n = 0 }) => {
      tone(o, { t, f: n % 2 ? 1250 : 1550, d: 0.035, a: 0.001, peak: 0.07 })
      noise(o, { t, d: 0.012, peak: 0.03, bp: 2400, q: 2 })
      return 0.05
    },
  },
  right: {
    label: 'Accepted',
    when: 'An email, ping or callout handled right (v < 1 softer)',
    side: 'work',
    play: (o, t, { v = 1 }) => {
      tone(o, { t, f: mtof(79), d: 0.08, peak: 0.08 * v })
      tone(o, { t: t + 0.07, f: mtof(84), d: 0.16, peak: 0.08 * v })
      return 0.26
    },
  },
  wrong: {
    label: 'Error',
    when: 'An email or ping answered wrong',
    side: 'work',
    play: (o, t) => {
      tone(o, { t, f: mtof(57), d: 0.06, hold: 0.04, peak: 0.1, type: 'square', lp: 1500 })
      tone(o, { t: t + 0.11, f: mtof(50), d: 0.12, hold: 0.05, peak: 0.1, type: 'square', lp: 1300 })
      return 0.32
    },
  },
  miss: {
    label: 'Missed',
    when: 'An email, ping or callout timed out',
    side: 'work',
    gap: 0.2,
    play: (o, t) => {
      tone(o, { t, f: 320, to: 110, d: 0.34, a: 0.01, peak: 0.11, type: 'sawtooth', lp: 1300, lpTo: 400 })
      tone(o, { t, f: 160, to: 70, d: 0.34, a: 0.01, peak: 0.09 })
      return 0.38
    },
  },
  phish: {
    label: 'Uh-oh (phish)',
    when: 'phishClicked',
    side: 'work',
    prio: 2,
    play: (o, t) => {
      tone(o, { t, f: mtof(67), d: 0.1, hold: 0.04, peak: 0.22, type: 'sawtooth', bp: 900, q: 3 })
      tone(o, { t: t + 0.2, f: mtof(62), to: mtof(59), d: 0.22, hold: 0.06, peak: 0.22, type: 'sawtooth', bp: 750, q: 3 })
      return 0.52
    },
  },
  unlock: {
    label: 'Unlocked',
    when: "signIn 'in': the last digit of the code, and the desktop is back",
    side: 'work',
    play: (o, t) => {
      tone(o, { t, f: mtof(72), d: 0.07, peak: 0.06, type: 'triangle' })
      tone(o, { t: t + 0.08, f: mtof(79), d: 0.14, peak: 0.06, type: 'triangle' })
      return 0.26
    },
  },
  away: {
    label: 'Status: Away',
    when: 'presence goes away',
    side: 'work',
    gap: 1,
    play: (o, t) => {
      tone(o, { t, f: mtof(76), d: 0.09, peak: 0.06, type: 'triangle' })
      tone(o, { t: t + 0.11, f: mtof(71), d: 0.16, peak: 0.06, type: 'triangle' })
      return 0.3
    },
  },
  probe: {
    label: 'System probed',
    when: 'nodeProbed: sonar on the SOC console',
    side: 'work',
    gap: 0.3,
    play: (o, t) => {
      tone(o, { t, f: 900, to: 1320, glide: 0.03, d: 0.05, peak: 0.05 })
      for (const [dt, peak] of [[0, 0.11], [0.17, 0.045], [0.34, 0.02]] as const) tone(o, { t: t + 0.04 + dt, f: 1320, a: 0.002, d: 0.45 - dt * 0.6, peak })
      return 0.9
    },
  },
  compromise: {
    label: 'System compromised',
    when: 'nodeCompromised: a glitchy bzzrt',
    side: 'work',
    gap: 0.3,
    prio: 2,
    play: (o, t) => {
      const { ctx } = o
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.value = 98
      const gate = ctx.createGain()
      gate.gain.value = 0.5
      const lfo = ctx.createOscillator()
      lfo.type = 'square'
      lfo.frequency.value = 26
      const lfoAmt = ctx.createGain()
      lfoAmt.gain.value = 0.5
      lfo.connect(lfoAmt).connect(gate.gain)
      const lp = ctx.createBiquadFilter()
      lp.frequency.value = 1800
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.11, t + 0.01)
      g.gain.setValueAtTime(0.11, t + 0.26)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
      osc.connect(gate).connect(lp).connect(g).connect(o.dest)
      for (const x of [osc, lfo]) {
        x.start(t)
        x.stop(t + 0.36)
      }
      for (const dt of [0.03, 0.12, 0.2]) noise(o, { t: t + dt, d: 0.02, peak: 0.05, hp: 2500 })
      tone(o, { t: t + 0.38, f: mtof(70), d: 0.08, peak: 0.08, type: 'triangle' })
      tone(o, { t: t + 0.48, f: mtof(63), d: 0.18, peak: 0.08, type: 'triangle' })
      return 0.7
    },
  },
  contain: {
    label: 'System contained',
    when: 'nodeContained: clamp and a ding',
    side: 'work',
    play: (o, t) => {
      tone(o, { t, f: 140, to: 60, d: 0.14, a: 0.001, peak: 0.18 })
      noise(o, { t, d: 0.06, peak: 0.09, lp: 1500 })
      tone(o, { t: t + 0.05, f: mtof(72), to: mtof(84), glide: 0.1, d: 0.12, peak: 0.07 })
      tone(o, { t: t + 0.17, f: mtof(88), d: 0.3, peak: 0.08, type: 'triangle' })
      return 0.5
    },
  },
  incidentStart: {
    label: 'Breach begins',
    when: 'incidentStarted',
    side: 'work',
    duck: 0.5,
    prio: 3,
    play: (o, t) => {
      tone(o, { t, f: 300, to: 560, glide: 0.3, d: 0.12, hold: 0.22, a: 0.02, peak: 0.12, type: 'sawtooth', bp: 1100, q: 3 })
      for (const [dt, peak] of [[0.45, 0.09], [0.62, 0.04]] as const) tone(o, { t: t + dt, f: 1320, a: 0.002, d: 0.4, peak })
      return 1.0
    },
  },
  breachStage: {
    label: 'Breach stage up',
    when: 'breachStage rises: woop woop, dun-dun (n = stage)',
    side: 'work',
    duck: 0.35,
    prio: 5,
    play: (o, t, { n = 1 }) => {
      const woops = n >= 3 ? 3 : 2
      const up = Math.min(4, n) - 1
      for (let i = 0; i < woops; i++) {
        const at = t + i * 0.36
        tone(o, { t: at, f: 330 * 2 ** (up / 12), to: 660 * 2 ** (up / 12), glide: 0.26, a: 0.02, hold: 0.2, d: 0.1, peak: 0.13, type: 'sawtooth', bp: 1150, q: 3 })
        tone(o, { t: at, f: 165 * 2 ** (up / 12), to: 330 * 2 ** (up / 12), glide: 0.26, a: 0.02, hold: 0.2, d: 0.1, peak: 0.05, type: 'square', lp: 900 })
      }
      const dun = t + woops * 0.36 + 0.08
      tone(o, { t: dun, f: mtof(45), d: 0.1, hold: 0.04, peak: 0.13, type: 'square', lp: 700 })
      tone(o, { t: dun + 0.16, f: mtof(45), d: 0.28, hold: 0.06, peak: 0.15, type: 'square', lp: 700 })
      timpani(o, dun + 0.16, 70, 0.16)
      return dun + 0.6 - t
    },
  },
  breachPublic: {
    label: 'Breaking news',
    when: 'breachPublic: the press has the story',
    side: 'center',
    duck: 0.4,
    prio: 4,
    play: (o, t) => {
      for (let i = 0; i < 6; i++) timpani(o, t + i * 0.055, 92, 0.05 + i * 0.018)
      const hit = t + 0.4
      for (const m of [57, 60, 64]) tone(o, { t: hit, f: mtof(m), type: 'sawtooth', a: 0.01, hold: 0.12, d: 0.5, peak: 0.05, lp: 2600, lpTo: 700 })
      timpani(o, hit, 73, 0.18)
      seq([81, 81, 88], hit + 0.38, 0.1, (m, at, i) => tone(o, { t: at, f: mtof(m), d: i === 2 ? 0.4 : 0.06, peak: 0.07, type: 'square', lp: 3000 }))
      return 1.35
    },
  },
  workEnd: {
    label: 'Clock out',
    when: 'workHoursEnd: 5:00 PM',
    side: 'work',
    play: (o, t) => {
      seq([84, 79, 76, 72], t, 0.13, (m, at, i) => mallet(o, { t: at, f: mtof(m), peak: 0.1, d: i === 3 ? 0.7 : 0.3 }))
      return 1.15
    },
  },

  // ---------- home laptop: the agents, in glass and light ----------
  promptSpin: {
    label: 'Agent spins up',
    when: 'promptSent (v = prompt quality)',
    side: 'home',
    play: (o, t, { v = 0.7 }) => {
      const notes = v > 0.8 ? [84, 88, 91, 96] : [84, 88, 91]
      seq(notes, t + 0.05, 0.035, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.35, peak: 0.045 * (0.6 + v), ratio: 2, index: 1.2, send: 0.35 }))
      noise(o, { t, a: 0.08, d: 0.1, peak: 0.025, bp: 2000, bpTo: 6000 })
      return 0.6
    },
  },
  agentStop: {
    label: 'Agent stopped',
    when: 'An agent stops (status line upgrade: agentVisibility 2+). n = which agent: each has its note',
    side: 'home',
    gap: 0.11,
    stack: 4,
    play: (o, t, { n = 0 }) => {
      const m = [79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103, 105][n % 12]!
      bell(o, { t, f: mtof(m), d: 1.0, peak: 0.12, ratio: 3.5, index: 1.1, send: 0.35 })
      bell(o, { t: t + 0.24, f: mtof(m), d: 0.7, peak: 0.04, ratio: 3.5, index: 0.8, send: 0.4 })
      return 1.1
    },
  },
  agentDecide: {
    label: 'Agent needs a decision',
    when: 'An agent raises a decision card (agentVisibility 2+). n = which agent',
    side: 'home',
    gap: 0.11,
    stack: 4,
    play: (o, t, { n = 0 }) => {
      const m = [79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103, 105][n % 12]!
      bell(o, { t, f: mtof(m), d: 0.6, peak: 0.1, ratio: 3.5, index: 1.1, send: 0.35 })
      bell(o, { t: t + 0.14, f: mtof(m + 5), d: 0.9, peak: 0.11, ratio: 3.5, index: 1.1, send: 0.4 })
      return 1.1
    },
  },
  permission: {
    label: 'Permission prompt',
    when: 'An agent asks to run a command (status blocked)',
    side: 'home',
    gap: 0.2,
    prio: 2,
    play: (o, t) => {
      noise(o, { t, d: 0.02, peak: 0.04, bp: 1800, q: 2 })
      bell(o, { t: t + 0.03, f: mtof(81), d: 0.3, peak: 0.1, ratio: 2, index: 1.5, send: 0.3 })
      bell(o, { t: t + 0.16, f: mtof(86), d: 0.55, peak: 0.12, ratio: 2, index: 1.5, send: 0.3 })
      return 0.8
    },
  },
  drift: {
    label: 'Drifting',
    when: 'An autonomous agent goes past its run, or a working one takes a wrong turn (agentVisibility 2+)',
    side: 'home',
    gap: 0.4,
    play: (o, t) => {
      for (const det of [0, 22]) tone(o, { t, f: mtof(62), to: mtof(58), detune: det, a: 0.05, hold: 0.2, d: 0.45, peak: 0.055, type: 'sawtooth', lp: 1500, lpTo: 500, vib: [5.5, 45], send: 0.3 })
      return 0.75
    },
  },
  offRails: {
    label: 'Off the rails',
    when: 'agentOffRails (n = severity 1..3)',
    side: 'home',
    duck: 0.5,
    prio: 4,
    play: (o, t, { n = 1 }) => {
      const sev = Math.max(1, Math.min(3, n))
      tone(o, { t, f: 180, to: 540, glide: 0.25, d: 0.32, a: 0.005, peak: 0.12, vib: [17, 280] })
      noise(o, { t: t + 0.22, d: 0.35 + sev * 0.15, peak: 0.05 + sev * 0.02, hp: 1800, send: 0.3 })
      tone(o, { t: t + 0.3, f: 1800, to: 330, glide: 0.5, d: 0.55, a: 0.02, peak: 0.07, vib: [6, 30], send: 0.25 })
      if (sev >= 2) tone(o, { t: t + 0.85, f: mtof(40), d: 0.3, hold: 0.06, peak: 0.12, type: 'square', lp: 600 })
      if (sev >= 3) timpani(o, t + 0.85, 62, 0.16)
      return sev >= 2 ? 1.25 : 0.9
    },
  },
  decisionRight: {
    label: 'Right call',
    when: 'decisionMade correct (v < 1: you punted and got lucky)',
    side: 'home',
    prio: 2,
    play: (o, t, { v = 1 }) => {
      seq([84, 88, 91, 96], t, 0.06, (m, at, i) => bell(o, { t: at, f: mtof(m), d: i === 3 ? 0.8 : 0.4, peak: 0.1 * v, ratio: 2, index: 1.3, send: 0.35 }))
      noise(o, { t: t + 0.18, a: 0.05, d: 0.45, peak: 0.02 * v, hp: 6500, send: 0.4 })
      return 1.05
    },
  },
  decisionWrong: {
    label: 'Wrong call',
    when: 'decisionMade wrong: wah-wah (v < 1: punted)',
    side: 'home',
    prio: 2,
    play: (o, t, { v = 1 }) => {
      wah(o, t, mtof(58), 0.26, 0.2 * v)
      wah(o, t + 0.3, mtof(57), 0.26, 0.2 * v)
      wah(o, t + 0.6, mtof(56), 0.55, 0.2 * v, [6, 30])
      return 1.25
    },
  },
  usageLimit: {
    label: 'Usage limit',
    when: 'usageLimit: an account is spent',
    side: 'home',
    prio: 3,
    play: (o, t) => {
      tone(o, { t, f: 520, to: 50, glide: 0.7, d: 0.72, a: 0.01, peak: 0.1, type: 'sawtooth', lp: 2400, lpTo: 200 })
      tone(o, { t, f: 260, to: 30, glide: 0.7, d: 0.72, a: 0.01, peak: 0.09 })
      noise(o, { t: t + 0.74, d: 0.012, peak: 0.08, bp: 1500 })
      return 0.85
    },
  },
  upgradeDone: {
    label: 'Research done',
    when: 'upgradeDone',
    side: 'home',
    duck: 0.6,
    prio: 3,
    play: (o, t) => {
      seq([79, 81, 84, 88, 91], t, 0.05, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.4, peak: 0.08, ratio: 2, index: 1.2, send: 0.35 }))
      for (const m of [72, 76, 79, 84]) tone(o, { t: t + 0.25, f: mtof(m), type: 'sawtooth', detune: (m % 3) * 5 - 5, a: 0.08, hold: 0.25, d: 0.8, peak: 0.028, lp: 1600, send: 0.45 })
      return 1.4
    },
  },
  screenshot: {
    label: 'Screenshot posted',
    when: 'screenshotPosted',
    side: 'home',
    play: (o, t) => {
      noise(o, { t, d: 0.02, peak: 0.2, bp: 3200, q: 1.4 })
      noise(o, { t: t + 0.02, a: 0.01, d: 0.06, peak: 0.05, lp: 900 })
      noise(o, { t: t + 0.07, d: 0.025, peak: 0.17, bp: 2600, q: 1.4 })
      bell(o, { t: t + 0.14, f: mtof(96), d: 0.4, peak: 0.05, ratio: 2, index: 1, send: 0.3 })
      return 0.6
    },
  },
  issue: {
    label: 'Issue opened',
    when: 'issueOpened: a GitHub issue plops in',
    side: 'home',
    gap: 0.3,
    play: (o, t) => {
      tone(o, { t, f: 520, to: 180, glide: 0.07, d: 0.1, a: 0.002, peak: 0.12 })
      tone(o, { t: t + 0.06, f: 900, to: 1400, glide: 0.04, d: 0.05, peak: 0.04 })
      return 0.2
    },
  },
  issueCoc: {
    label: 'Closed per CoC',
    when: 'issueClosed by citing the Code of Conduct: a rubber stamp',
    side: 'home',
    play: (o, t) => {
      tone(o, { t, f: 110, to: 50, d: 0.15, a: 0.001, peak: 0.2 })
      noise(o, { t, d: 0.07, peak: 0.11, lp: 1200 })
      noise(o, { t: t + 0.004, d: 0.03, peak: 0.04, hp: 2500 })
      return 0.22
    },
  },
  issueFixed: {
    label: 'Issue fixed',
    when: 'issueClosed as fixed',
    side: 'home',
    play: (o, t) => {
      seq([84, 91], t, 0.08, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.45, peak: 0.09, ratio: 2, index: 1.2, send: 0.3 }))
      return 0.6
    },
  },
  accountAdded: {
    label: 'Account added',
    when: 'accountAdded: a card swipe and a ding',
    side: 'home',
    play: (o, t) => {
      noise(o, { t, a: 0.02, d: 0.1, peak: 0.06, bp: 1500, bpTo: 3500 })
      seq([84, 91], t + 0.13, 0.1, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.45, peak: 0.09, ratio: 2, index: 1.2, send: 0.3 }))
      return 0.75
    },
  },
  accountLost: {
    label: 'Account lost',
    when: 'accountLost: a neighbour pulled theirs',
    side: 'home',
    prio: 2,
    play: (o, t) => {
      seq([79, 72], t, 0.14, (m, at) => bell(o, { t: at, f: mtof(m), d: 0.4, peak: 0.09, ratio: 2, index: 1.2, send: 0.3 }))
      tone(o, { t: t + 0.32, f: 90, to: 50, d: 0.2, a: 0.002, peak: 0.14 })
      return 0.6
    },
  },
  heatStage: {
    label: 'Dogpile',
    when: 'heatStage rises: the timeline piles on (n = stage)',
    side: 'home',
    duck: 0.6,
    prio: 3,
    play: (o, t, { n = 1 }) => {
      confetti(o, t, 5 + 4 * n, 0.9, 40 + n, 0.045)
      if (n >= 3) {
        tone(o, { t: t + 0.95, f: mtof(43), d: 0.1, hold: 0.04, peak: 0.1, type: 'square', lp: 600 })
        tone(o, { t: t + 1.1, f: mtof(42), d: 0.25, hold: 0.05, peak: 0.11, type: 'square', lp: 600 })
      }
      return n >= 3 ? 1.45 : 1.0
    },
  },
  radar: {
    label: 'Feed radar',
    when: 'postAdded, radar: the feed leaks trouble before it lands',
    side: 'home',
    gap: 0.4,
    play: (o, t) => {
      tone(o, { t, f: 1200, to: 2400, glide: 0.06, d: 0.07, peak: 0.09 })
      bell(o, { t: t + 0.07, f: mtof(98), d: 0.5, peak: 0.1, ratio: 1.5, index: 0.6, send: 0.35 })
      bell(o, { t: t + 0.27, f: mtof(98), d: 0.4, peak: 0.035, ratio: 1.5, index: 0.6, send: 0.4 })
      return 0.75
    },
  },
  post: {
    label: 'Feed post',
    when: 'postAdded, any other post: a faint chirp',
    side: 'home',
    gap: 0.5,
    prio: 0,
    play: (o, t) => tone(o, { t, f: 3000, to: 3600, glide: 0.03, d: 0.04, peak: 0.045 }) - t,
  },

  // ---------- the game layer: tiers, money, the day ----------
  tierUp: {
    label: 'Tier up fanfare',
    when: 'tierUp (n = tier: each one is a step higher)',
    side: 'center',
    duck: 0.2,
    prio: 6,
    play: (o, t, { n = 1 }) => fanfare(o, t, (n * 2) % 12, false) + 0.1,
  },
  moneyIn: {
    label: 'Money in',
    when: 'money, delta > 0 (v = how much, 0..1)',
    side: 'center',
    gap: 0.4,
    play: (o, t, { v = 0.2 }) => {
      const coin = (at: number, k: number) => {
        tone(o, { t: at, f: mtof(83 + k), d: 0.05, a: 0.001, peak: 0.085, type: 'square', lp: 5000 })
        tone(o, { t: at + 0.055, f: mtof(88 + k), d: 0.28, hold: 0.03, peak: 0.085, type: 'square', lp: 5000 })
      }
      coin(t, 0)
      if (v > 0.5) {
        noise(o, { t: t + 0.12, d: 0.12, peak: 0.06, bp: 4500, q: 1.5 })
        coin(t + 0.14, 5)
      }
      return v > 0.5 ? 0.6 : 0.42
    },
  },
  moneyOut: {
    label: 'Money out',
    when: 'money, delta < 0 (at most once a second: overage bills tick constantly)',
    side: 'center',
    gap: 1,
    play: (o, t) => {
      noise(o, { t, d: 0.05, peak: 0.04, bp: 2000, q: 1.5 })
      tone(o, { t: t + 0.02, f: mtof(88), d: 0.05, peak: 0.055, type: 'triangle' })
      tone(o, { t: t + 0.09, f: mtof(79), d: 0.14, peak: 0.055, type: 'triangle' })
      return 0.28
    },
  },
  dayStart: {
    label: 'Day starts',
    when: 'dayStart: coffee, laptops open',
    side: 'center',
    duck: 0.4,
    prio: 3,
    play: (o, t) => {
      seq([72, 76, 79, 83, 86], t, 0.09, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.09, d: 0.5, send: 0.2 }))
      for (const m of [60, 64, 67, 71]) tone(o, { t, f: mtof(m), type: 'triangle', a: 0.3, hold: 0.4, d: 0.9, peak: 0.03, lp: 1800, send: 0.3 })
      return 1.7
    },
  },
  dayEnd: {
    label: 'Day ends',
    when: 'dayEnd: bedtime, laptops shut',
    side: 'center',
    duck: 0.3,
    prio: 3,
    play: (o, t) => {
      seq([86, 83, 79, 76, 72], t, 0.1, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.09, d: 0.55, send: 0.25 }))
      for (const m of [57, 60, 64, 67]) tone(o, { t: t + 0.2, f: mtof(m), type: 'triangle', a: 0.3, hold: 0.5, d: 1.0, peak: 0.03, lp: 1500, send: 0.3 })
      return 2.05
    },
  },
  fired: {
    label: 'Sad trombone',
    when: 'ended: fired, breach or broke',
    side: 'center',
    duck: 0,
    prio: 7,
    play: (o, t) => {
      seq([58, 57, 56], t, 0.34, (m, at) => wah(o, at, mtof(m), 0.3, 0.26))
      wah(o, t + 1.02, mtof(55), 1.15, 0.26, [5, 35])
      return 2.25
    },
  },
  won: {
    label: 'Shipped!',
    when: 'ended: won. Civilatum 1.0',
    side: 'center',
    duck: 0,
    prio: 8,
    play: (o, t) => fanfare(o, t, 5, true) + 0.2,
  },
  hungry: {
    label: 'Stomach growl',
    when: 'hungry',
    side: 'room',
    gap: 2,
    play: (o, t) => {
      noise(o, { t, a: 0.25, hold: 0.25, d: 0.6, peak: 0.16, lp: 180, lpTo: 420, q: 6 })
      tone(o, { t: t + 0.1, f: 68, to: 58, a: 0.15, hold: 0.3, d: 0.5, peak: 0.1, type: 'sawtooth', lp: 280, vib: [7, 90] })
      return 1.15
    },
  },
  ate: {
    label: 'Munch',
    when: 'ate',
    side: 'room',
    play: (o, t) => {
      for (const dt of [0, 0.14, 0.3, 0.44]) noise(o, { t: t + dt, a: 0.005, d: 0.06, peak: 0.17, bp: 1400, q: 0.8 })
      tone(o, { t: t + 0.58, f: 220, to: 262, glide: 0.2, a: 0.04, d: 0.24, peak: 0.06, type: 'triangle' })
      return 0.9
    },
  },
  phone: {
    label: 'Phone buzz',
    when: "signIn 'code': the unlock code reaches your phone (heard through the lock)",
    side: 'center',
    gap: 0.3,
    prio: 3,
    play: (o, t) => {
      // Two short buzzes of a phone on a desk.
      for (const dt of [0, 0.2]) {
        tone(o, { t: t + dt, f: 150, type: 'sawtooth', a: 0.005, hold: 0.11, d: 0.03, peak: 0.07, lp: 420, vib: [38, 30] })
        noise(o, { t: t + dt, a: 0.005, hold: 0.1, d: 0.03, peak: 0.025, bp: 260, q: 3 })
      }
      return 0.38
    },
  },
  // (user, 2026-11-29) "They get a text message from their boss at every threshold". Your phone on vibrate in your
  // pocket, wherever you are: muffled, lower and longer than the code's buzz on the desk.
  bossText: {
    label: 'Text from your boss',
    when: 'bossText: a text from your boss or HR reaches your phone, or your boss rings it (heard from every view)',
    side: 'center',
    gap: 0.5,
    prio: 3,
    play: (o, t) => {
      for (const dt of [0, 0.34]) {
        tone(o, { t: t + dt, f: 118, type: 'sawtooth', a: 0.01, hold: 0.2, d: 0.05, peak: 0.075, lp: 260, vib: [31, 24] })
        noise(o, { t: t + dt, a: 0.01, hold: 0.19, d: 0.05, peak: 0.03, bp: 190, q: 2.5 })
      }
      return 0.62
    },
  },
  doorbell: {
    label: 'Doorbell',
    when: 'deliveryArrived: ding-dong',
    side: 'room',
    prio: 3,
    play: (o, t) => {
      bell(o, { t, f: mtof(76), d: 1.1, peak: 0.14, ratio: 2, index: 0.7, send: 0.25 })
      bell(o, { t: t + 0.42, f: mtof(72), d: 1.3, peak: 0.14, ratio: 2, index: 0.7, send: 0.25 })
      return 1.8
    },
  },
  knock: {
    label: 'Knock knock',
    when: 'neighborKnock: someone at your door (heard from every view)',
    side: 'center',
    prio: 4,
    play: (o, t) => {
      for (const [dt, pk] of [[0, 0.2], [0.2, 0.14], [0.3, 0.14], [0.4, 0.18], [0.6, 0.22]] as const) knock(o, t + dt, pk)
      return 0.75
    },
  },
  recruited: {
    label: 'Neighbour: yes',
    when: 'neighborRecruited',
    side: 'hallway',
    duck: 0.5,
    prio: 3,
    play: (o, t) => {
      seq([79, 84, 88], t, 0.09, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.1, d: 0.4, send: 0.2 }))
      bell(o, { t: t + 0.27, f: mtof(91), d: 0.7, peak: 0.09, ratio: 2, index: 1.2, send: 0.3 })
      return 1.0
    },
  },
  refused: {
    label: 'Door slam',
    when: 'neighborRefused',
    side: 'hallway',
    prio: 3,
    play: (o, t) => {
      noise(o, { t, a: 0.003, d: 0.25, peak: 0.2, lp: 400 })
      tone(o, { t, f: 70, to: 45, d: 0.3, a: 0.002, peak: 0.2 })
      noise(o, { t: t + 0.06, d: 0.1, peak: 0.04, bp: 2500, q: 2 })
      return 0.4
    },
  },
} satisfies Record<string, SoundDef>

export type SoundId = keyof typeof TABLE

/** Every sound by id. */
export const SOUNDS: Record<SoundId, SoundDef> = TABLE

export const SOUND_IDS = Object.keys(SOUNDS) as SoundId[]
