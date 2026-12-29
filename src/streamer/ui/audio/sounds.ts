// Streamer Mode's cues, synthesized on the store-free synth. The desk speaks softly and dry, like good gear: a tock
// when a window lands, a shutter when the stream cuts. The broadcast's
// alerts (a donation, a sub, a raid, a guest joining) are brighter and wider, as a streamer's alerts are. Each `play`
// schedules its voices at time `t` into `o` and returns its length in seconds.
import { bell, mallet, mtof, noise, rng, tone } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import { playHappening } from './happenings'

/** The engine's buses: the desk's own sounds, the broadcast's alerts, and the warning that chat is leaving. */
export type Bus = 'desk' | 'alert' | 'warn'

export interface CueDef {
  label: string
  /** What sets it off. */
  when: string
  bus: Bus
  /** n: an index (a tier, a count); v: 0..1 an amount. */
  play: (o: Out, t: number, p: { n?: number; v?: number }) => number
  /** Fewest seconds between two of these; closer ones are dropped. Default 0.08. */
  gap?: number
  /** When several cues come from one moment, the higher plays first; at most three play. Default 1. */
  prio?: number
  /** The music's level while it plays, 0..1: big stings push the bed down. */
  duck?: number
}

const seq = (notes: number[], t: number, step: number, fn: (m: number, at: number, i: number) => void): void =>
  notes.forEach((m, i) => fn(m, t + i * step, i))

/** A soft pad: three detuned triangles under a closing lowpass. */
function pad(o: Out, t: number, notes: number[], hold: number, peak: number, send = 0.35): void {
  for (const m of notes)
    for (const det of [-6, 6]) {
      tone(o, { t, f: mtof(m), type: 'triangle', detune: det, a: 0.08, hold, d: 0.8, peak, lp: 2400, lpTo: 900, send })
    }
}

/** A breath of air rising into a hit. */
function swoosh(o: Out, t: number, len: number, peak: number): void {
  noise(o, { t, a: len * 0.85, d: len * 0.15, peak, bp: 500, bpTo: 5200, q: 0.9, send: 0.25 })
}

/** Something heavy lands. */
function thump(o: Out, t: number, f: number, peak: number, d = 0.22): void {
  tone(o, { t, f, to: f * 0.36, glide: 0.1, a: 0.001, d, peak })
  noise(o, { t, d: 0.05, peak: peak * 0.5, lp: 1500 })
}

/** A mouse. */
const squeak = (o: Out, t: number, f = 1700): number => tone(o, { t, f, to: f * 1.5, glide: 0.07, a: 0.004, hold: 0.03, d: 0.07, peak: 0.035, send: 0.2 })

/** Knocks that come slower and softer: a wheel, a cone, whatever rolls away. */
function rollsOff(o: Out, t: number, n: number, bp: number, peak: number): void {
  let at = t
  for (let i = 0; i < n; i++) {
    noise(o, { t: at, d: 0.03, peak: peak * (1 - i / n), bp, q: 3, pan: (i / n) * 0.7 })
    at += 0.07 * 1.17 ** i
  }
}

/** The fanfare under the games that have a budget: bells going up over a brass swell, higher for each. */
function fanfare(o: Out, t: number, k: number): void {
  tone(o, { t, f: mtof(31 + k), to: mtof(26 + k), glide: 0.4, a: 0.003, d: 0.6, peak: 0.13 })
  seq([67, 71, 74, 79, 83, 86], t, 0.06, (m, at) => {
    bell(o, { t: at, f: mtof(m + k), ratio: 2, index: 1.1, d: 0.9, peak: 0.045, send: 0.35 })
  })
  const swell = { type: 'sawtooth', a: 0.06, hold: 0.5, d: 0.7, peak: 0.016, lp: 3600, lpTo: 1100 } as const
  for (const det of [-7, 7]) {
    for (const m of [55, 62, 67]) tone(o, { t: t + 0.05, f: mtof(m + k), detune: det, send: 0.3, ...swell })
  }
  noise(o, { t: t + 0.2, a: 0.1, d: 1.0, peak: 0.03, hp: 6500, send: 0.5 })
}

