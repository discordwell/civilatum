import { useId } from 'react'

const ink = '#1e1622'
const hair = '#171321'
const skin = '#ffca9f'
const shade = '#db896f'
const gold = '#ffce67'
const lacquer = '#bc1835'
const knit = '#302937'

// (user, 2026-12-27) "Claire needs to be more obviously hot.": a magazine cover, fully dressed, with a tiny tank.
export function Claire() {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <GamesRoom />
      <path fill={hair} d="M176 97 Q187 45 234 54 Q311 35 334 110 L361 232 H146
        C118 170 177 175 176 97" />
      <Turtleneck />
      <Head />
      <Board />
      <Lean />
      <Pinch />
      <Pieces />
    </svg>
  )
}

function GamesRoom() {
  return (
    <g>
      <rect width="640" height="320" fill="#82444e" />
      <path fill="#483349" d="M640 54 L446 314 H640Z" />
      <path fill="#39283a" d="M0 69 H190 V314 H0Z" />
      <path stroke="#854957" strokeWidth="12" d="M0 69 H190 M0 189 H190 M184 63 V302 M0 294 H640" />
      <rect x="-9" y="101" width="47" height="82" rx="3" fill="#975345" />
      <rect x="41" y="87" width="37" height="96" rx="3" fill="#386064" />
      <path stroke="#86735a" strokeWidth="4" d="M0 166 H38 M41 100 H78 M41 170 H78" />
      <rect x="80" y="93" width="35" height="92" rx="3" fill="#946144" transform="rotate(-15 80 93)" />
      <rect x="-5" y="253" width="156" height="35" rx="3" fill="#503d61" />
      <rect x="-12" y="222" width="145" height="28" rx="3" fill="#855044" />
      <path fill="#285055" d="M599 232 Q542 225 536 170 Q588 172 599 232 M596 230 Q593 142 663 134 Q652 212 596 230" />
      <path fill="#416967" d="M587 178 Q538 144 565 96 Q607 130 587 178 M605 165 Q588 109 641 72 Q651 142 605 165" />
      <path stroke="#416967" strokeWidth="5" fill="none" d="M596 239 Q599 192 580 154 M596 236 Q592 183 616 138" />
      <path fill="#975045" d="M556 229 H644 L632 288 H569Z" />
      <path d="M0 10 Q124 80 253 23 Q446 96 640 6" fill="none" stroke="#382335" strokeWidth="3" />
      {[[22, 21], [79, 42], [140, 49], [379, 53], [447, 55], [517, 47], [587, 29]].map(([x, y]) => (
        <g key={x} fill="#ffd387">
          <circle cx={x} cy={y} r="16" opacity=".16" />
          <circle cx={x} cy={y} r="5.5" />
        </g>
      ))}
    </g>
  )
}

function Turtleneck() {
  return (
    <g fill={knit}>
      <path fill={shade} d="M229 124 H292 Q293 179 321 217 H236Z" />
      <path fill={skin} d="M265 177 Q284 165 295 150 Q300 176 315 202 L276 214Z" />
      <path d="M77 313 L94 257 Q103 226 144 223 Q205 222 246 204 L315 203
        Q351 216 410 223 Q457 230 466 258 L482 313Z" />
      <path fill={ink} d="M142 313 L167 247 L216 228 Q189 296 177 313Z M371 313 Q409 290 420 242 L460 313Z" />
      <path fill="#6a4650" d="M77 313 L94 257 Q103 226 144 223 L166 222 Q111 232 101 258Z" />
      <path fill={ink} d="M228 196 Q274 220 313 193 L326 229 Q291 263 200 222Z" />
      <path d="M228 194 Q274 213 313 189 L321 224 Q288 253 204 219Z" />
      <path stroke="#43384a" strokeWidth="2.5" fill="none"
        d="M252 207 v21 M262 207 v22 M272 207 v22 M282 205 l1 23 M292 204 l2 23 M302 200 l3 22 M311 196 l4 21" />
      <path fill="#514052" d="M240 198 Q278 212 313 189 L314 194 Q276 217 240 198 M321 214 Q307 233 251 233
        Q304 242 321 224" />
    </g>
  )
}

