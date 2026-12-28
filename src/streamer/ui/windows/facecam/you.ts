// What your face does now, for both ways it is drawn: cut out over the stream (FaceOut.tsx) and filling it (body.tsx).
import type { FaceMood, FaceVoice, PoseFeed, PoseInput } from '../../../senses/avatar/types'
import { dayOne } from '../../../sim/dayOne'
import { shownOn } from '../../../sim/systems/desk'
import { allLearned } from '../../../sim/systems/intro'
import { openLine } from '../../../sim/systems/guests'
import { SENSES, handsOnGame, handsPlaying } from '../../../sim/systems/senses'
import type { Ask } from '../../../sim/systems/chat/types'
import type { Expr } from '../../../sim/systems/senses/types'
import type { GameState } from '../../../sim/types'
import { faceSide } from '../../desk/stream'
import { calloutLine, exchangeNow } from '../../say'
import type { ExchangeNow } from '../../say'
import { cameraPose } from '../../senses/bridge'
import { speaking, typedVoice } from '../../senses/typed'
import { getState } from '../../store'
import { matchNow } from '../deadwatch/now'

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
  const now = performance.now() / 1000
  feel(now)
  const shown = shownOn(s.desk)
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
  const e = exchangeNow(s)
  if (e) return answering(e, s.clock.sec)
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
  /** Somebody asks while a game has the keys, and T answers. */
  asked: Ask | null
  /** The keys that mend a bored face, or a silence in a game. */
  hint: 'faces' | 'talk' | null
}

export function faceNow(s: GameState): FaceNow {
  const v = s.senses
  const live = s.clock.phase === 'live'
  const saying = speaking()
  const said = typedVoice()
  const talking = live && (v.talking || saying !== null)
  const level = v.config.mic === 'off' ? 0 : v.voice.level
  const yell = said.yell || (live && v.voice.yell && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec)
  const answer = exchangeNow(s)
  const asked = live && answer === null && handsOnGame(s) && !openLine(s) ? s.chat.ask : null
  // While day 1's lessons talk, nobody is asked why he does not. And nobody in the chair is not silent there.
  const taught = !dayOne(s) || allLearned(s)
  const deadAir = live && taught && !asked && v.expr !== 'away' && v.silentSec >= SENSES.deadAirSec && saying === null
  const called = calloutLine(s)
  // Between the end of a line and the end of its air the mouth rests: it moves with the voice that reads.
  const unread = called !== null || (answer !== null && answer.done === null)
  const aloud = talking && v.config.mic !== 'off' ? Math.max(level, 0.2) : unread ? SAY_TALK : 0
  const bubble: Bubble | null = answer
    ? null
    : saying !== null && called === null
      ? { text: saying.caption, shout: saying.shout, kind: 'typed' }
      : called !== null
        ? { text: called, kind: 'callout' }
        : deadAir
          ? { text: '...', kind: 'dots' }
          : null
  return {
    mood: v.expr === 'away' ? 'neutral' : v.expr,
    pose: v.expr === 'away' ? AWAY : v.config.camera ? cameraPose : live && v.expr === 'neutral' ? alone : undefined,
    voice: { talk: saying ? said.talk : aloud, yell },
    label: `This is you: ${LABEL[v.expr]}`,
    bubble,
    answer,
    asked,
    // A keyboard player's face falls asleep once the hands do; gone quiet while playing, T talks. A light's sign has its key.
    hint:
      live && taught && !v.config.camera && v.expr === 'bored' && !s.lights.on
        ? 'faces'
        : deadAir && v.config.mic === 'off' && handsPlaying(s)
          ? 'talk'
          : null,
  }
}
