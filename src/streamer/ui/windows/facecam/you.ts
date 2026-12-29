// What your face does now, for both ways it is drawn: cut out over the stream (FaceOut.tsx) and filling it (body.tsx).
import type { FaceMood, FaceVoice, PoseFeed, PoseInput } from '../../../senses/avatar/types'
import { climb, launch } from '../../../launch/timing'
import { dayOne, heldFor } from '../../../sim/dayOne'
import { shownOn } from '../../../sim/systems/desk'
import { allLearned } from '../../../sim/systems/intro'
import { openLine } from '../../../sim/systems/guests'
import { askedNow } from '../../../sim/systems/happening'
import { SENSES, handsOnGame } from '../../../sim/systems/senses'
import type { Ask } from '../../../sim/systems/chat/types'
import type { Expr } from '../../../sim/systems/senses/types'
import type { GameState } from '../../../sim/types'
import { faceSide } from '../../desk/stream'
import { tDoes } from '../../line'
import { calloutLine, exchangeNow } from '../../say'
import type { ExchangeNow } from '../../say'
import { cameraPose } from '../../senses/bridge'
import { speaking, typedVoice } from '../../senses/typed'
import { getState } from '../../store'
import { matchNow } from '../deadwatch/now'
import { coveredFor } from '../../../sim/systems/stuff'
import { birdSays } from '../../stuff/bird'
import { actNow } from '../../stuff/worn'

export const LABEL: Record<Expr, string> = {
  happy: 'Happy',
  frustrated: 'Frustrated',
  neutral: 'Neutral',
  bored: 'Bored',
  away: 'Away',
}

/** Away is not a mood the cartoon has: he leaves his chair. */
const AWAY: PoseInput = { present: false }

// ---------- on keys your face lives by itself ----------
// The small looks: they show that somebody is there and count as a neutral face. A big grin and a big rage stay = and -.

const FLINCH_SEC = 0.5
const SMILE_SEC = 1.8

/** When the match last hurt you and last let you kill, by the page's clock: the match's own stands still under a lesson. */
const felt = { hurtAt: -1, hurt: -1e9, side: 0, killAt: -1, kill: -1e9 }

function feel(now: number): void {
  const m = matchNow()
  if (!m) return
  const { lastHurtAt, hurtFrom, yaw } = m.player
  if (lastHurtAt > felt.hurtAt && m.t - lastHurtAt < FLINCH_SEC) {
    felt.hurt = now
    felt.side = Math.sin(hurtFrom - yaw) < 0 ? 1 : -1 // the head goes away from the blow
  }
  felt.hurtAt = lastHurtAt
  const kill = m.killTimes.at(-1) ?? -1
  if (kill > felt.killAt && m.t - kill < FLINCH_SEC) felt.kill = now
  felt.killAt = kill
}