function Head() {
  return (
    <g transform="translate(252 104) rotate(-6)" fill={ink} strokeLinecap="round">
      <path fill={shade} d="M-56 0 C-76 -15 -71 23 -57 23 H57 C71 23 76 -15 56 0Z" />
      <path fill={shade} d="M-58 7 Q-67 -69 0 -69 Q67 -69 58 7 Q55 22 47 36 Q42 47 13 65 Q0 73 -13 65
        Q-39 49 -46 37 Q-55 21 -58 7" />
      <path fill={skin} d="M-58 6 Q-66 -68 -2 -68 Q48 -68 51 -10 Q52 12 38 23 L48 20
        Q43 44 10 65 Q1 71 -13 65 Q-39 49 -46 37 Q-55 21 -58 6" />
      <path fill="#ffe4b3" d="M-55 -29 Q-58 5 -43 19 L-49 17 Q-45 36 -29 52 Q-65 22 -55 -29" />
      <Waves />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <ellipse cx="62" cy="34" rx="8" ry="15" stroke={gold} strokeWidth="3.6" fill="none" />
          <path d="M55 40 Q57 50 63 49" fill="none" stroke="#fff3bd" strokeWidth="3.5" />
          <circle cx="62" cy="19" r="3.5" fill="#fff1b3" />
          <path transform={`translate(0 ${side * -1.2 - 1})`} d="M10 -13 Q10 -18 14 -18 L32 -23
            Q40 -25 49 -15 Q39 -21 33 -19 L14 -12 Q10 -11 10 -13" />
          <path fill={shade} d="M11 2 Q26 -18 43 -7 L37 1Z" />
          <path fill="#fff9ec" d="M11 6 Q24 -12 40 -1 Q29 12 11 6" />
          <path d="M17 -1 A7.1 7.1 0 1 0 31 -2 L24 -5Z" />
          <path d="M10 7 Q20 -10 35 -6 Q42 -4 49 -10 Q45 -3 39 0 Q34 5 28 6 L35 1 Q24 -6 10 7
            M36 -5 Q41 -7 42 -11 Q43 -6 40 -4" />
          <circle cx={24 - side * 2} cy=".3" r="2.2" fill="white" />
        </g>
      ))}
      <path fill={shade} d="M3 6 C2 17 14 21 5 24 Q1 26 -5 23 Q4 23 2 18Z" />
      <path fill="#ee3340" d="M-22 37 Q-10 37 0 38 L24 32 Q13 51 1 50 Q-10 51 -22 37" />
      <path fill={lacquer} d="M-22 37 C-12 39 -9 31 -1 35 C6 30 8 37 24 32 Q2 47 -22 37" />
      <path fill="#72172e" d="M-22 37 Q-13 39 -1 38 Q13 38 24 32 Q4 48 -22 37" />
      <path fill="#ff9e88" d="M-6 45 Q-1 44 5 44 Q0 48 -6 45" />
    </g>
  )
}

function Waves() {
  return (
    <g fill={hair}>
      <path d="M-34 -53 Q-52 -40 -56 7 Q-61 -9 -68 1 Q-68 55 -112 80
        C-81 34 -104 2 -79 -50 Q-62 -83 -36 -76 C-3 -106 65 -89 83 -52
        C106 -6 84 2 114 48 C145 95 91 110 124 148 Q153 183 95 207
        Q120 188 104 166 C107 195 59 182 73 207 C25 184 88 169 62 136
        C28 93 94 78 69 23 Q72 -14 57 3 Q53 -30 45 -34 Q2 -28 -34 -53" />
      <path d="M-34 -53 Q-10 -33 23 -31 Q-10 -27 -34 -53 M82 49 Q77 72 52 90 Q78 82 93 55" />
      <path fill="#3b2d43" d="M82 25 C127 90 44 97 85 141 C115 175 54 180 68 199
        C42 178 108 174 65 132 C31 96 111 77 82 25" />
      <path fill="#665169" d="M-29 -63 Q14 -94 70 -53 Q47 -65 26 -64 L37 -59 Q9 -66 -17 -54Z" />
      <path fill="#bf765c" d="M-36 -76 Q-62 -83 -79 -50 Q-91 -25 -90 9 Q-77 -59 -36 -76" />
      <path fill="#9497d5" d="M31 -85 Q90 -74 95 -16 C96 44 144 53 113 103
        C124 62 88 51 87 11 Q91 -57 31 -85 M124 148 Q153 183 95 207 Q126 183 124 148" />
    </g>
  )
}

