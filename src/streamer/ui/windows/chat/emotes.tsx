// Two units per pixel at chat size. Shared ink and round joins, with the top left catching the studio light.
// These are still drawings. Even a wall of them needs no rig, per-frame JS, filters or SVG ids.
import { memo } from 'react'
import type { ReactElement } from 'react'
import type { Raider } from '../../../content/happenings/script'
import { fillChannel } from '../../../identity/channel'
import { useChannel } from '../../../identity/record'
import { useYou } from '../../senses/you'
import './emotes.css'

const ink = '#201631'
const ice = '#58ddff'
const gold = '#ffda4b'
const shine = '#fff9e8'

// Chum. At this size the hood does the laughing itself.
const shark = (
  <>
    <path fill="#458cde" d="M13 14Q14 3 30 1Q26 6 28 13Z" />
    <path fill="#63c6ff" d="M22 8C7 8 2 18 3 27Q4 42 22 42Q41 42 41 25C41 14 33 8 22 8Z" />
    <path fill="#3382d7" stroke="none" d="M5 27Q25 44 39 20Q43 40 22 41Q7 41 5 27" />
    <path fill="none" stroke="#c3f7ff" strokeWidth="3" d="M10 16Q13 12 20 12" />
  </>
)
const laugh = (
  <>
    {shark}
    <path fill={shine} d="M8 24Q22 27 36 24C32 44 12 44 8 24Z" />
    <path fill={ink} stroke="none" d="M10 26L15 31L18 26L22 31L26 26L29 31L34 26Q31 38 22 38Q13 38 10 26" />
    <path fill="#ff648b" stroke="none" d="M15 35Q22 29 29 35Q22 40 15 35" />
    <path fill="none" strokeWidth="3.5" d="M10 16L17 20L10 21M34 16L27 20L34 21" />
    <g className="sm-emote-splash" fill={ice} strokeWidth="1.7">
      <path d="M11 20Q10 34 3 31Q-3 27 11 20ZM33 20Q34 34 41 31Q47 27 33 20Z" />
      <path stroke="white" d="M6 25L4 27M38 25L40 27" />
    </g>
  </>
)

// Miso's ears, fringe and headphones.
const miso = (
  <>
    <path fill="#ff95d7" d="M4 24L3 3Q3 0 6 2L15 8Q22 5 29 8L38 2Q41 0 41 3L40 24Z" />
    <path fill={shine} stroke="none" d="M6 6L12 10L6 16ZM38 6L32 10L38 16Z" />
    <path fill="#a64aca" d="M3 32C-1 0 45 0 41 32L40 40L29 37H15L4 40Z" />
    <path fill="#ffdec9" d="M5 25Q5 10 22 10Q39 10 39 25Q39 41 22 42Q5 41 5 25Z" />
    <path fill="#ff87d3" d="M5 23Q5 8 22 8Q37 8 39 21L31 15L30 17L26 14Q24 18 18 19L19 14Q12 15 5 23Z" />
    <path fill="none" stroke="#ffedef" strokeWidth="2.5" d="M12 14L15 12M19 11H22" />
    <path fill="#4bfff7" d="M1 24a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM37 24a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z" />
  </>
)
const scream = (
  <>
    {miso}
    <path fill={ink} d="M14 30Q22 27 30 30Q30 40 22 40Q14 40 14 30Z" />
    <path fill="#ff5b80" stroke="none" d="M16 36Q22 31 28 36Q22 43 16 36" />
    <path fill={shine} stroke="none" d="M16 30H28L26 33L24 31H20L18 33Z" />
    <path fill="#ffec47" strokeWidth="2" d="M14 16L16 21L21 23L16 25L14 30L12 25L7 23L12 21Z
      M30 16L32 21L37 23L32 25L30 30L28 25L23 23L28 21Z" />
  </>
)