/** Eyes on what the keys are on: up at the game, across at chat, down at a card in the work row. With the stream to itself, on you. */
function alone(): PoseInput {
  const s = getState()
  if (s.build.launch) return shipping(s.clock.sec - s.build.launch.at, s.senses.talking)
  const now = performance.now() / 1000
  feel(now)
  const e = exchangeNow(s)
  if (e) return answering(e, s.clock.sec)
  const b = birdSays()
  if (b) {
    const p = besideBird((performance.now() - b.from) / 1000, b.old, faceSide(s) === 'left' ? 1 : -1)
    if (p) return p
  }
  const shown = shownOn(s.desk)
  // Nobody can stop looking at it.
  if (s.stuff.acts.lamp?.kind === 'glow') {
    const side = faceSide(s) === 'left' ? -1 : 1
    return { eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0.95 * side, lookY: -0.2 }, head: { yaw: 24 * side, pitch: 3, roll: 5 * side }, mouth: { open: 0.16, smile: 0.2 }, brows: { raiseScreenLeft: 0.5, raiseScreenRight: 0.5 } }
  }
  const fog = actNow(s, 'fog')
  if (fog?.kind === 'blow') return entrance(fog.age, faceSide(s) === 'left' ? 1 : -1)
  if (shown.includes('facecam')) return {}
  const away = faceSide(s) === 'left' ? 1 : -1 // where the stream is from your corner of it
  const { focus } = s.desk
  // Now and then a glance at chat, whatever the hands do.
  const glance = now % 9 > 8.2
  const at =
    focus === 'chat' || glance
      ? { x: 0.8, y: 0.05, yaw: 13, pitch: 0 }
      : shown.includes(focus)
        ? { x: 0.72 * away, y: 0.28, yaw: 13 * away, pitch: -3 }
        : { x: 0.6 * away, y: -0.7, yaw: 9 * away, pitch: 8 }
  // Following what moves there.
  const dart = Math.sin(now * 1.3) * 0.16 + Math.sin(now * 3.1) * 0.08
  const pose: PoseInput = {
    eyes: { lookX: at.x + dart, lookY: at.y + dart * 0.4 },
    head: { yaw: at.yaw + Math.sin(now * 0.7) * 3, pitch: at.pitch + Math.sin(now * 0.9) * 1.5 },
  }
  const hurt = now - felt.hurt
  if (hurt < FLINCH_SEC) {
    const k = 1 - hurt / FLINCH_SEC
    return {
      eyes: { ...pose.eyes, openScreenLeft: 0.05, openScreenRight: 0.05 },
      head: { yaw: 26 * felt.side * k, pitch: -10 * k, roll: 16 * felt.side * k },
      brows: { raiseScreenLeft: 0, raiseScreenRight: 0, furrow: 0.8 },
      mouth: { open: 0.22, frown: 0.9, smile: 0 },
    }
  }
  if (now - felt.kill < SMILE_SEC) return { ...pose, brows: { raiseScreenLeft: 0.45, raiseScreenRight: 0.45 }, mouth: { smile: 0.8 } }
  return pose
}

/** It shouts into his ear: he starts, then turns to it, on the side of the stream; of what it has kept he cannot believe it. */
function besideBird(at: number, old: boolean, side: 1 | -1): PoseInput | null {
  if (at > (old ? 2.9 : 1.7)) return null
  if (at < 0.3) {
    const k = 1 - at / 0.3
    return {
      eyes: { openScreenLeft: 0.05, openScreenRight: 0.05 },
      head: { yaw: -22 * side * (1 - k * 0.4), roll: -13 * side, pitch: -4 },
      brows: { raiseScreenLeft: 0, raiseScreenRight: 0, furrow: 0.6 },
      mouth: { open: 0.1, frown: 0.7, smile: 0 },
    }
  }
  const out = old && at > 2 // and then at you
  return {
    eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: out ? 0 : 0.95 * side, lookY: out ? 0 : -0.45 },
    brows: old ? { raiseScreenLeft: 0.8, raiseScreenRight: 0.8 } : { raiseScreenLeft: side < 0 ? 0.7 : 0.15, raiseScreenRight: side < 0 ? 0.15 : 0.7 },
    head: { yaw: out ? 0 : 20 * side, roll: out ? 0 : 4 * side, pitch: out ? 0 : 4 },
    mouth: old ? { open: out ? 0.05 : 0.45, pucker: 0.3, frown: out ? 0.6 : 0 } : { open: 0, frown: 0.25, smile: 0 },
  }
}

/** The fog takes him by surprise. When it parts he is a star, on the side of the stream. */
function entrance(at: number, side: 1 | -1): PoseInput {
  if (at < 1.3)
    return {
      eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0.7 * side, lookY: -0.8 },
      brows: { raiseScreenLeft: 0.8, raiseScreenRight: 0.8 },
      head: { yaw: 14 * side, pitch: 8, roll: 0 },
      mouth: { open: 0.25, smile: 0, pucker: 0.5 },
    }
  return {
    eyes: { openScreenLeft: 0.62, openScreenRight: 0.62, lookX: 0, lookY: 0 },
    brows: { raiseScreenLeft: side < 0 ? 0.85 : 0.1, raiseScreenRight: side < 0 ? 0.1 : 0.85 },
    head: { yaw: -9 * side, pitch: -9, roll: -6 * side },
    mouth: { open: 0, smile: 0.8, shiftX: 0.5 * side },
  }
}