/** Each title's own sound by its build's tier, on the beats of its card (builds/titles; seconds from the reveal). */
const TITLES: Record<number, (o: Out, t: number) => void> = {
  // Trail West, on the speaker inside the computer.
  1: (o, t) => {
    const beep = (m: number, at: number, d = 0.09): number => tone(o, { t: at, f: mtof(m), type: 'square', a: 0.001, hold: d, d: 0.02, peak: 0.045, lp: 4200 })
    noise(o, { t: t + 0.18, d: 0.05, peak: 0.08, bp: 900, q: 1 })
    seq([55, 60, 64, 67], t + 0.18, 0.045, (m, at) => beep(m, at, 0.03))
    seq([67, 72, 72, 74, 76, 72, 79], t + 0.55, 0.15, (m, at, i) => beep(m, at, i === 6 ? 0.4 : 0.1))
  },
  // CAR GAME (1): a box lands, a wheel leaves. No music.
  2: (o, t) => {
    thump(o, t + 0.23, 140, 0.18, 0.3)
    noise(o, { t: t + 0.24, d: 0.12, peak: 0.06, bp: 420, q: 0.8 })
    rollsOff(o, t + 0.45, 14, 700, 0.07)
    bell(o, { t: t + 1.1, f: mtof(76), ratio: 1, index: 0.2, d: 0.7, peak: 0.05 })
  },
  // Cone Rally: tyres, the start, and one cone.
  3: (o, t) => {
    tone(o, { t, f: 1150, to: 820, glide: 0.28, type: 'sawtooth', a: 0.01, hold: 0.2, d: 0.08, peak: 0.022, bp: 1500, q: 3 })
    noise(o, { t, a: 0.01, d: 0.29, peak: 0.07, bp: 2300, bpTo: 1500, q: 2 })
    rollsOff(o, t + 0.3, 10, 520, 0.06)
    fanfare(o, t + 0.3, 2)
  },
  // Flip Lot: over it goes, and seven letters come down.
  4: (o, t) => {
    swoosh(o, t, 0.24, 0.08)
    for (let i = 0; i < 7; i++) {
      const at = t + 0.26 + i * 0.031
      mallet(o, { t: at, f: mtof([64, 67, 69, 71, 74, 76, 79][i]!), peak: 0.07, d: 0.35, send: 0.25, pan: (i - 3) * 0.15 })
      noise(o, { t: at, d: 0.02, peak: 0.05, bp: 1300, q: 1 })
    }
    fanfare(o, t + 0.48, 4)
  },
  // Last Exit: the sign, the storm behind, and the suitcase that never holds.
  5: (o, t) => {
    noise(o, { t, a: 0.25, d: 0.12, peak: 0.05, bp: 300, bpTo: 900, q: 1 })
    bell(o, { t: t + 0.33, f: 210, ratio: 1.41, index: 3, d: 0.9, peak: 0.08, send: 0.4 })
    thump(o, t + 0.33, 150, 0.16)
    fanfare(o, t + 0.4, 5)
    noise(o, { t: t + 0.9, a: 0.12, d: 2.6, peak: 0.13, lp: 260, lpTo: 60, send: 0.5 })
    noise(o, { t: t + 1.44, a: 0.1, d: 0.08, peak: 0.03, bp: 1900, q: 5 })
    thump(o, t + 2.71, 190, 0.1, 0.12)
    thump(o, t + 2.95, 210, 0.05, 0.1)
  },
  // MOUSE GAME (1): five games in the bin, the lid, a cheese, a mouse, and the bugs that went with them.
  6: (o, t) => {
    seq([0.69, 0.8, 0.91, 1.02, 1.13], 0, 0, (at, _, i) => {
      noise(o, { t: t + at, d: 0.07, peak: 0.09, bp: 700 + i * 90, q: 1.2 })
      bell(o, { t: t + at, f: 330 - i * 18, ratio: 2.7, index: 2, d: 0.16, peak: 0.04 })
    })
    bell(o, { t: t + 1.23, f: 250, ratio: 1.47, index: 3.4, d: 0.5, peak: 0.09, send: 0.25 })
    thump(o, t + 1.23, 120, 0.12)
    for (let i = 0; i < 6; i++) tone(o, { t: t + 1.3 + i * 0.09, f: 74, to: 52, glide: 0.06, a: 0.004, d: 0.07, peak: 0.1 - i * 0.012 })
    squeak(o, t + 1.72)
    seq([79, 84], t + 1.9, 0.08, (m, at) => bell(o, { t: at, f: mtof(m), ratio: 2, index: 0.7, d: 0.6, peak: 0.06, send: 0.2 }))
  },
  // Big Cheese (beta): the wheel, the mouse, and the sticker slapped on.
  7: (o, t) => {
    thump(o, t + 0.33, 110, 0.16)
    tone(o, { t: t + 0.33, f: 180, to: 420, glide: 0.16, a: 0.004, d: 0.18, peak: 0.05 })
    squeak(o, t + 0.4)
    noise(o, { t: t + 0.47, d: 0.05, peak: 0.16, bp: 2100, q: 0.8 })
    thump(o, t + 0.47, 230, 0.1, 0.08)
    fanfare(o, t + 0.56, 7)
    seq([72, 76, 79, 81, 79, 76, 84], t + 1.2, 0.13, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.05, d: 0.4, send: 0.25 }))
  },
  // Big Cheese 1.0: the whole band, twice.
  8: (o, t) => {
    swoosh(o, t, 0.23, 0.06)
    thump(o, t + 0.23, 130, 0.2)
    thump(o, t + 0.33, 105, 0.18)
    noise(o, { t: t + 0.47, d: 0.06, peak: 0.1, bp: 1900, q: 0.8 })
    fanfare(o, t + 0.47, 5)
    fanfare(o, t + 1.25, 10)
    squeak(o, t + 1.05)
    seq([77, 81, 84, 89, 93, 96], t + 2, 0.09, (m, at, i) => {
      bell(o, { t: at, f: mtof(m), ratio: 2, index: 1.2, d: i === 5 ? 1.8 : 0.6, peak: 0.055, send: 0.45 })
    })
  },
}