// Gary's sprout and lumpy chin.
const gary = (
  <>
    <path fill="#8cde54" d="M21 14C16 10 9 13 9 4Q16 2 20 9Q22 0 32 2Q31 10 24 10L24 14Z" />
    <path fill="#efac58" d="M4 24C3 4 38 4 39 21C40 28 48 42 22 42C-2 42 3 31 4 24Z" />
    <path fill="#ca743f" stroke="none" d="M9 38Q36 40 38 22Q45 41 23 41Q14 41 9 38" />
    <path fill="none" stroke="#ffe294" strokeWidth="3" d="M9 20Q10 16 15 14" />
  </>
)
const cry = (
  <>
    {gary}
    <path fill="none" strokeWidth="3.2" d="M9 21Q14 21 18 17M35 21Q30 21 26 17" />
    <path fill="#3dc8ff" d="M8 26L16 25L14 40Q13 44 6 42Q2 41 5 37ZM36 26L28 25L30 40Q31 44 38 42Q42 41 39 37Z" />
    <path fill="none" className="sm-emote-stream" stroke="#ceffff" strokeWidth="3" d="M11 29L10 34M33 29L34 34" />
    <path fill="none" strokeWidth="3" d="M7 26L17 25M37 26L27 25" />
    <path fill="#591932" d="M16 36Q22 21 28 36Q22 34 16 36Z" />
    <path fill="#ff9b99" stroke="none" d="M19 34Q22 31 25 34Z" />
  </>
)

// Telly. The dials sit below the glass, even when the signal goes.
function telly(screen: string) {
  return (
    <>
      <path fill="none" stroke="#d7dfff" strokeWidth="3" d="M12 4L22 15L32 4" />
      <path fill="#ff497b" strokeWidth="2" d="M15 4a3 3 0 1 1-6 0a3 3 0 1 1 6 0M35 4a3 3 0 1 1-6 0a3 3 0 1 1 6 0" />
      <rect x="1.5" y="10" width="41" height="32" rx="7" fill="#ff903d" />
      <rect x="5" y="13" width="34" height="23" rx="5" fill={screen} />
      <path d="M8 39H17M32 39H33M37 39H37.5" strokeWidth="2" />
      <path d="M8 30V18Q8 16 12 16H16Z" stroke="none" fill="white" opacity=".15" />
    </>
  )
}
const sleep = (
  <g transform="translate(2 3) rotate(7 20 22) scale(.91)">
    {telly('#27245c')}
    <path stroke="#8085fc" strokeWidth="2" d="M10 19H12M16 16H19M21 22H23M28 19H32M9 30H12M15 32H17M29 31H33" />
    <path stroke="#d2e3ff" strokeWidth="3.5" fill="none" d="M10 24Q14 28 18 24M26 24Q30 28 34 24" />
    <ellipse cx="22" cy="31" rx="3" ry="2.5" fill="#b9c3ff" stroke="none" />
    <g className="sm-emote-bubble">
      <path fill="#78caff" stroke="#ebffff" d="M27 14C27 -2 36 -4 40 3Q44 13 27 14Z" />
      <path stroke="white" fill="none" d="M32 6L35 4" />
    </g>
  </g>
)
const angry = (
  <>
    {telly('#ee2949')}
    <path fill="white" strokeWidth="2" d="M8 16L20 22Q10 30 8 16ZM36 16L24 22Q34 30 36 16Z" />
    <path fill={ink} d="M15 21H16M28 21H29" />
    <path fill={shine} strokeWidth="2" d="M13 33L16 28L22 26L28 28L31 33Z" />
    <path fill={gold} strokeWidth="1.6" d="M4 17L1 8L6 10L4 2L13 12L8 11ZM40 17L43 8L38 10L40 2L31 12L36 11Z" />
  </>
)