/**
 * His game comes out: up at the title, along with the counter, no breath while it sticks, and at the hit his jaw drops. It is
 * no grin: that is what the light asks for, and chat says so.
 */
function shipping(at: number, talking: boolean): PoseInput {
  const up = climb(at)
  const hit = at - launch.slam
  const mouth = (m: PoseInput['mouth']) => (talking ? {} : { mouth: m }) // his own words move it
  const brows = (raise: number) => ({ raiseScreenLeft: raise, raiseScreenRight: raise })
  const wide = { openScreenLeft: 1, openScreenRight: 1 } // no blink
  if (at < launch.count) return { eyes: { lookX: -0.7, lookY: 0.6 }, brows: brows(0.5), head: { yaw: -14, pitch: -7, roll: 0 }, ...mouth({ open: 0 }) }
  if (hit < 0 && at < launch.stick) {
    const nod = Math.sin(at * (4 + 7 * up)) * (1 + 2 * up)
    return { eyes: { lookX: -0.85, lookY: -0.05 }, brows: brows(0.3 + 0.7 * up), head: { yaw: -16, pitch: nod, roll: -3 * up }, ...mouth({ open: 0.3 * up, pucker: 0.4 }) }
  }
  if (hit < 0) return { eyes: { ...wide, lookX: -0.95, lookY: -0.05 }, brows: brows(1), head: { yaw: -20, pitch: 3, roll: -5 }, ...mouth({ open: 0.1, pucker: 0.8 }) }
  // First at the number, then at you: did you see that.
  const seen = hit > 1.3
  const shake = Math.exp(-hit * 3)
  return {
    eyes: { ...wide, lookX: seen ? 0 : -0.9, lookY: 0 },
    brows: brows(1),
    head: { yaw: (seen ? 0 : -15) + Math.sin(hit * 46) * 12 * shake, pitch: -8 - 10 * shake + Math.sin(hit * 5) * 2, roll: Math.sin(hit * 3.1) * 4 },
    ...mouth({ open: seen ? 0.8 : 1, pucker: 0.6 }),
  }
}

/** He reads the question, tells you, and is pleased with it: the more so the less he understood. */
function answering(e: ExchangeNow, now: number): PoseInput {
  if (now - e.at < 0.45) return { eyes: { lookX: 0.9, lookY: 0.1 }, head: { yaw: 16, pitch: 0 } }
  if (!e.misheard) return { eyes: { lookX: 0, lookY: 0 }, head: { yaw: 0, pitch: 0 } }
  if (e.done === null) return { eyes: { lookX: 0, lookY: 0 }, brows: { raiseScreenLeft: 0.7, raiseScreenRight: 0.35 }, head: { yaw: 0, pitch: -3, roll: 5 } }
  // Eyes shut, nodding: glad to have helped.
  const nod = Math.max(0, Math.sin((now - e.done) * 7)) * Math.max(0, 1 - (now - e.done) / 1.6)
  return {
    eyes: { openScreenLeft: 0, openScreenRight: 0 },
    brows: { raiseScreenLeft: 0.8, raiseScreenRight: 0.8 },
    head: { yaw: 0, pitch: -7 + nod * 12, roll: 5 },
    mouth: { open: 0, smile: 0.9 },
  }
}

/** How wide a call-out flaps the mouth once its voice is done: a normal voice. */
const SAY_TALK = 0.5

/** What the bubble by the face says: a line being said, the "..." of dead air, or the key that mends it. */
export interface Bubble {
  text: string
  shout?: boolean
  kind: 'typed' | 'callout' | 'dots'
}

