// His face, lit by the monitor: bored, then the slow, terrible grin, held a beat too long. Then chat sees it.
import { XqcFace } from '../../senses/avatar/XqcFace'
import type { PoseInput } from '../../senses/avatar/types'
import { isStill, useSteps } from './steps'

/** The chat over the picture. The first four are read; the rest is the same four again, and stops when he speaks. */
const CHAT = [
  { at: 4.6, name: 'noodlearms', color: '#ff9f5a', text: "HE'S GONNA DO IT" },
  { at: 5.2, name: 'tabby_', color: '#6fd3ff', text: 'NO' },
  { at: 5.6, name: 'softboiled', color: '#ff8ad8', text: 'oh no' },
  { at: 6.05, name: 'lagspike', color: '#7df0a0', text: 'VIBE CODE STREAM' },
  { at: 6.6, name: 'dadjeans', color: '#c4a5ff', text: 'NO' },
  { at: 6.72, name: 'kettle', color: '#ffd15c', text: 'oh no' },
  { at: 6.84, name: 'moth_guy', color: '#ff7b7b', text: 'NO' },
  { at: 6.94, name: 'pickle9', color: '#8ff0e0', text: 'VIBE CODE STREAM' },
  { at: 7.04, name: 'grandpa', color: '#ffb0c8', text: 'oh no' },
]
const CHAT_AT = 7.35
const REST_AT = 8.15
const TIMES = [0.95, ...CHAT.map((c) => c.at), CHAT_AT, REST_AT]
const SAYS_CHAT = 1 + CHAT.length

const LOOK = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  eyes: 0.95,
  lookX: 0,
  lookY: 0,
  browL: 0,
  browR: 0,
  furrow: 0,
  open: 0,
  smile: 0,
  frown: 0,
  shift: 0,
}
type Look = typeof LOOK
const BORED: Look = {
  ...LOOK, yaw: -9, pitch: 8, roll: 11, eyes: 0.5, lookX: -0.25, lookY: -0.2, frown: 0.4, shift: 0.35,
}
const GRIN: Look = {
  ...LOOK, pitch: 13, roll: -5, eyes: 0.95, lookY: 0.5, browL: 0.62, browR: 0.62, furrow: 0.6, open: 0.37, smile: 1,
}
/** Each look is reached at its second; between two the face eases. */
const ACT: [at: number, look: Look][] = [
  [0, BORED],
  [0.95, BORED],
  // Wait. He looks up at the screen.
  [1.2, { ...BORED, yaw: 0, roll: 5, pitch: 2, eyes: 0.8, lookX: 0, lookY: 0.05, frown: 0.2, shift: 0.1 }],
  [1.6, { ...LOOK, roll: 3, eyes: 0.9, browR: 0.75 }],
  // One corner of the mouth goes first.
  [2.2, { ...LOOK, pitch: 4, roll: 0, browL: 0.1, browR: 0.7, smile: 0.35, shift: 0.9, furrow: 0.15 }],
  [3.2, GRIN],
  [4.0, GRIN],
  // Too long now. The brows go twice.
  [4.08, { ...GRIN, browL: 0.85, browR: 0.85, furrow: 0.3 }],
  [4.18, GRIN],
  [4.28, { ...GRIN, browL: 0.85, browR: 0.85, furrow: 0.3 }],
  [4.4, GRIN],
  [7.25, { ...GRIN, roll: -8 }],
  [7.4, { ...GRIN, roll: 0, pitch: 4, smile: 0.6, open: 0.08, furrow: 0.4 }],
  [9.7, { ...GRIN, roll: 4, pitch: 6, smile: 0.6, open: 0.08, furrow: 0.4 }],
  [9.85, GRIN],
]
/** The middle of each syllable of "Chat. We're making a Roblox game." */
const SYLLABLES = [7.45, 8.22, 8.4, 8.56, 8.68, 8.86, 9.06, 9.32]

function lookAt(t: number, still: boolean): Look {
  const i = ACT.findIndex(([at]) => at > t)
  if (i < 0) return ACT[ACT.length - 1]![1]
  const [a, from] = ACT[Math.max(0, i - 1)]!
  if (still || i === 0) return from
  const [b, to] = ACT[i]!
  const u = (t - a) / (b - a)
  const e = u * u * (3 - 2 * u)
  const out = { ...from }
  for (const k of Object.keys(out) as (keyof Look)[]) out[k] += (to[k] - from[k]) * e
  return out
}

function poseAt(t: number, still: boolean): PoseInput {
  const l = lookAt(t, still)
  const said = still ? 0 : Math.max(0, ...SYLLABLES.map((s) => Math.exp(-(((t - s) / 0.06) ** 2))))
  return {
    present: true,
    head: { yaw: l.yaw, pitch: l.pitch, roll: l.roll },
    eyes: { openScreenLeft: l.eyes, openScreenRight: l.eyes, lookX: l.lookX, lookY: l.lookY },
    brows: { raiseScreenLeft: l.browL, raiseScreenRight: l.browR, furrow: l.furrow },
    mouth: { open: Math.max(l.open, said * 0.62), smile: l.smile, frown: l.frown, pucker: 0, shiftX: l.shift },
  }
}

export function Face() {
  const { step, clock } = useSteps(TIMES)
  const still = isStill()
  return (
    <div className="nm-shot nm-face">
      <div className="nm-face-push">
        <XqcFace
          pose={() => poseAt(clock.current, still)}
          mood={step === 0 ? 'bored' : 'neutral'}
          at={still ? 0 : undefined}
          label="Your face, and an idea arriving on it"
        />
      </div>
      <div className="nm-lit" />
      <div className={`nm-lit-below ${step > 0 ? 'on' : ''}`} />
      <ul className="nm-chat">
        {CHAT.slice(0, Math.max(0, step - 1)).map((c, i) => (
          <li key={i}>
            <b style={{ color: c.color }}>{c.name}</b>
            {c.text}
          </li>
        ))}
      </ul>
      {step > SAYS_CHAT && (
        <p className="nm-says">
          Chat.{' '}
          <span style={{ visibility: step > SAYS_CHAT + 1 ? 'visible' : 'hidden' }}>We're making a Roblox game.</span>
        </p>
      )}
    </div>
  )
}