// Sir Lagsalot, under the visor.
const knight = (
  <>
    <path fill="#ff4e45" d="M15 12C13 -1 37 -4 41 14Q35 9 30 11Q26 7 23 13Z" />
    <path stroke="#ffaa6a" fill="none" d="M20 7Q25 2 32 6" />
    <path fill="#98accb" d="M3 23C3 4 41 4 41 23V30Q41 43 22 43Q3 43 3 30Z" />
    <path fill="#ecf6ff" d="M2 20C4 4 40 4 42 20Q21 15 2 20Z" />
    <path d="M15 13L14 16M22 12V15M29 13L30 16" />
    <path fill="#ffbf92" d="M7 20Q22 16 37 20V30C37 43 7 43 7 30Z" />
  </>
)
const whiskers = (
  <>
    <path fill="#ef6b1c" d="M22 29C15 23 8 36 3 29Q3 42 22 34Q41 42 41 29C36 36 29 23 22 29Z" />
    <ellipse fill="#ff986d" cx="22" cy="29" rx="4" ry="3" strokeWidth="2" />
  </>
)
const sweat = (
  <>
    {knight}
    <path fill="white" strokeWidth="2" d="M8 27Q8 20 18 19Q22 30 8 27ZM36 27Q36 20 26 19Q22 30 36 27Z" />
    <path d="M15 24V25M29 24V25" strokeWidth="3" />
    <path fill="white" d="M15 38Q22 27 29 38Z" />
    <path fill="#ed6d1e" d="M22 29Q6 24 7 39Q14 38 22 32Q30 38 37 39Q38 24 22 29Z" />
    <g className="sm-emote-drip">
      <path fill={ice} strokeWidth="2" d="M36 11C40 18 48 27 37 29Q25 29 36 11Z" />
      <path stroke="white" d="M35 21L34 24" />
    </g>
  </>
)
const coin = (
  <g className="sm-emote-coin">
    <circle r="8.5" fill="#ffa42c" />
    <circle r="6" fill={gold} stroke="#fff6a2" strokeWidth="1.5" />
    <path fill="#db6b0c" stroke="none" d="M0 -5L3 0L0 5L-3 0Z" />
    <path stroke="white" strokeWidth="2" d="M-5 -3L-3 -5" />
  </g>
)
const money = (
  <>
    {telly('#007861')}
    <g transform="translate(13 20)">{coin}</g>
    <g transform="translate(31 20)">{coin}</g>
    <path fill="white" strokeWidth="1.8" d="M12 28Q22 31 32 28Q22 40 12 28Z" />
    <path fill="#fff68a" stroke="none" d="M5 1Q5 6 10 7Q5 8 5 13Q4 8 0 7Q4 6 5 1Z
      M38 0Q38 5 44 6Q38 7 38 12Q37 7 32 6Q37 5 38 0Z" />
  </>
)
const thumbs = (
  <>
    <g transform="translate(-1 0) scale(.86)">
      {shark}
      <ellipse fill={ink} cx="12" cy="22" rx="1.7" ry="3" />
      <path fill="none" strokeWidth="3.5" d="M27 18L22 22L27 23" />
      <path fill="white" d="M10 30Q16 31 26 26Q20 41 10 30Z" />
    </g>
    <path fill={shine} d="M22 28C31 24 28 13 32 13Q38 13 35 24L40 24Q45 24 41 34Q40 41 35 41L21 39Z" />
    <path fill="none" strokeWidth="2" d="M41 30H36M40 35H36" />
    <path fill="#459bff" d="M16 27L23 26L24 41L16 42Z" />
    <path stroke="#fff380" d="M32 8L34 3M38 13L42 10" />
  </>
)

