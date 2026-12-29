// The parrot. It listens with its whole head, puts up its crest, and says it again. What it says stands in a bubble beside it
// (ui/windows/facecam/Bird.tsx) and is heard in his own voice, only higher.
import { clamp, mix, n, n2 } from '../vtuber/kit'
import { ease, jerk, swell } from './motion'
import type { Thing } from './types'

const LINE = '#122a22'

/** How long each of its acts takes, for whoever starts them. */
export const PARROT = { cameSec: 1.5, breathSec: 0.7, squawkSec: 1.7, smugSec: 2.4, leftSec: 1.3 }

/** Up and down along the line it speaks, a syllable at a time. */
const syllable = (age: number): number => Math.abs(Math.sin(age * 15)) * (0.55 + 0.45 * Math.abs(Math.sin(age * 5.3 + 1)))

export const parrot: Thing = {
  id: 'parrot',
  paint({ t, live, act, talking }) {
    const kind = act?.kind ?? ''
    const age = act?.age ?? 0
    const listens = kind === 'listen' ? ease(0, 0.18, age) : 0
    // It draws breath, and its pupils go small and wide: every parrot's do before it speaks.
    const breath = kind === 'breath' ? ease(0, PARROT.breathSec, age) : 0
    const says = kind === 'squawk' ? swell(0, PARROT.squawkSec, age, 0.09) : 0
    const loud = says * mix(0.8, 1.25, act?.power ?? 0)
    const smug = kind === 'smug' ? swell(0, PARROT.smugSec, age, 0.3) : 0
    const flies = kind === 'came' ? 1 - ease(PARROT.cameSec * 0.7, PARROT.cameSec * 0.86, age) : kind === 'left' ? ease(0, 0.2, age) : 0
    const away = kind === 'came' ? 1 - ease(0, PARROT.cameSec * 0.8, age) : kind === 'left' ? ease(0.1, PARROT.leftSec, age) ** 1.6 : 0
    const lands = kind === 'came' ? swell(PARROT.cameSec * 0.76, PARROT.cameSec, age, 0.1) : 0
    const flap = Math.sin(t * 38)

    // Where it looks: at him while he talks (he is on the right), out at everybody when it is its turn, else here and there.
    const still = 1 - Math.max(listens, breath, says, smug, flies)
    const here = live * still * jerk(t, 1.9, 1)
    const yaw = clamp(here * 0.9 + listens * 0.95 + breath * -0.1 + says * (-0.3 + 0.25 * Math.sin(age * 6)) + smug * -0.35 - flies * 0.4, -1, 1)
    const beat = syllable(age) * says
    // It turns its head right over to hear better, one way and then the other.
    const tilt = live * still * jerk(t + 0.4, 2.6, 2) * 12 + listens * (jerk(t, 0.85, 3) > -0.15 ? 27 : -14) - breath * 6 + beat * 7 * Math.sin(age * 9) + smug * -8 + flies * 10
    const up = breath * 7 + loud * 9 + smug * 3 - lands * 13 + live * Math.sin(t * 2.1) * 0.7
    const step = live * still * Math.max(0, Math.sin(t * 0.55)) ** 12 * Math.sin(t * 9) * 5 // from one foot to the other
    const bob = loud * beat * 9 - listens * 2 + smug * 3 * Math.abs(Math.sin(age * 5)) * (1 - ease(0.8, 1.2, age))

    const hx = yaw * 6 + step * 0.8
    const headAt = `translate(${n(hx)} ${n(-up - bob * 0.5)}) rotate(${n(tilt)} 0 -74)`
    const crest = clamp(-0.55 + listens * 0.75 + breath * 1.2 + loud * 1.5 + smug * 0.35 + flies * 0.3 - lands * 0.5, -0.6, 1.25)
    const mouth = clamp(says * 0.3 + beat * 0.85 + flies * 0.5 + listens * talking * 0.16 * Math.abs(Math.sin(t * 11)), 0, 1.1)
    const pin = breath > 0 ? 0.45 + 0.55 * Math.abs(Math.sin(age * 16)) : says ? 0.5 : listens ? 1.12 : 0.9
    const blink = live * (jerk(t, 0.21, 7) > 0.94 ? 1 : 0) * still
    const lid = clamp(blink + smug * 0.55, 0, 1)
    const wide = 1 + breath * 0.1 + says * 0.24 + listens * 0.09
    const wing = flies * (52 + flap * 46) + loud * (16 + 13 * Math.sin(age * 21)) + breath * 7 + lands * 20
    const ex = yaw * 9
    const gape = mouth * 27

    return {
      whole: { transform: `translate(${n(-away * 150)} ${n(-away * 150 + flies * flap * 5)}) scale(${n2(1 + loud * 0.17 + breath * 0.05)})` },
      body: { transform: `translate(${n(step * 0.4)} 0) scale(${n2(1 + breath * 0.13 + lands * 0.12 - loud * 0.05)} ${n2(1 + (up + 2) / 90 - lands * 0.05)})` },
      feet: { transform: `translate(0 ${n(flies * -7)})` },
      tail: { transform: `rotate(${n(8 + flies * 28 - beat * 9 + live * Math.sin(t * 1.4) * 3)} 0 -12)` },
      wingL: { transform: `rotate(${n(wing)} -23 -60)` },
      wingR: { transform: `rotate(${n(-wing)} 23 -60)` },
      head: { transform: headAt },
      crest0: { transform: `rotate(${n(-52 + crest * 24)} -6 -108)` },
      crest1: { transform: `rotate(${n(-38 + crest * 30)} -2 -110)` },
      crest2: { transform: `rotate(${n(-22 + crest * 36)} 2 -111)` },
      crest3: { transform: `rotate(${n(-4 + crest * 38)} 6 -110)` },
      patches: { transform: `translate(${n(ex)} 0)` },
      // The eye on the far side goes round the head.
      eyeL: { transform: `translate(${n(-20 + yaw * 1.5)} -93) scale(${n2((1 - Math.max(0, yaw) * 0.12) * wide)} ${n2(wide)})` },
      eyeR: { transform: `translate(${n(20 + yaw * 1.5)} -93) scale(${n2((1 + Math.min(0, yaw) * 0.12) * wide)} ${n2(wide)})` },
      pupils: { transform: `translate(${n(yaw * 3.4)} ${n(listens * -1.6 + smug)}) scale(${n2(pin)})` },
      lids: { transform: `translate(0 ${n(mix(-19, smug > 0.1 ? -9.5 : -1, lid))})` },
      beak: { transform: `translate(${n(yaw * 15)} ${n(-gape * 0.22)})` },
      gullet: { d: `M-13-90Q0-96 13-90L${n(9)} ${n(-70 + gape)}Q0 ${n(-62 + gape)} -9 ${n(-70 + gape)}Z`, opacity: mouth > 0.04 ? '1' : '0' },
      tongue: { transform: `translate(0 ${n(-76 + gape * 0.7)}) scale(${n2(clamp(mouth * 1.5, 0, 1))})` },
      lower: { transform: `translate(0 ${n(gape)})` },
      hook: { transform: `translate(0 ${n(-mouth * 5)}) scale(${n2(1 + mouth * 0.12)} 1)` },
      cheeks: { opacity: n(smug) },
    }
  },
  Drawing({ id, url }) {
    return (
      <>
        <defs>
          <linearGradient id={id('green')} gradientUnits="userSpaceOnUse" x1="0" y1="-120" x2="0" y2="0">
            <stop offset="0" stopColor="#8bf04b" />
            <stop offset=".55" stopColor="#35c94f" />
            <stop offset="1" stopColor="#129a5b" />
          </linearGradient>
          <linearGradient id={id('wing')} gradientUnits="userSpaceOnUse" x1="0" y1="-66" x2="0" y2="0">
            <stop offset="0" stopColor="#22b457" />
            <stop offset=".45" stopColor="#ffd43a" />
            <stop offset=".62" stopColor="#ff5a3c" />
            <stop offset=".64" stopColor="#2f7df0" />
            <stop offset="1" stopColor="#1b4fc0" />
          </linearGradient>
          <linearGradient id={id('beak')} gradientUnits="userSpaceOnUse" x1="0" y1="-106" x2="0" y2="-58">
            <stop offset="0" stopColor="#fff1c4" />
            <stop offset=".6" stopColor="#ffc453" />
            <stop offset="1" stopColor="#ee8a24" />
          </linearGradient>
          <clipPath id={id('eye')}>
            <circle r="13" />
          </clipPath>
        </defs>
        <g data-part="tail" stroke={LINE} strokeWidth="4" strokeLinejoin="round">
          <path d="M-9-18L-15 20Q-10 26-5 20L0-14Z" fill="#2f7df0" />
          <path d="M-3-16L-4 26Q1 32 5 25L7-14Z" fill="#ff5a3c" />
        </g>
        <g data-part="body">
          <path d="M0-88C24-88 35-56 34-31C33-10 20-1 0-1C-20-1-33-10-34-31C-35-56-24-88 0-88Z" fill={url('green')} stroke={LINE} strokeWidth="4.5" />
          <path d="M0-62C14-62 21-46 20-30C19-14 10-6 0-6C-10-6-19-14-20-30C-21-46-14-62 0-62Z" fill="#d9f76a" />
          <path d="M-12-42q4 5 8 0m0 0q4 5 8 0m0 0q4 5 8 0M-13-28q4.5 5 9 0m0 0q4 5 8 0m0 0q4.5 5 9 0M-8-15q4 5 8 0m0 0q4 5 8 0" fill="none" stroke="#5fc23c" strokeWidth="2.6" strokeLinecap="round" />
        </g>
        <g data-part="feet" fill="none" stroke={LINE} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-20 1v3M-12 2v4M-4 1v3M20 1v3M12 2v4M4 1v3" />
          <path d="M-20 1v3M-12 2v4M-4 1v3M20 1v3M12 2v4M4 1v3" stroke="#ffb84d" strokeWidth="5" />
        </g>
        {(['L', 'R'] as const).map((s) => (
          <g key={s} data-part={`wing${s}`}>
            <path
              transform={s === 'R' ? 'scale(-1 1)' : undefined}
              d="M-20-68C-37-66-47-44-45-18C-44-8-39 1-36 2C-35-3-34-6-32-9C-30-4-27-1-25-2C-24-8-23-13-20-18C-13-32-10-52-20-68Z"
              fill={url('wing')}
              stroke={LINE}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </g>
        ))}
        <g data-part="head">
          <g stroke={LINE} strokeWidth="4" strokeLinejoin="round">
            <path data-part="crest0" d="M-12-104Q-26-124-10-138Q2-124 0-106Z" fill="#ff5a3c" />
            <path data-part="crest1" d="M-8-106Q-18-130 0-146Q10-128 4-107Z" fill="#ffd43a" />
            <path data-part="crest2" d="M-4-107Q-10-134 7-148Q17-130 9-107Z" fill="#ffe873" />
            <path data-part="crest3" d="M1-107Q-2-130 14-142Q24-126 14-104Z" fill="#ffd43a" />
          </g>
          <path d="M0-122C24-122 38-106 38-88C38-68 24-55 0-55C-24-55-38-68-38-88C-38-106-24-122 0-122Z" fill={url('green')} stroke={LINE} strokeWidth="4.5" />
          <path d="M-27-103C-22-112-13-116-5-117" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="5.5" strokeLinecap="round" />
          <g data-part="patches">
            <g data-part="cheeks" fill="#ff8f7a">
              <ellipse cx="-24" cy="-74" rx="7" ry="4.5" />
              <ellipse cx="24" cy="-74" rx="7" ry="4.5" />
            </g>
            {(['L', 'R'] as const).map((s) => (
              <g key={s} data-part={`eye${s}`}>
                <circle r="14.5" fill="#fff" stroke={LINE} strokeWidth="4" />
                <g clipPath={url('eye')}>
                  <g data-part="pupils">
                    <circle r="8.4" fill="#ffb02e" />
                    <circle r="5.8" fill="#141018" />
                    <circle cx="-2.2" cy="-2.6" r="2.3" fill="#fff" />
                  </g>
                  <g data-part="lids">
                    <rect x="-16" y="-14" width="32" height="14" fill="#2bb552" stroke={LINE} strokeWidth="3.4" />
                  </g>
                </g>
              </g>
            ))}
            <g data-part="beak">
              <path data-part="gullet" fill="#7a1631" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
              <ellipse data-part="tongue" rx="6.5" ry="8" fill="#ff7f8f" />
              <path data-part="lower" d="M-10-74C-9-61-4-57 0-57C4-57 9-61 10-74C5-69-5-69-10-74Z" fill="#d9771e" stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
              <g data-part="hook">
                <path d="M0-108C13-108 18-99 17-88C16-76 9-70 3-61C1-58-2-58-3-62C-7-71-16-76-17-88C-18-99-13-108 0-108Z" fill={url('beak')} stroke={LINE} strokeWidth="4.5" strokeLinejoin="round" />
                <path d="M-8-99C-5-103-1-104 3-103" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
                <path d="M-6-93v.5M6-93v.5" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </g>
      </>
    )
  },
}