function Lean() {
  return (
    <g>
      <path fill={shade} d="M192 190 L214 160 Q221 150 229 160 L247 169 L275 174
        Q294 181 277 189 Q290 202 262 204 L214 200Z" />
      <path fill={skin} d="M151 239 L194 183 Q200 172 215 170 L243 169 L274 173
        C287 175 284 187 273 185 L243 181 L269 187 C283 190 277 202 266 199 L237 192 L259 200
        C272 205 266 215 254 211 L226 202 L243 210 C253 215 246 224 236 220 L213 212 Q204 213 193 262Z" />
      <path fill={shade} d="M230 169 Q243 166 266 172 L276 174 Q253 178 230 169
        M214 180 Q237 177 273 185 L243 182 M211 190 Q237 188 265 199 L232 194 M205 198 L226 201 L242 211Z" />
      <path stroke={lacquer} strokeWidth="6" strokeLinecap="round"
        d="M271 179 l6 1 M266 193 l6 2 M255 205 l6 2 M237 215 l5 2" />
      <g transform="translate(182 229) rotate(34)">
        <path stroke="#c88738" strokeWidth="8" d="M-21 0 H21" />
        <path stroke={gold} strokeWidth="5" d="M-21 -1 H19" />
        <circle r="11" fill={gold} />
        <circle r="8" fill="#fff2bc" />
        <path stroke={ink} strokeWidth="1.8" fill="none" d="M-5 -2 L0 0 V-6" />
      </g>
      <path fill={ink} d="M153 221 Q173 240 202 250 L171 324 Q156 357 120 344 Q80 331 98 299Z" />
      <path fill={knit} d="M153 221 Q173 240 202 250 L163 319 Q147 346 117 336 Q83 325 98 299Z" />
      <path fill="#654657" d="M153 221 L159 226 Q96 305 97 323 Q87 312 98 299Z" />
      <path fill={ink} d="M143 236 Q156 254 196 266 Q164 266 143 236" />
    </g>
  )
}

function Pinch() {
  return (
    <g transform="translate(439 133)" color="#b9bd63">
      <path fill={shade} d="M-4 21 L26 26 Q53 22 38 -13 L54 -22 L79 9 Q87 21 69 42
        Q53 60 47 102 L7 96 L18 60 Q24 40 -4 32Z" />
      <Tank />
      <path fill={skin} d="M6 94 L17 58 Q20 40 -2 34 C-21 31 -16 13 -5 15 Q9 13 24 26
        Q41 37 41 19 L42 -12 L23 -25 L3 -15 C-9 -11 -16 -22 -5 -29 L18 -41
        Q25 -45 33 -40 L59 -23 L57 28 Q53 47 60 53 L45 102Z" />
      <path fill={shade} d="M42 -16 L52 -13 L74 14 L53 45 Q44 49 39 33 Q30 28 33 14 Q25 10 29 2Z" />
      <path fill={skin} d="M48 -21 Q55 -27 64 -20 Q72 -14 66 -9 L48 10 Q33 17 35 4Z
        M63 -5 Q75 -16 78 2 L55 26 Q40 33 41 21Z M74 9 Q89 6 81 24 L64 41 Q49 47 52 34Z" />
      <path stroke={lacquer} strokeWidth="6" strokeLinecap="round"
        d="M-2 -24 l6 -3 M-8 24 l6 2 M41 5 l4 -5 M47 21 l5 -6 M58 36 l5 -5" />
      <path fill={ink} d="M0 76 Q27 77 56 88 L59 173 Q56 215 12 211 Q-33 209 -28 172Z" />
      <path fill={knit} d="M0 76 Q27 77 56 88 L59 173 Q56 201 23 203 Q-15 205 -17 179Z" />
      <path fill={ink} d="M-3 92 Q20 94 57 106 Q36 91 -3 92" />
    </g>
  )
}