// Big Tony. That sideways glance under the brim takes both eyes.
const cap = (
  <>
    <path fill="#b98352" d="M5 17C5 -2 39 -3 39 17Z" />
    <path fill="none" stroke="#ffcf85" strokeWidth="1.8" d="M8 11L34 6M16 5L19 13M25 4L28 13" />
    <path fill="#875737" d="M5 14Q21 10 39 14L42 18H3Z" />
  </>
)
const beak = (
  <>
    <path fill="#ff9620" d="M14 34Q22 28 30 34L22 42Z" />
    <path fill="#ffd964" strokeWidth="1.6" d="M14 34Q22 28 30 34L22 37Z" />
  </>
)
const sideEye = (
  <>
    <path fill="#c3cdfb" d="M7 13H37L42 22L39 24L43 30L38 31L39 36L32 35Q22 45 12 36L5 38V32L1 30L5 25L1 20Z" />
    {cap}
    <path fill="white" strokeWidth="2" d="M4 20H20.5Q21 32 12 32Q4 32 4 20ZM23.5 20H40Q40 32 32 32Q23 32 23.5 20Z" />
    <path strokeWidth="3.5" d="M3 20H21M23 20H41" />
    <circle cx="8.5" cy="25" r="3.6" stroke="none" />
    <circle cx="28" cy="25" r="3.6" stroke="none" />
    {beak}
  </>
)
const think = (
  <>
    {gary}
    <path fill="none" strokeWidth="3" d="M7 22L16 21M26 15Q31 12 35 16M12 32Q17 29 22 31" />
    <path strokeWidth="4.5" d="M14 24V25M30 21V23" />
    <path fill="#fff2ca" d="M35 26C38 23 42 26 40 30L32 40Q29 44 20 42L16 41Q10 38 15 36
      L26 36L24 31Q24 28 28 29L31 31Z" />
    <path stroke="#ad6530" strokeWidth="2" d="M18 40L25 39" />
  </>
)

const clap = (
  <>
    <g transform="translate(0 -1) scale(.78)">
      {gary}
      <path fill="none" strokeWidth="4" d="M8 24Q12 17 16 24M25 24Q29 17 33 24" />
      <path d="M14 30Q20 32 26 30Q20 40 14 30Z" />
    </g>
    <path stroke="#ffef77" strokeWidth="3" d="M26 12L28 7M32 13L36 9M37 17L42 16" />
    <path fill="#ffa847" d="M32 43L20 38Q16 33 20 27L29 17Q32 15 34 19Q39 17 39 22Q44 22 42 28L40 36Z" />
    <path fill="none" stroke="#bd5026" strokeWidth="2" d="M38 22L31 28M41 27L36 32" />
    <g transform="translate(-4 -1)">
      <g className="sm-emote-clap">
        <path fill="#ffe37a" d="M7 36L13 29L15 22Q16 19 19 22L19 26L26 19Q31 15 32 21Q36 21 36 26Q39 28 35 32
          L27 40Q24 43 16 40L13 43Z" />
        <path fill="none" stroke="#bd6626" strokeWidth="2" d="M31 22L25 28M35 26L29 32" />
      </g>
    </g>
  </>
)
const dance = (
  <>
    <g className="sm-emote-dance">
      <path stroke="#e0dfff" strokeWidth="4" fill="none" d="M14 25L5 26L3 19M28 23L33 30L40 24
        M16 32L9 39H6M24 32L31 39L33 38" />
      <path fill="#ecfaff" d="M14 33L16 21L26 23L28 34Z" />
      <path fill="#ff5376" d="M21 29L13 25L12 34L21 31L28 35L29 26Z" />
      <g transform="translate(3 3) rotate(-13 15 15) scale(.62)">
        {telly('#ba2276')}
        <path stroke="#fff883" fill="none" strokeWidth="4" d="M9 22L13 18L17 22M27 22L31 18L35 22M17 28Q22 34 27 28" />
      </g>
    </g>
    <path fill="#fcdf48" strokeWidth="1.5" d="M34 2L43 6L43 11L38 9V15C38 21 27 21 29 15Q30 12 34 12Z" />
  </>
)
const wave = (
  <>
    <g transform="translate(0 3) scale(.79)">
      {miso}
      <path fill="none" strokeWidth="4" d="M13 23V28M31 22L26 26L31 27M16 32Q22 39 28 32" />
    </g>
    <path fill="none" stroke="#ffabeb" strokeWidth="3" d="M33 15Q37 16 38 20M35 9Q41 11 42 15" />
    <g className="sm-emote-wave">
      <path fill="#fff5f8" d="M25 39Q20 32 21 29Q22 26 25 28L26 23Q27 19 31 21Q34 17 37 22Q42 22 42 28L41 34
        Q38 44 25 39Z" />
      <path fill="#ff70a4" stroke="none" d="M28 35Q32 26 36 35Q36 38 32 37Q27 38 28 35" />
      <path stroke="#ff70a4" strokeWidth="3.5" d="M29 26V27M34 24V25M38 27V28" />
    </g>
  </>
)
const salute = (
  <>
    {knight}
    <path strokeWidth="3.5" d="M13 23L18 24M31 23L26 24" />
    {whiskers}
    <path fill="#eef7ff" d="M3 20L16 14Q21 13 20 17L10 23L14 35L5 38L1 25Q0 21 3 20Z" />
    <path fill="#6f9acf" d="M3 32L14 28L18 40L7 42Z" />
    <path fill={gold} strokeWidth="1.8" d="M3 31L14 27L16 32L4 36Z" />
    <path fill="#fff88a" stroke="none" d="M6 2Q6 8 12 9Q6 9 6 16Q6 9 0 9Q6 8 6 2" />
  </>
)
const run = (
  <>
    <path className="sm-emote-trail" stroke="#c4f1ff" strokeWidth="4" d="M4 9H13M2 18H9M4 27H11" />
    <path fill="none" strokeWidth="9" d="M28 30L34 37L41 34M20 31L14 39L6 35" />
    <path fill="none" stroke="#ffc04a" strokeWidth="5" d="M28 30L34 37L41 34M20 31L14 39L6 35" />
    <path fill="#eb3f5c" d="M13 25Q14 36 26 35Q36 34 37 24Z" />
    <path fill="#c3cdfb" d="M12 20Q12 5 26 5Q40 6 39 20Q37 30 25 30Q12 30 12 20Z" />
    <path fill="#ffa02b" d="M36 17L44 22L35 27Z" />
    <circle fill="white" cx="31" cy="19" r="5.5" strokeWidth="2" />
    <circle cx="33" cy="19" r="2.2" stroke="none" />
    <path fill="#cf9560" d="M11 14Q12 1 27 1Q38 2 39 11L43 14L40 17Q26 11 12 18Z" />
    <path fill="none" stroke="#ffdd9c" strokeWidth="2" d="M17 9Q20 5 26 5" />
  </>
)

