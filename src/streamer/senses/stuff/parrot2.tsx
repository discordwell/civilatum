// A scarlet macaw. He banks an ear toward the speaker. The more he takes in, the more comes out.
import { clamp, mix, n } from '../vtuber/kit'
import { ease, jerk, move, ring, size, swell, turn } from './motion'
import { PARROT } from './parrot'
import type { Thing } from './types'

const INK = '#29152e'
const FEET = 'M-22-10v4M-14-11v5M-6-10v4M6-10v4M14-11v5M22-10v4'

export const parrot: Thing = {
  id: 'parrot',
  paint({ t, live, act, talking, look }) {
    const time = t * live
    const a = act?.age ?? 0
    const kind = act?.kind
    const comes = kind === 'came' ? 1 : 0
    const goes = kind === 'left' ? 1 : 0
    const inFlight = comes * (1 - ease(0.8, 1.22, a)) + goes * ease(0.12, 0.33, a)
    const away = comes * (1 - ease(0, PARROT.cameSec * 0.71, a)) + goes * ease(0.23, PARROT.leftSec, a)
    const crouch = comes * swell(0.9, PARROT.cameSec, a, 0.16) + goes * swell(0, 0.4, a, 0.15)
    const wing = inFlight * (0.5 + 0.5 * Math.cos(a * 26))
    const hear = kind === 'listen' ? ease(0, 0.24, a) : 0
    const inhale = kind === 'breath' ? ease(0, PARROT.breathSec, a) : 0
    const say = kind === 'squawk' ? swell(0, PARROT.squawkSec, a, 0.14) : 0
    const smug = kind === 'smug' ? swell(0, PARROT.smugSec, a, 0.32) : 0
    const still = 1 - Math.max(hear, inhale, say, smug, inFlight, crouch)
    const syllable = Math.abs(Math.sin(14 * a + 0.6 * Math.sin(a * 6)))
    const boom = say * mix(0.65, 1, act?.power ?? 0)
    const shout = syllable * boom
    const snicker = smug * Math.sin(a * 17) * (1 - ease(0.6, 1.31, a))
    const lag = kind === 'came' ? ring(a - 1.14, 3, 0.45) : 0
    const glance = jerk(time + 0.42, 2.2, 5)
    const yaw = clamp(still * live * glance + hear - 0.48 * smug + say * Math.sin(a * 7) * 0.36, -1, 1)
    const bank = hear * (17 + 12 * jerk(time, 1.36, 7))
    const tilt = 7 * yaw + bank - 13 * inhale - 8 * smug + 7 * shout * Math.cos(8 * a) - 6 * inFlight
    const rock = still * Math.sin(time * 1.9) * 1.2
    const puff = inhale + 0.36 * smug + 0.3 * hear
    const up = rock + 6 * puff + 3 * boom + 5 * shout + 2 * snicker - 13 * crouch - 3 * hear
    const perk = 0.7 * hear + 0.7 * inhale + 0.56 * boom + 0.17 * shout + 0.24 * lag
    const open = clamp(shout * 1.23 + hear * talking * 0.18 + inhale * 0.35 + inFlight * 0.2, 0, 1)
    const gap = open * 19
    const shut = Math.max(swell(3.28, 3.52, time % 4.7, 0.09) * still, crouch)
    const lid = (side: number) => {
      const wink = smug * (side > 0 ? 0.52 : 0.52 + 0.48 * swell(0.46, 1, a, 0.12))
      return { transform: move(0, mix(-17, 7, Math.max(shut, wink))) }
    }
    const pin = 1 - 0.46 * boom - 0.56 * inhale + 0.17 * hear
    return {
      whole: {
        transform: move(-31 * away, -76 * away - 6 * wing) + size(1 - away),
        opacity: n(1 - ease(0.82, 0.96, away)),
      },
      body: { transform: move(0, -8) + size(1 + 0.15 * puff + 0.1 * crouch, 1 + up / 83) },
      wings: { transform: move(0, -51 - up * 0.36) + size(1, 1 - 1.9 * wing - 0.36 * shout - 0.2 * crouch) },
      feet: { transform: move(0, -8 * inFlight) },
      head: { transform: move(5 * yaw, -82 - up) + turn(tilt) },
      crest: { transform: move(-5, -21) + turn(-22 + 33 * perk) + size(0.9, 0.66 + 0.29 * perk) },
      mask: { transform: move(4 * yaw, 2 * hear - 3 * inhale) },
      iris: {
        transform: move(3.5 * yaw + still * look[0] * 2, -3 * hear - 1.6 * still * look[1]) + size(pin),
      },
      lidL: lid(-1),
      lidR: lid(1),
      blush: { opacity: n(smug) },
      bill: { transform: move(7 * yaw, 3 - gap * 0.21) },
      jaw: { transform: move(0, gap) },
      mouth: { transform: move(0, 8) + size(1, 0.24 + open) },
      tongue: { transform: move(0, 13 + gap * 0.82) + size(open) },
      hook: { transform: turn(-6 * open) + size(1, 1 - 0.21 * open) },
    }
  },
  Drawing({ id, url }) {
    return (
      <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={id('scarlet')} x2="0" y2="1">
            <stop stopColor="#ff7253" />
            <stop offset=".5" stopColor="#ff3847" />
            <stop offset="1" stopColor="#bf1758" />
          </linearGradient>
          <linearGradient id={id('gold')} x2="0" y2="1">
            <stop stopColor="#fff999" />
            <stop offset=".65" stopColor="#ffc329" />
            <stop offset="1" stopColor="#ff7a22" />
          </linearGradient>
          <clipPath id={id('eye')}><ellipse rx="11" ry="12" /></clipPath>
        </defs>
        <g data-part="body">
          <path d="M0-76C35-76 39-16 21-5Q0 5-21-5C-39-16-35-76 0-76Z" fill={url('scarlet')} />
          <path d="M-13-27Q-6-19 0-26Q6-19 13-27M-5-14Q0-9 5-14" fill="none" stroke="#ff8860" />
        </g>
        <g data-part="wings">
          {[-1, 1].map((d) => (
            <g key={d} transform={size(d, 1)}>
              <path d="M20-7Q47-4 40 33L35 28L31 39Q15 27 20-7Z" fill="#1670de" />
              <path d="M20-3Q40-8 41 21L34 16L30 23Q18 15 20-3Z" fill="#22d6d4" />
              <path d="M19-10Q38-17 41 7L33 3L29 11Q16 6 19-10Z" fill="#ffe03d" />
            </g>
          ))}
        </g>
        <g data-part="feet" fill="none">
          <path d={FEET} strokeWidth="11" />
          <path d={FEET} strokeWidth="5" stroke="#ffaf39" />
        </g>
        <g data-part="head">
          <path data-part="crest" d="M-7 7Q-32-4-26-25L-12-16Q-18-31-9-34L3-20L13-30Q19-13 6 1Z"
            fill={url('scarlet')} />
          <path d="M-35-1C-35-44 35-46 35-1C35 42-35 43-35-1Z" fill={url('scarlet')} />
          <path d="M-20-21Q-13-28-3-28" stroke="#ffbc8e" strokeWidth="5" fill="none" />
          <g data-part="mask">
            <path d="M0-7C-19-32-40-5-25 12Q0 32 25 12C40-5 19-32 0-7Z" fill="#fff3d8" stroke="none" />
            {['L', 'R'].map((s) => (
              <g key={s} transform={move(s === 'L' ? -15 : 15, -2)}>
                <ellipse rx="11.8" ry="13" fill="white" strokeWidth="4" />
                <g clipPath={url('eye')}>
                  <g data-part="iris" stroke="none">
                    <circle r="9.4" fill="#21c6d8" />
                    <circle r="7" fill={INK} />
                    <circle cx="-2.5" cy="-3.5" r="3" fill="white" />
                  </g>
                  <path data-part={'lid' + s} d="M-15-30H15V0Q0 5-15 0Z" fill="#ff664c" strokeWidth="4" />
                </g>
              </g>
            ))}
            <path data-part="blush" d="M-22 13l4 2M22 13l-4 2" stroke="#ff624a" />
            <g data-part="bill">
              <path data-part="jaw" d="M-11 12Q0 39 11 12Z" fill="#ff8822" />
              <path data-part="mouth" d="M-11 0H11V14Q0 27-11 14Z" fill="#741538" />
              <ellipse data-part="tongue" rx="7" ry="5" fill="#ff8596" stroke="none" />
              <g data-part="hook">
                <path d="M-14 10C-14-9 13-10 15 6Q18 18 6 25Q6 15-14 10Z" fill={url('gold')} />
                <path d="M-6 4Q-2 0 4 2" stroke="#fff" fill="none" strokeWidth="4" />
              </g>
            </g>
          </g>
        </g>
      </g>
    )
  },
}
