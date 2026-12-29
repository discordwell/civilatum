// What each of them does, and when; the parrot has a file of its own (bird.ts). Each listens to one thing only: how much chat
// likes it, what goes wrong, what is on the stream, who gives a lot, the days, what is new on the stream, silence, the night,
// idle hands, and nothing at all.
import { STUFF_CHAT } from '../../../content/stuff'
import { chance, randRange } from '../../rng'
import type { GameEvent, GameState } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { echo, lineRate, wave } from '../chat'
import { shownOn } from '../desk'
import { earn } from '../money'
import { actOf, does, isDoing, rested } from './acts'
import { birdHears, freshBird, tickBird } from './bird'
import { THINGS } from './tuning'
import type { StuffId } from './types'

export interface Rule {
  /** On trial it shows what it is for, this long after it came. */
  shows?: { after: number; how: (s: GameState) => void }
  tick?: (s: GameState) => void
  hears?: (s: GameState, ev: GameEvent) => void
  /** A stream begins with it on him. */
  morning?: (s: GameState) => void
}

const C = STUFF_CHAT

/** Chat's words about the letters that are left on his sign, which only the page knows. */
function readSign(s: GameState): void {
  const id = s.nextId++
  emit(s, { type: 'stuff/sign', id })
  echo(s, C.signOut, 5, { vars: { said: `{said${id}}`, SAID: `{SAID${id}}` }, delay: [1.2, 6] })
}

const play = (s: GameState, power: number): void => {
  does(s, 'violin', 'play', power)
  echo(s, power > 0.6 ? [...C.violin, ...C.violinLong] : C.violin, power > 0.6 ? 4 : 2, { delay: [1.5, 5] })
}

function hit(s: GameState, power: number): void {
  does(s, 'gong', 'hit', power)
  wave(s, { tokens: ['GONG', 'GONG', 'GOOONG', 'gong', 'AGAIN'], repeat: [1, 1] }, 0.4 + 0.7 * power)
  echo(s, C.gong, 1 + Math.round(power * 2), { delay: [0.8, 3.2] })
  if (s.stuff.acts.fish?.kind !== 'hide' && power > 0.4) does(s, 'fish', 'slosh', power)
}

/** What he puts on the stream, and how deep the machine puts him in fog for it: the duller, the greater the entrance. */
const ENTRANCE: Record<string, number> = { inbox: 1, facecam: 0.9, roblox: 0.7, gacha: 0.55, deadwatch: 0 }

function crosses(s: GameState): void {
  does(s, 'horse', 'walk')
  // Everybody has one word for it.
  s.chat.echoes = []
  s.chat.owed = -lineRate(s) * 5 // and for a while they say nothing else
  wave(s, { tokens: ['horse', 'horse', 'HORSE', 'horse.', 'horse', 'horse horse', 'very small horse'], repeat: [1, 1] }, 1.6)
  bump(s, 2.5)
}

/** Everybody is to see his own face now: a light asks for it, or he makes one. */
const facesThem = ({ lights, senses }: GameState): boolean => lights.on !== null || senses.expr === 'happy' || senses.expr === 'frustrated'