// Only the two channel words depend on a player setting.
const smile = (
  <>
    <path strokeWidth="4" d="M14 23V26M30 23V26" />
    <path fill="none" strokeWidth="3.5" d="M18 31Q22 36 26 31" />
  </>
)
const portraits: Record<string, ReactElement> = {
  miso: <>{miso}{smile}</>,
  gary: <>{gary}{smile}</>,
  chum: <>{shark}{smile}</>,
  lagsalot: <>{knight}{smile}{whiskers}</>,
  bigTony: sideEye,
  telly: (
    <>
      {telly('#115565')}
      <path fill="none" stroke="#83fff0" strokeWidth="4" d="M13 20V23M31 20V23M17 28Q22 34 27 28" />
    </>
  ),
}

// Two channels have no VTuber: a raccoon who is asleep, and a box.
const raccoon = (
  <>
    <path fill="#a396b2" d="M5 20L3 4Q4 1 8 3L15 8Q22 6 29 8L36 3Q40 1 41 4L39 20Q46 34 34 40Q22 45 10 40Q-2 34 5 20Z" />
    <path fill="#fff0de" stroke="none" d="M4 30Q14 32 22 24Q30 32 40 30Q38 41 22 42Q6 41 4 30Z" />
    <path fill="#4e415f" stroke="none" d="M4 24Q8 16 18 20Q20 28 13 31Q5 32 4 24ZM40 24Q36 16 26 20Q24 28 31 31Q39 32 40 24Z" />
    <path fill="#54cfff" d="M5 15Q22 8 39 15L38 21Q22 14 6 21Z" />
    <path fill="none" stroke="#fff" strokeWidth="3" d="M8 25Q12 28 16 25M28 25Q32 28 36 25" />
    <path strokeWidth="2" d="M18 31H26L22 35Z" />
  </>
)
const box = (
  <>
    <path fill="#c9d6df" d="M4 14L30 16V42L4 38Z" />
    <path fill="#757eaa" d="M30 16L40 11V35L30 42Z" />
    <path fill="#fffaff" d="M4 14L14 9L40 11L30 16Z" />
    <path fill="#10152e" strokeWidth="2" d="M8 20L26 21.5V34L8 32Z" />
    <path fill="none" stroke="#5affc2" strokeWidth="3" d="M11 24L15 27L11 30M18 30.5H23" />
  </>
)
/** The face of the channel somebody came from, before his name. */
export const Badge = memo(function Badge({ of }: { of: Raider }) {
  return (
    <svg className="sm-chat-from" viewBox="0 0 44 44" aria-hidden fill={ink} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      {of === 'slots' ? raccoon : of === 'code' ? box : portraits[of]}
    </svg>
  )
})