const TABLE = {
  // ---------- the desk ----------
  snap: {
    label: 'Window lands',
    when: 'a thing let go on the desk',
    bus: 'desk',
    gap: 0.06,
    prio: 1,
    play: (o, t) => {
      tone(o, { t, f: 520, to: 330, glide: 0.04, a: 0.001, d: 0.06, peak: 0.07 })
      noise(o, { t, d: 0.012, peak: 0.035, bp: 3200, q: 1.2 })
      return 0.08
    },
  },
  cut: {
    label: 'On air: the stream cuts',
    when: 'desk/cut: what viewers see changed (a drop on the stream, Alt+2, Alt+Enter, a layout)',
    bus: 'desk',
    gap: 0.1,
    prio: 3,
    play: (o, t) => {
      // A camera shutter: two quick mechanical clicks and a little air between them.
      noise(o, { t, d: 0.018, peak: 0.09, bp: 2600, q: 1.6 })
      noise(o, { t: t + 0.05, d: 0.03, peak: 0.07, bp: 1700, q: 1.3 })
      noise(o, { t, a: 0.01, d: 0.06, peak: 0.02, hp: 6000 })
      tone(o, { t, f: 110, to: 70, glide: 0.05, a: 0.001, d: 0.06, peak: 0.06 })
      return 0.1
    },
  },
  toast: {
    label: 'Toast',
    when: 'a private toast: an email, a finished job, a saved layout',
    bus: 'desk',
    gap: 0.25,
    prio: 0,
    play: (o, t) => {
      bell(o, { t, f: mtof(86), ratio: 2, index: 0.7, d: 0.35, peak: 0.045, send: 0.2 })
      bell(o, { t: t + 0.075, f: mtof(93), ratio: 2, index: 0.7, d: 0.5, peak: 0.045, send: 0.2 })
      return 0.6
    },
  },
  toastBad: {
    label: 'Toast, bad news',
    when: 'a private toast in red: chat is leaving, not enough money',
    bus: 'desk',
    gap: 0.25,
    prio: 0,
    play: (o, t) => {
      bell(o, { t, f: mtof(84), ratio: 2, index: 0.8, d: 0.3, peak: 0.05, send: 0.15 })
      bell(o, { t: t + 0.09, f: mtof(79), ratio: 2, index: 0.8, d: 0.45, peak: 0.05, send: 0.15 })
      return 0.55
    },
  },

  // ---------- the stream ----------
  goLive: {
    label: 'Going live',
    when: 'clock/live: the stream starts',
    bus: 'alert',
    prio: 6,
    duck: 0.3,
    play: (o, t) => {
      swoosh(o, t, 0.38, 0.05)
      const hit = t + 0.38
      tone(o, { t: hit, f: 98, to: 41, glide: 0.25, a: 0.002, d: 0.45, peak: 0.15 })
      noise(o, { t: hit, d: 0.05, peak: 0.08, bp: 2400, q: 1 })
      pad(o, hit, [60, 67, 71, 76], 0.45, 0.022)
      seq([84, 88, 91, 95], hit + 0.04, 0.055, (m, at) => {
        bell(o, { t: at, f: mtof(m), ratio: 2, index: 1, d: 0.6, peak: 0.045, send: 0.35 })
      })
      return 1.8
    },
  },
  streamEnd: {
    label: 'Stream over',
    when: 'clock/end by time or by the player: midnight, the sign-off',
    bus: 'alert',
    prio: 6,
    duck: 0.2,
    play: (o, t) => {
      seq([91, 88, 84, 79, 76], t, 0.11, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.07, d: 0.6, send: 0.3 }))
      pad(o, t + 0.25, [57, 64, 67, 72], 0.7, 0.02)
      return 2.1
    },
  },
  chatLeft: {
    label: 'Chat left',
    when: 'clock/end by chat leaving: 15 s at interest 0',
    bus: 'alert',
    prio: 7,
    duck: 0,
    play: (o, t) => {
      // The stream powers down: everything falls and goes dark.
      const fall = { a: 0.01, hold: 0.2, d: 1.2 }
      tone(o, { t, f: 440, to: 55, glide: 1.3, type: 'sawtooth', ...fall, peak: 0.06, lp: 2200, lpTo: 200 })
      tone(o, { t, f: 220, to: 41, glide: 1.4, a: 0.01, hold: 0.2, d: 1.3, peak: 0.09 })
      noise(o, { t, a: 0.02, d: 1.2, peak: 0.05, lp: 3000, lpTo: 150 })
      return 1.6
    },
  },
  publishAsk: {
    label: 'Publish, half way down',
    when: 'Publish is pressed once and asks',
    bus: 'alert',
    gap: 0.3,
    prio: 6,
    duck: 0.2,
    play: (o, t) => {
      // A key that weighs something goes half way, and holds its breath there.
      thump(o, t, 150, 0.16, 0.18)
      noise(o, { t, d: 0.03, peak: 0.1, bp: 2100, q: 1.4 })
      for (const [m, late] of [[55, 0.05], [62, 0.09], [67, 0.13], [74, 0.17]] as const) tone(o, { t: t + late, f: mtof(m), type: 'triangle', a: 0.12, hold: 0.7, d: 0.9, peak: 0.03, vib: [6, 14], send: 0.3 })
      bell(o, { t: t + 0.12, f: mtof(86), ratio: 2, index: 0.8, d: 0.9, peak: 0.05, send: 0.35 })
      return 1.9
    },
  },

  // ---------- money and the broadcast's alerts ----------
  moneyIn: {
    label: 'Money in',
    when: 'money/in from payouts or sponsors',
    bus: 'alert',
    gap: 0.4,
    prio: 2,
    play: (o, t) => {
      bell(o, { t, f: mtof(95), ratio: 3.5, index: 0.9, d: 0.18, peak: 0.05 })
      bell(o, { t: t + 0.06, f: mtof(100), ratio: 3.5, index: 0.9, d: 0.35, peak: 0.05, send: 0.15 })
      noise(o, { t, d: 0.03, peak: 0.025, hp: 5000 })
      return 0.45
    },
  },
  donation: {
    label: 'Donation alert',
    when: 'chat/alert, a donation as its card comes, or an event named for a donation',
    bus: 'alert',
    gap: 0.3,
    prio: 4,
    duck: 0.55,
    play: (o, t) => {
      // Coins into a jar, then a bright chord: the stream's thank-you.
      const r = rng(Math.floor(t * 1000))
      for (let i = 0; i < 4; i++) {
        const at = t + i * 0.045 + r() * 0.01
        bell(o, { t: at, f: mtof(98 + (i % 2) * 3), ratio: 3.5, index: 1, d: 0.12, peak: 0.04, pan: r() * 0.4 - 0.2 })
      }
      seq([79, 83, 86, 91], t + 0.2, 0.04, (m, at) => {
        bell(o, { t: at, f: mtof(m), ratio: 2, index: 1.1, d: 0.8, peak: 0.05, send: 0.3 })
      })
      tone(o, { t: t + 0.2, f: mtof(43), a: 0.004, d: 0.3, peak: 0.12 })
      return 1.1
    },
  },
  sub: {
    label: 'Sub alert',
    when: 'money/in from gifts (gift subs), or an event named for a sub or a gift',
    bus: 'alert',
    gap: 0.4,
    prio: 5,
    duck: 0.5,
    play: (o, t) => {
      swoosh(o, t, 0.18, 0.03)
      const hit = t + 0.16
      seq([76, 81, 85, 88, 93], hit, 0.05, (m, at, i) => {
        bell(o, { t: at, f: mtof(m), ratio: 2, index: 1.2, d: 0.7, peak: 0.048, pan: (i - 2) * 0.15, send: 0.35 })
      })
      pad(o, hit, [57, 64, 69, 73], 0.35, 0.02)
      tone(o, { t: hit, f: mtof(45), a: 0.004, d: 0.35, peak: 0.14 })
      noise(o, { t: hit + 0.1, a: 0.05, d: 0.7, peak: 0.025, hp: 7000, send: 0.4 })
      return 1.35
    },
  },
  raid: {
    label: 'Raid',
    when: 'an event named for a raid: a channel sends its viewers over',
    bus: 'alert',
    gap: 1,
    prio: 6,
    duck: 0.35,
    play: (o, t) => {
      // The crowd arriving: a rising swell, two tom hits and a stab.
      noise(o, { t, a: 0.6, d: 0.5, peak: 0.07, bp: 700, bpTo: 2400, q: 0.7, send: 0.3 })
      for (const [at, f] of [
        [0.45, 110],
        [0.6, 82],
      ] as const) tone(o, { t: t + at, f, to: f * 0.6, glide: 0.2, a: 0.002, d: 0.3, peak: 0.13 })
      for (const m of [62, 66, 69, 74]) {
        const stab = { a: 0.02, hold: 0.25, d: 0.5, peak: 0.022, lp: 3200, lpTo: 1000, send: 0.3 }
        tone(o, { t: t + 0.75, f: mtof(m), type: 'sawtooth', ...stab })
      }
      return 1.6
    },
  },
  happening: {
    label: 'What the day has of its own',
    when: 'happening/on and happening/look (n = which of happenings.ts)',
    bus: 'alert',
    gap: 0.3,
    prio: 7,
    duck: 0.45,
    play: (o, t, { n = 0 }) => playHappening(o, t, n),
  },
  title: {
    label: "A new build's title",
    when: "build/title: its title takes the stream (n = the build's tier)",
    bus: 'alert',
    gap: 1,
    prio: 8,
    duck: 0.15,
    play: (o, t, { n = 1 }) => {
      ;(TITLES[n] ?? TITLES[3]!)(o, t)
      return 4.2
    },
  },
  stamp: {
    label: 'A stamp comes down',
    when: 'a playtest is over: a feature that came through (n = which), or with v = 1 a bug he caught',
    bus: 'alert',
    gap: 0.1,
    prio: 6,
    duck: 0.5,
    play: (o, t, { n = 0, v = 0 }) => {
      // It is over the picture for a tenth of a second (Stamps.tsx FALL_MS).
      const hit = t + 0.1
      const up = v ? 1 : 2 ** (Math.min(n, 9) / 24)
      noise(o, { t, a: 0.09, d: 0.02, peak: 0.03, bp: 900, bpTo: 2400, q: 1 })
      tone(o, { t: hit, f: 165 * up, to: 46 * up, glide: 0.09, a: 0.001, d: 0.3, peak: 0.18 })
      noise(o, { t: hit, a: 0.001, d: 0.07, peak: 0.12, lp: 1900, send: 0.25 })
      tone(o, { t: hit, f: 410 * up, to: 260 * up, glide: 0.03, a: 0.001, d: 0.06, peak: 0.06 })
      if (v) for (const f of [104, 110]) tone(o, { t: hit + 0.03, f, type: 'square', a: 0.004, hold: 0.09, d: 0.07, peak: 0.03, lp: 1300 })
      return 0.45
    },
  },
  shipIt: {
    label: 'The gold stamp',
    when: 'a playtest tested the last there was to test in the whole game',
    bus: 'alert',
    prio: 8,
    duck: 0.15,
    play: (o, t) => {
      const hit = t + 0.1
      noise(o, { t, a: 0.09, d: 0.02, peak: 0.04, bp: 700, bpTo: 2600, q: 1 })
      tone(o, { t: hit, f: 128, to: 34, glide: 0.16, a: 0.001, d: 0.6, peak: 0.16 })
      noise(o, { t: hit, a: 0.001, d: 0.12, peak: 0.1, lp: 1700, send: 0.4 })
      fanfare(o, hit + 0.12, 5)
      return 2
    },
  },
  guestIn: {
    label: 'Guests join the call',
    when: 'an event named for the guests arriving: a guest is here',
    bus: 'alert',
    gap: 1,
    prio: 6,
    duck: 0.4,
    play: (o, t) => {
      // They fall in and land (windows/call/call.css sm-drop): a whistle down, a thud, and then a call's join chime, warm:
      // up a fifth, then up a fourth, over a soft chord.
      tone(o, { t, f: 1500, to: 480, glide: 0.44, a: 0.03, hold: 0.32, d: 0.08, peak: 0.022, send: 0.2 })
      const lands = t + 0.45
      tone(o, { t: lands, f: 130, to: 48, glide: 0.12, a: 0.002, d: 0.26, peak: 0.13 })
      noise(o, { t: lands, a: 0.002, d: 0.08, peak: 0.04, bp: 800, q: 0.7 })
      const chime = lands + 0.18
      seq([72, 79, 84], chime, 0.12, (m, at) => {
        bell(o, { t: at, f: mtof(m), ratio: 2, index: 0.9, d: 0.7, peak: 0.06, send: 0.3 })
      })
      pad(o, chime + 0.1, [60, 64, 67, 71], 0.6, 0.02)
      return 2.1
    },
  },
  guestOut: {
    label: 'Guests leave the call',
    when: 'an event named for the guests leaving',
    bus: 'alert',
    gap: 1,
    prio: 5,
    duck: 0.6,
    play: (o, t) => {
      seq([84, 79, 72], t, 0.12, (m, at) => {
        bell(o, { t: at, f: mtof(m), ratio: 2, index: 0.8, d: 0.6, peak: 0.05, send: 0.3 })
      })
      return 1.1
    },
  },

  // ---------- the cutscene that opens day 2 ----------
  phoneBuzz: {
    label: 'Phone buzzes on the desk',
    when: 'the cutscene: a notification (v = 1: the long one that takes it over the edge)',
    bus: 'desk',
    play: (o, t, { v = 0.4 }) => {
      // A motor against wood: a low square wave, chopped, with the desk rattling under it.
      const pulses = Math.round(3 + v * 5)
      for (let i = 0; i < pulses; i++) {
        const at = t + i * 0.085
        tone(o, { t: at, f: 148, type: 'square', a: 0.006, hold: 0.045, d: 0.03, peak: 0.085, lp: 620 })
        noise(o, { t: at, a: 0.004, d: 0.06, peak: 0.05, bp: 340, q: 1.4 })
      }
      return pulses * 0.085
    },
  },
  thud: {
    label: 'Phone hits the floor',
    when: 'the cutscene: the phone has gone over the edge of the desk',
    bus: 'desk',
    play: (o, t) => {
      tone(o, { t, f: 130, to: 48, glide: 0.09, a: 0.001, d: 0.2, peak: 0.2 })
      noise(o, { t, d: 0.05, peak: 0.1, lp: 1400 })
      noise(o, { t: t + 0.13, d: 0.03, peak: 0.035, bp: 1900, q: 1.5 })
      return 0.25
    },
  },
  filmChord: {
    label: 'The launch film',
    when: 'the cutscene: a line of the launch film appears (n = which)',
    bus: 'alert',
    play: (o, t, { n = 0 }) => {
      const [low, ...rest] = [[48, 64, 67, 71, 74], [45, 60, 64, 67, 71], [41, 60, 65, 69, 76]][n % 3]!
      tone(o, { t, f: mtof(low!), a: 0.3, hold: 1.2, d: 1.4, peak: 0.06 })
      pad(o, t, rest, 1.3, 0.016, 0.5)
      mallet(o, { t: t + 0.12, f: mtof(rest[3]! + 12), peak: 0.05, d: 1.2, send: 0.5 })
      return 3
    },
  },
  keyTap: {
    label: 'A key typed in the launch film',
    when: 'the cutscene: a letter of the prompt (v = 1: Enter)',
    bus: 'desk',
    gap: 0.03,
    play: (o, t, { v = 0.4 }) => {
      noise(o, { t, d: 0.014, peak: 0.05 + 0.05 * v, bp: 2300, q: 1.1 })
      tone(o, { t, f: 260 - 90 * v, a: 0.001, d: 0.03 + 0.03 * v, peak: 0.04 + 0.05 * v })
      return 0.06
    },
  },
  worldPop: {
    label: 'The car game appears',
    when: 'the cutscene: the car game pops into being, a piece at a time',
    bus: 'desk',
    play: (o, t) => {
      seq([60, 64, 67, 72, 76, 79, 84], t, 0.085, (m, at) => {
        tone(o, { t: at, f: mtof(m) * 0.7, to: mtof(m), glide: 0.04, a: 0.002, d: 0.09, peak: 0.1 })
      })
      return 0.7
    },
  },
  carFall: {
    label: 'The car leaves the world',
    when: 'the cutscene: the car has driven off the edge of its game',
    bus: 'desk',
    play: (o, t) => {
      tone(o, { t, f: 1250, to: 260, glide: 0.6, a: 0.02, hold: 0.4, d: 0.2, peak: 0.07 })
      return 0.65
    },
  },
  youWin: {
    label: 'YOU WIN!',
    when: 'the cutscene: the car game thinks that went well',
    bus: 'desk',
    play: (o, t) => {
      seq([72, 76, 79, 84], t, 0.09, (m, at, i) => {
        tone(o, { t: at, f: mtof(m), type: 'square', a: 0.002, d: i === 3 ? 0.35 : 0.08, peak: 0.05, lp: 3600 })
      })
      return 0.7
    },
  },
  slam: {
    label: 'The name slams in',
    when: 'the cutscene: VIBESLOP',
    bus: 'alert',
    prio: 8,
    play: (o, t) => {
      tone(o, { t, f: 120, to: 34, glide: 0.35, a: 0.001, hold: 0.05, d: 0.9, peak: 0.18 })
      noise(o, { t, d: 0.22, peak: 0.12, lp: 2600, lpTo: 300, send: 0.4 })
      for (const m of [36, 43, 48, 55]) {
        const stab = { a: 0.004, hold: 0.2, d: 1, peak: 0.028, lp: 2600, lpTo: 300, send: 0.3 }
        tone(o, { t, f: mtof(m), type: 'sawtooth', ...stab })
      }
      return 1.5
    },
  },

  // ---------- chat is leaving ----------
  // ---------- the terminal's big moments, timed to their pictures (ui/windows/terminal/scenes) ----------
  crash: {
    label: 'The terminal goes down',
    when: 'agents/moment crash: a wrong turn nobody caught, or a risky command, took it down',
    bus: 'alert',
    gap: 5,
    prio: 9,
    duck: 0.1,
    play: (o, t) => {
      // The same quarter of a second over and over, as a stuck machine plays it, then the power goes.
      for (let i = 0; i < 9; i++) {
        const at = t + i * 0.062
        tone(o, { t: at, f: 233 - (i % 3) * 12, type: 'square', a: 0.002, d: 0.045, peak: 0.075, lp: 2600 })
        noise(o, { t: at, d: 0.03, peak: 0.07, bp: 1500 + (i % 4) * 700, q: 2 })
      }
      tone(o, { t: t + 0.58, f: 330, to: 34, glide: 1.1, type: 'sawtooth', a: 0.01, hold: 0.7, d: 0.6, peak: 0.13, lp: 1800, lpTo: 180, send: 0.25 })
      noise(o, { t: t + 0.56, a: 0.002, d: 0.3, peak: 0.12, bp: 300, bpTo: 90, q: 0.8 })
      // Then it hums to itself, pleased.
      tone(o, { t: t + 1.9, f: 55, type: 'triangle', a: 0.5, hold: 2.4, d: 1.6, peak: 0.07, lp: 300 })
      tone(o, { t: t + 1.9, f: 55.6, type: 'triangle', a: 0.5, hold: 2.4, d: 1.6, peak: 0.06, lp: 300 })
      return 6.5
    },
  },
  built: {
    label: 'A feature is finished',
    when: 'build/landed with the last of its points: Claude lifts it over his head',
    bus: 'alert',
    gap: 1,
    prio: 5,
    duck: 0.5,
    play: (o, t) => {
      // Two last blows of the hammer, up it goes, and it shines.
      for (const at of [0, 0.12]) {
        tone(o, { t: t + at, f: 210, to: 130, glide: 0.04, a: 0.001, d: 0.07, peak: 0.12 })
        noise(o, { t: t + at, d: 0.025, peak: 0.08, bp: 2100, q: 1.4 })
      }
      tone(o, { t: t + 0.24, f: 262, to: 784, glide: 0.14, type: 'triangle', a: 0.01, d: 0.14, peak: 0.06, lp: 3000 })
      seq([72, 79, 84, 88], t + 0.36, 0.045, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.085, d: 0.7, send: 0.3 }))
      bell(o, { t: t + 0.56, f: mtof(96), ratio: 2, index: 1, d: 0.9, peak: 0.05, send: 0.45 })
      return 1.6
    },
  },
  allows: {
    label: 'Claude allows himself something',
    when: 'agents/own, as his stamp comes down on it',
    bus: 'alert',
    gap: 1,
    prio: 2,
    play: (o, t) => {
      // He swings, half a second; then rubber on paper on wood, and it comes off again with a small smack.
      noise(o, { t: t + 0.3, a: 0.12, d: 0.06, peak: 0.02, bp: 900, bpTo: 2200, q: 1 })
      tone(o, { t: t + 0.5, f: 168, to: 74, glide: 0.05, a: 0.001, d: 0.13, peak: 0.17 })
      noise(o, { t: t + 0.5, d: 0.05, peak: 0.1, bp: 620, q: 0.8 })
      tone(o, { t: t + 0.92, f: 420, to: 760, glide: 0.03, type: 'triangle', a: 0.002, d: 0.04, peak: 0.035, lp: 2400 })
      return 1.1
    },
  },
  oneshot: {
    label: 'ONESHOT',
    when: 'agents/moment oneshot: three prompts in a row with nothing gone wrong',
    bus: 'alert',
    gap: 5,
    prio: 9,
    duck: 0.15,
    play: (o, t) => {
      // Spurs, a shot and its echoes off the hills, the word landing, the gun spinning, two breaths and a wink.
      for (let i = 0; i < 6; i++) {
        bell(o, { t: t + 0.18 + i * 0.26, f: mtof(96 + (i % 2) * 3), ratio: 3.1, index: 1.1, d: 0.12, peak: 0.03, send: 0.15 })
        noise(o, { t: t + 0.18 + i * 0.26, d: 0.05, peak: 0.03, bp: 260, q: 1 })
      }
      const shot = t + 2.25
      for (const [at, v] of [[0, 1], [0.34, 0.28], [0.72, 0.13]] as const) {
        noise(o, { t: shot + at, a: 0.001, d: 0.22, peak: 0.24 * v, bp: 1900, bpTo: 260, q: 0.5, send: 0.4 })
        tone(o, { t: shot + at, f: 190, to: 42, glide: 0.12, a: 0.001, d: 0.2, peak: 0.22 * v })
      }
      tone(o, { t: t + 2.68, f: 78, to: 38, glide: 0.2, a: 0.001, d: 0.45, peak: 0.24 })
      noise(o, { t: t + 2.68, d: 0.12, peak: 0.12, bp: 420, q: 0.7, send: 0.3 })
      for (let i = 0; i < 20; i++) {
        const u = i / 20
        noise(o, { t: t + 3.42 + 1.85 * (1 - (1 - u) ** 0.55), d: 0.02, peak: 0.045, bp: 3400, q: 3 })
      }
      seq([76, 79, 78, 74, 71], t + 3.55, 0.3, (m, at, i) =>
        tone(o, { t: at, f: mtof(m), to: mtof(m + (i === 4 ? -0.4 : 0.15)), glide: 0.2, a: 0.03, hold: i === 4 ? 0.7 : 0.12, d: 0.2, peak: 0.05, send: 0.5 }))
      bell(o, { t: t + 5.32, f: mtof(91), ratio: 2.4, index: 1.4, d: 0.2, peak: 0.05, send: 0.2 })
      noise(o, { t: t + 6.9, a: 0.12, d: 0.95, peak: 0.075, bp: 1500, bpTo: 700, q: 0.8, send: 0.3 })
      noise(o, { t: t + 9.4, a: 0.2, d: 0.8, peak: 0.055, bp: 1100, bpTo: 500, q: 0.8, send: 0.35 })
      noise(o, { t: t + 12.2, d: 0.06, peak: 0.06, bp: 900, q: 1.5 })
      bell(o, { t: t + 13.0, f: mtof(100), ratio: 2, index: 0.8, d: 0.9, peak: 0.06, send: 0.5 })
      return 14
    },
  },
  heartbeat: {
    label: 'Heartbeat',
    when: 'interest under 20 from day 2 (v = how close to 0): faster and louder as it falls',
    bus: 'warn',
    gap: 0.2,
    prio: 0,
    play: (o, t, { v = 0.5 }) => {
      const peak = 0.07 + 0.09 * v
      for (const [at, f, k] of [
        [0, 62, 1],
        [0.17, 54, 0.7],
      ] as const) {
        tone(o, { t: t + at, f, to: f * 0.7, glide: 0.12, a: 0.004, d: 0.16, peak: peak * k })
        noise(o, { t: t + at, d: 0.04, peak: 0.02 * k * (0.5 + v), lp: 300 })
      }
      return 0.4
    },
  },
  countdown: {
    label: 'Chat leaving tick',
    when: 'each second of the 15 s countdown at interest 0 (n = seconds gone): a semitone higher each time',
    bus: 'warn',
    gap: 0.3,
    prio: 0,
    play: (o, t, { n = 0 }) => {
      const m = 64 + n
      tone(o, { t, f: mtof(m), type: 'triangle', a: 0.002, d: 0.22, peak: 0.07, lp: 2600 })
      tone(o, { t, f: mtof(m + 7), a: 0.002, d: 0.12, peak: 0.025 })
      return 0.25
    },
  },
  saved: {
    label: 'Chat came back',
    when: 'the countdown at interest 0 stops before chat leaves',
    bus: 'warn',
    gap: 1,
    prio: 5,
    duck: 0.6,
    play: (o, t) => {
      seq([67, 72, 76, 79], t, 0.06, (m, at) => mallet(o, { t: at, f: mtof(m), peak: 0.07, d: 0.5, send: 0.25 }))
      pad(o, t + 0.05, [60, 64, 67], 0.3, 0.018)
      return 1
    },
  },
} satisfies Record<string, CueDef>

export type CueId = keyof typeof TABLE
export const CUES: Record<CueId, CueDef> = TABLE
export const CUE_IDS = Object.keys(CUES) as CueId[]