export const RULES: Record<StuffId, Rule> = {
  parrot: {
    // By now he has said something it can say.
    shows: { after: 3.2, how: (s) => void (s.stuff.bird = { ...freshBird(), echoAt: s.clock.sec }) },
    tick: tickBird,
    hears: birdHears,
  },
  hat: {
    shows: { after: 4, how: (s) => does(s, 'hat', 'lift') },
    tick(s) {
      const up = isDoing(s, 'hat', 'lift')
      const { interest } = s.audience
      if (!up && interest >= THINGS.hatUp && rested(s, 'hat', 20)) {
        does(s, 'hat', 'lift')
        echo(s, C.liftOff, 5, { delay: [0.6, 4] })
      } else if (up && s.clock.sec - actOf(s, 'hat')!.at > 4 && interest < THINGS.hatDown) {
        does(s, 'hat', 'drop')
        echo(s, C.landed, 3, { delay: [0.4, 2.5] })
      }
    },
  },
  violin: {
    shows: { after: 2.5, how: (s) => play(s, 0.45) },
    tick(s) {
      const a = actOf(s, 'violin')
      if (a?.kind === 'play' && s.clock.sec - a.at >= THINGS.violinSec[0] + a.power * THINGS.violinSec[1]) does(s, 'violin', 'bow')
    },
    hears(s, ev) {
      let power = 0
      if (ev.type === 'audience/moment' && ev.valence < 0) power = Math.min(1, 0.15 + ev.size / THINGS.violinWorst / 1.2)
      else if (ev.type === 'gacha/bigBall' && ev.lost > 0) power = 0.3
      else if (ev.type === 'money/out' && ev.kind === 'scams') power = 1
      else if (ev.type === 'stuff/short') power = 0.6
      const now = actOf(s, 'violin')
      if (power === 0 || (now?.kind === 'play' && power <= now.power + 0.2)) return
      // The worst he plays at once, whatever he has just played.
      if (power >= 0.8 || s.clock.sec >= (s.stuff.rest.violin ?? 0)) {
        s.stuff.rest.violin = s.clock.sec + THINGS.violinGapSec
        play(s, power)
      }
    },
  },
  fish: {
    shows: { after: 5, how: (s) => does(s, 'fish', 'jump') },
    tick(s) {
      const { last } = s.deadwatch
      const danger = shownOn(s.desk).includes('deadwatch') && last !== null && last.phase === 'play' && s.clock.sec - last.at < 3
      const hides = isDoing(s, 'fish', 'hide')
      if (danger && !hides) {
        does(s, 'fish', 'hide')
        if (rested(s, 'fish', 60)) echo(s, C.fishHides, 3, { delay: [1, 5] })
      } else if (!danger && hides) {
        does(s, 'fish', 'out')
        if (chance(s.chat.dice, 0.4)) echo(s, C.fishOut, 2, { delay: [0.8, 3] })
      }
    },
    hears(s, ev) {
      if (ev.type !== 'audience/moment' || ev.valence < 0 || ev.size < THINGS.fishJoy || ev.kind === 'donation' || isDoing(s, 'fish', 'hide')) return
      does(s, 'fish', 'jump')
      echo(s, C.fishJumps, 2, { delay: [1, 3.5] })
    },
  },
  gong: {
    shows: { after: 3, how: (s) => hit(s, 0.6) },
    hears(s, ev) {
      if (ev.type !== 'money/in' || ev.kind !== 'donations' || ev.amount < THINGS.gongFrom || !rested(s, 'gong', THINGS.gongGapSec)) return
      const { gongFrom, gongFull } = THINGS
      hit(s, 0.45 + 0.55 * Math.min(1, (ev.amount - gongFrom) / (gongFull - gongFrom)))
      if (chance(s.chat.dice, THINGS.gongAgain)) s.stuff.again = s.clock.sec + randRange(s.chat.dice, 5, 8)
    },
    tick(s) {
      if (s.stuff.again === null || s.clock.sec < s.stuff.again) return
      s.stuff.again = null
      earn(s, THINGS.gongFrom, 'donations')
    },
  },
  sign: {
    shows: {
      after: 5,
      how(s) {
        does(s, 'sign', 'out')
        readSign(s)
      },
    },
    tick(s) {
      const own = s.stuff.owned.find((x) => x.id === 'sign')
      if (!own || own.day === s.clock.day || s.clock.day - own.day > THINGS.signDays || s.stuff.rest.sign === 0) return
      if (s.clock.sec < THINGS.signSec) return
      s.stuff.rest.sign = 0 // once a day
      does(s, 'sign', 'out')
      readSign(s)
    },
    morning: (s) => void (s.stuff.rest.sign = THINGS.signSec),
  },
  fog: {
    shows: { after: 2.6, how: (s) => blows(s, 1) },
    hears(s, ev) {
      if (ev.type !== 'desk/cut' || s.lights.on || !rested(s, 'fog', THINGS.fogGapSec)) return
      const on = shownOn(s.desk)
      const what = on.includes(s.desk.focus) ? s.desk.focus : on[0]
      if (!what) return
      const power = ENTRANCE[what] ?? 0.4
      if (power < 0.2) {
        does(s, 'fog', 'cough')
        echo(s, C.fogCough, 2, { delay: [0.8, 3] })
      } else blows(s, power, what === 'inbox')
    },
  },
  cardboard: {
    shows: { after: 3, how: (s) => does(s, 'cardboard', 'up') },
    tick(s) {
      const a = actOf(s, 'cardboard')
      const { silentSec, talking, expr } = s.senses
      const now = s.clock.sec
      if (a?.kind !== 'up') {
        if (silentSec >= THINGS.cardboardSec && silentSec < THINGS.cardboardSec + 2 && expr !== 'away' && !facesThem(s) && !s.guests.visit) {
          does(s, 'cardboard', 'up')
          echo(s, C.cardboard, 5, { delay: [2, 16] })
        }
        return
      }
      const age = now - a.at
      if (s.lights.on || (age > 1.2 && (talking || facesThem(s))) || age > THINGS.cardboardStands || (s.stuff.trial?.id === 'cardboard' && age > 9)) {
        does(s, 'cardboard', 'down')
        echo(s, C.cardboardFalls, 5, { delay: [0.5, 4] })
        bump(s, 2)
      } else if (Math.floor(age / 14) > Math.floor((age - 0.1) / 14)) echo(s, C.cardboard, 3, { delay: [0, 12] })
    },
  },
  lamp: {
    shows: { after: 3, how: (s) => glows(s) },
    tick(s) {
      if (s.senses.neutralSec >= THINGS.lampSec && !s.lights.on && rested(s, 'lamp', THINGS.lampGapSec)) glows(s)
    },
    morning(s) {
      const night = Math.round((s.audience.fans * THINGS.lampPerFan) / 10) * 10
      earn(s, night, 'lamp')
      echo(s, C.lampNight, 4, { delay: [6, 22] })
    },
  },
  horse: {
    shows: { after: 0.4, how: crosses },
    tick(s) {
      if (s.stuff.rest.horse === undefined) s.stuff.rest.horse = s.clock.sec + randRange(s.chat.dice, ...THINGS.horseEvery)
      if (s.clock.sec < s.stuff.rest.horse || s.lights.on || s.guests.visit || s.senses.expr === 'away' || isDoing(s, 'cardboard', 'up')) return
      s.stuff.rest.horse = s.clock.sec + randRange(s.chat.dice, ...THINGS.horseEvery)
      crosses(s)
    },
  },
}

function blows(s: GameState, power: number, mail = false): void {
  does(s, 'fog', 'blow', power)
  echo(s, mail ? C.fogMail : C.fog, 4, { delay: [0.8, 3.5] })
  bump(s, power)
}

function glows(s: GameState): void {
  does(s, 'lamp', 'glow')
  echo(s, C.lamp, 3, { delay: [1, 4] })
}

/** The one of cardboard has his place, and nobody has noticed: he can say nothing for as long as it stands. */
export const coveredFor = (s: GameState): boolean =>
  isDoing(s, 'cardboard', 'up') && (s.stuff.trial?.id === 'cardboard' || s.stuff.owned.some((x) => x.id === 'cardboard'))