function Tank() {
  return (
    <g>
      <rect x="-25" y="3" width="51" height="14" rx="7" fill={ink} />
      {[-18, -6, 6, 18].map(x => <circle key={x} cx={x} cy="10" r="4" fill="#b4ae67" />)}
      <path d="M-31 5 L-22 -5 H23 L30 5Z" fill="#50684c" />
      <path d="M-49 -11 H-6 V-6 H-49Z M-20 -4 L-13 -16 H11 L18 -4Z M-52 -13 H-44 V-4 H-52Z" fill="currentColor" />
      <path d="M-3 -16 V-4" stroke={gold} strokeWidth="5" />
    </g>
  )
}

function Board() {
  const board = useId()
  const terrain = ['#b9ac65', '#788553', '#d9a45f', '#9e9c57', '#5a815a']
  return (
    <g>
      <rect y="312" width="640" height="88" fill="#914d40" />
      <clipPath id={board}>
        <path d="M49 322 H585 L674 400 H-24Z" />
      </clipPath>
      <g clipPath={`url(#${board})`}>
        <rect y="322" width="640" height="80" fill="#eac889" />
        {[0, 1, 2, 3].map(row => (
          <g key={row} transform={`translate(${row % 2 * 36} ${332 + row * 24})`}>
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d={`M${i * 72} -15 l35 8 v14 l-35 8 -35 -8 v-14Z`}
                fill={terrain[(i * i + 2 * row + i + 1) % terrain.length]} />
            ))}
          </g>
        ))}
        <path d="M91 316 C93 366 242 346 234 379 Q232 394 315 410" stroke="#659fb1" strokeWidth="13" fill="none" />
      </g>
      <g fill={ink} opacity=".26">
        <ellipse cx="140" cy="340" rx="51" ry="12" />
        <ellipse cx="455" cy="337" rx="53" ry="12" />
        <ellipse cx="579" cy="361" rx="26" ry="6" />
      </g>
    </g>
  )
}

function Pieces() {
  return (
    <g>
      <g transform="translate(575 348) scale(.84)" color="#637543"><Tank /></g>
      {[[55, 355], [216, 373], [509, 372]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${x < 300 ? 1 : -1} 1)`} fill={ink}>
          <ellipse rx="21" ry="6" />
          <path d="M-10 0 L-6 -22 H6 L10 0 H3 L0 -12 L-3 0Z" />
          <circle cy="-38" r="8" fill="#d28c5a" />
          <path d="M-12 -37 Q-9 -56 9 -45 L12 -37Z M-13 -16 L-9 -32 H9 L12 -16Z"
            fill={x < 300 ? '#365984' : '#536d44'} />
          <path d="M-9 -16 L20 -35" stroke={ink} strokeWidth="5" />
          <path stroke="#d28c5a" strokeWidth="6" strokeLinecap="round" d="M-6 -18 h1 M9 -28 h1" />
        </g>
      ))}
      {[0, 1].map(i => (
        <g key={i} transform={`translate(${322 + i * 46} ${363 - i * 10}) rotate(${i ? 13 : -15})`}>
          <ellipse cx="1" cy="16" rx="21" ry="7" fill={ink} opacity=".26" />
          <rect x="-16" y="-10" width="32" height="29" rx="5" fill="#9d3131" />
          <rect x="-16" y="-15" width="32" height="25" rx="5" fill="#df463a" />
          <path d={i ? 'M-7 -8 h.1 M7 3 h.1' : 'M-7 -8 h.1 M7 -8 h.1 M-7 3 h.1 M7 3 h.1'}
            stroke="#fff6ce" strokeWidth="6" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