// EMOTES has a string index so the live view can look up arbitrary chat text. Keep its finite vocabulary
// here for type checking. emotes.test.ts checks the two sets of keys against each other.
export type EmoteWord =
  | 'LOL' | 'LO' | 'OMEGALUL' | 'LMAO' | 'PepeLaugh' | 'LUL'
  | 'OOOO' | 'BAND' | 'SOYSCREAM' | 'MAXWIN' | 'GAMBA' | 'PagMan' | 'POGGERS'
  | 'AURA' | 'EZ' | 'Clap' | 'WW' | 'W' | 'Banger' | 'GOTY' | 'Cinema'
  | 'dancin' | 'LETHIMCOOK' | 'clauding' | 'JARVIS'
  | '{chemote}W' | '{chemote}L' | '{chemote}LL' | 'waga' | 'aga' | 'agahi'
  | 'SAJ' | 'sadE' | 'Sadeg' | 'o7' | 'Aware' | 'Bedge' | 'Wokege' | 'Pointless' | 'Cooked' | 'ResidentSleeper'
  | 'HUH' | 'mhm' | 'hesRight' | 'Classic' | 'Clueless' | 'Copege' | 'Concerned' | 'modCheck' | 'Sus' | 'CAUGHT'
  | 'NAHH' | 'Degloved' | 'grek' | 'ADHD' | 'SCHIZO' | 'TWEAK' | 'HACKED' | 'Nerd' | 'Delusional' | 'WePaid'
  | 'PaceMan' | 'FASTER' | 'MONKA' | 'HECKLER' | 'Alarm'

// Give screen readers the reaction. The tooltip keeps the exact spelling a viewer would type.
const pictures = {
  laugh: { art: laugh, label: 'Chum laughing with tears' },
  scream: { art: scream, label: 'Miso screaming with joy' },
  cry: { art: cry, label: 'Gary crying' },
  sleep: { art: sleep, label: 'Telly asleep' },
  angry: { art: angry, label: 'Telly waking up angry' },
  sweat: { art: sweat, label: 'Sir Lagsalot sweating' },
  money: { art: money, label: 'Telly with coins for eyes' },
  thumbs: { art: thumbs, label: 'Chum giving a thumbs up' },
  clap: { art: clap, label: 'Gary clapping' },
  dance: { art: dance, label: 'Telly dancing' },
  sideEye: { art: sideEye, label: 'Big Tony giving the side eye' },
  think: { art: think, label: 'Gary thinking' },
  wave: { art: wave, label: 'Miso waving' },
  salute: { art: salute, label: 'Sir Lagsalot saluting' },
  run: { art: run, label: 'Big Tony running' },
}