export interface FaceNow {
  mood: FaceMood
  pose: PoseFeed | undefined
  voice: FaceVoice
  label: string
  bubble: Bubble | null
  /** He answers somebody. */
  answer: ExchangeNow | null
  /** Somebody asks while a game has the keys, and what T does about it. */
  asked: (Pick<Ask, 'id' | 'from' | 'hue' | 'text'> & { does: string; grin?: boolean }) | null
  /** The keys that mend a bored face; or in a game, what T does now: opens the line, for a name that waits too, or says at once what is due. */
  hint: 'faces' | 'talk' | 'name' | 'ad' | 'guest' | 'here' | null
}

/** What stands beside the T over his face, in a game his hands are on. */
function tHint(s: GameState, quiet: boolean): FaceNow['hint'] {
  if (s.senses.config.mic !== 'off' || !handsOnGame(s) || heldFor(s) > 0 || s.senses.line.open !== null) return null
  if (openLine(s)) return 'guest'
  const here = askedNow(s)
  if (here?.seen) return 'here'
  if (s.chat.ask || here) return null // the T stands beside the question
  if (tDoes(s) === 'ad') return 'ad'
  if (s.lights.on) return null // its sign has a key
  if (s.chat.rainbow) return 'name'
  return quiet ? 'talk' : null
}

function askedInPlay(s: GameState): FaceNow['asked'] {
  if (!handsOnGame(s) || openLine(s)) return null
  const here = askedNow(s)
  if (here) return here.seen ? null : { id: here.id, from: here.from, hue: here.id, text: here.text, does: here.does, grin: here.faces !== undefined }
  return s.chat.ask && { ...s.chat.ask, does: 'answers' }
}

export function faceNow(s: GameState): FaceNow {
  const v = s.senses
  const live = s.clock.phase === 'live'
  const saying = speaking()
  const said = typedVoice()
  const heard = live && v.config.mic !== 'off' && v.voice.speaking && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
  const yell = said.yell || (live && v.voice.yell && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec)
  const answer = exchangeNow(s)
  const asked = live && answer === null ? askedInPlay(s) : null
  // While day 1's lessons talk, nobody is asked why he does not. And nobody in the chair is not silent there.
  const taught = !dayOne(s) || allLearned(s)
  const quiet = live && !asked && v.expr !== 'away' && v.silentSec >= SENSES.deadAirSec && saying === null
  const deadAir = quiet && taught && !coveredFor(s)
  // A keyboard player's face falls asleep once the hands do; gone quiet while playing, T talks. A light's sign has its key.
  const sleepy = live && taught && !v.config.camera && v.expr === 'bored' && !s.lights.on
  const hint = sleepy ? 'faces' : live ? tHint(s, quiet) : null
  const called = calloutLine(s)
  // Between the end of a line and the end of its air the mouth rests: it moves with the voice that reads, or his own.
  const unread = called !== null || (answer !== null && answer.done === null)
  const aloud = heard ? Math.max(v.voice.level, 0.2) : unread ? SAY_TALK : 0
  const bubble: Bubble | null = answer
    ? null
    : saying !== null && called === null
      ? { text: saying.caption, shout: saying.shout, kind: 'typed' }
      : called !== null
        ? { text: called, kind: 'callout' }
        : deadAir && (hint === null || hint === 'faces')
          ? { text: '...', kind: 'dots' }
          : null
  return {
    mood: v.expr === 'away' ? 'neutral' : v.expr,
    // While the one of cardboard has his chair he is somewhere else.
    pose: v.expr === 'away' || coveredFor(s) ? AWAY : v.config.camera ? cameraPose : live && v.expr === 'neutral' ? alone : undefined,
    voice: { talk: saying ? said.talk : aloud, yell },
    label: `This is you: ${LABEL[v.expr]}`,
    bubble,
    answer,
    asked,
    hint,
  }
}