export const EMOTE_PICTURES = {
  LOL: 'laugh', LO: 'laugh', OMEGALUL: 'laugh', LMAO: 'laugh', PepeLaugh: 'laugh', LUL: 'laugh', NAHH: 'laugh',
  OOOO: 'scream', SOYSCREAM: 'scream', PagMan: 'scream', POGGERS: 'scream',
  SAJ: 'cry', sadE: 'cry', Sadeg: 'cry', Pointless: 'cry', Cooked: 'cry', Degloved: 'cry',
  Bedge: 'sleep', ResidentSleeper: 'sleep',
  Wokege: 'angry', HECKLER: 'angry', Alarm: 'angry',
  MONKA: 'sweat', Aware: 'sweat', Concerned: 'sweat', TWEAK: 'sweat', HACKED: 'sweat', SCHIZO: 'sweat',
  GAMBA: 'money', MAXWIN: 'money', WePaid: 'money',
  W: 'thumbs', WW: 'thumbs', '{chemote}W': 'thumbs', EZ: 'thumbs', AURA: 'thumbs', LETHIMCOOK: 'thumbs',
  hesRight: 'thumbs', mhm: 'thumbs',
  Clap: 'clap', Cinema: 'clap', GOTY: 'clap', clauding: 'clap',
  dancin: 'dance', BAND: 'dance', Banger: 'dance', ADHD: 'dance',
  HUH: 'sideEye', Sus: 'sideEye', modCheck: 'sideEye', CAUGHT: 'sideEye', Copege: 'sideEye',
  Clueless: 'think', Classic: 'think', grek: 'think', Nerd: 'think', Delusional: 'think',
  waga: 'wave', aga: 'wave', agahi: 'wave',
  o7: 'salute', JARVIS: 'salute',
  FASTER: 'run', PaceMan: 'run',
  '{chemote}L': 'heart', '{chemote}LL': 'heart',
} as const satisfies Record<EmoteWord, keyof typeof pictures | 'heart'>

/** Check the original token, before fillChannel turns {chemote} into a name. */
export function isEmoteWord(word: string): word is EmoteWord {
  return Object.hasOwn(EMOTE_PICTURES, word)
}

// Chat shouts these to be read, and what is around them needs them: 'CAUGHT RED HANDED', or the ask GAMBA, whose reply is
// "gamba? who is gamba".
const SHOUTED: ReadonlySet<EmoteWord> = new Set<EmoteWord>([
  'FASTER', 'GOTY', 'GAMBA', 'JARVIS', 'HECKLER', 'CAUGHT', 'NAHH', 'HACKED', 'LETHIMCOOK',
])
/** The word stays a word, bold, with its face beside it. */
export const isShouted = (word: EmoteWord): boolean => SHOUTED.has(word)

function ChannelHeart() {
  const { vtuber } = useYou()
  return (
    <>
      <path fill="#f32460" stroke="#ff8eaa" strokeWidth="2" d="M22 42C-18 17 8 -9 22 9C36 -9 62 17 22 42Z" />
      <path fill="none" stroke="#ffecdd" strokeWidth="3" d="M6 14Q7 9 12 8" />
      <g transform="translate(9 8) scale(.59)" strokeWidth="3">
        {portraits[vtuber] ?? portraits.miso}
      </g>
    </>
  )
}

/** A line and a half high in a sentence; `alone`, in a line of nothing but emotes, twice that. */
export function Emote({ word, alone, size }: { word: EmoteWord; alone?: boolean; size?: number }) {
  const picture = EMOTE_PICTURES[word]
  const channel = useChannel()
  return (
    <svg
      className={alone ? 'sm-emote alone' : 'sm-emote'}
      role="img"
      aria-label={picture === 'heart' ? 'Channel heart' : pictures[picture].label}
      viewBox="0 0 44 44"
      style={size ? { width: size, height: size } : undefined}
      fill={ink}
      stroke={ink}
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <title>{fillChannel(word, channel)}</title>
      {picture === 'heart' ? <ChannelHeart /> : pictures[picture].art}
    </svg>
  )
}
