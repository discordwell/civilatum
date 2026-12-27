import { useId } from 'react'

const ink = '#1e1622'
const hair = '#3a2020'
const chestnut = '#72382a'
const skin = '#ffd0ab'
const shade = '#e78868'
const sun = '#ffebbc'
const gold = '#ffc654'
const knit = '#f8b5af'

// (user, 2026-12-27) "Claire should be more instagram hot not like magazine cover hot": a selfie in late sun, fully dressed.
export function Claire() {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Room />
      <path fill={hair} d="M150 47 Q152 186 83 198 Q106 255 189 263 L377 286
        C426 223 357 200 365 130 Q395 51 303 37Z" />
      <Sweater />
      <Board />
      <path fill={knit} d="M176 220 Q126 195 82 242 L-50 338 V430 H107 Q134 347 174 288Z" />
      <path fill="#ffe1c6" d="M158 214 Q111 232 92 268 L-8 352 V307 L82 242 Q119 204 158 214" />
      <path fill="#dd8385" d="M75 415 Q110 354 93 330 L113 348 Q117 306 179 238 L186 287 Q136 347 109 415Z" />
      <g fill="none" stroke="#ffcec0" strokeWidth="3">
        <path d="M-16 390 Q28 321 106 262 M7 420 Q54 336 116 283 M53 420 Q77 344 122 299" />
      </g>
      <Pinch />
      <g transform="translate(254 110) rotate(14) scale(1.05)">
        <Face />
        <Blowout />
      </g>
    </svg>
  )
}

function Room() {
  const light = useId()
  return (
    <g>
      <linearGradient id={light} x2="1" y2=".25">
        <stop stopColor="#fff8cd" />
        <stop offset=".73" stopColor="#eba287" />
      </linearGradient>
      <rect width="640" height="360" fill={`url(#${light})`} />
      <path fill="#fffdf0" d="M0 0 H89 V177 H0Z M101 0 H153 V177 H101Z" />
      <path fill="#fff3c2" opacity=".38" d="M0 65 L527 8 V81 L0 196Z" />
      <g transform="translate(522 -26) rotate(3)">
        <path fill="#dda38a" d="M0 0 H180 V313 H0Z" />
        <rect x="12" y="48" width="145" height="33" rx="4" fill="#f5c574" />
        <rect x="21" y="82" width="151" height="42" rx="5" fill="#8eb9a2" />
        <path fill="#c4d4af" d="M40 124 l34 -32 14 17 20 -21 33 36Z" />
        <rect x="21" y="155" width="38" height="110" rx="4" fill="#c8ce9a" />
        <rect x="60" y="149" width="32" height="116" rx="4" fill="#f3937b" />
        <rect x="94" y="160" width="39" height="105" rx="4" transform="rotate(11 94 265)" fill="#85adac" />
        <path stroke="#ffe1ac" strokeWidth="5" d="M23 170 H57 M62 246 H90 M30 60 H93 M64 162 H89" />
        <path stroke="#ffdfba" strokeWidth="14" d="M0 0 V315 M-13 131 H180 M-13 272 H180" />
      </g>
      <path fill="#adc789" d="M59 229 Q-8 185 -9 90 Q50 115 59 229 M54 212 Q24 128 72 83 Q88 125 54 212" />
      <path fill="#77a389" d="M67 252 Q-18 249 -32 173 Q35 165 67 252 M48 242 Q30 148 111 118 Q110 211 48 242" />
      <path fill="#e39573" d="M12 234 H120 L102 310 H29Z" />
      <path d="M-5 16 Q96 131 266 8 Q422 124 652 0" stroke="#da9776" strokeWidth="2.4" fill="none" />
      {[[24, 43], [80, 69], [142, 69], [407, 64], [462, 63], [519, 53], [574, 36], [627, 12]].map(([x, y]) => (
        <g key={x} fill="#fffde4">
          <circle cx={x} cy={y} r="16" opacity=".33" />
          <circle cx={x} cy={y} r="8" fill="#ffcc66" opacity=".66" />
          <circle cx={x} cy={y} r="5.5" />
        </g>
      ))}
    </g>
  )
}

function Sweater() {
  return (
    <g>
      <path fill={shade} d="M206 157 L285 159 Q277 225 311 246 L240 288 L193 240 Q223 215 206 157" />
      <path fill={skin} d="M283 182 Q260 222 212 231 Q234 260 279 270 L304 237 Q276 216 283 182" />
      <path fill={knit} d="M79 333 L112 226 L207 226 Q236 279 302 240 L366 259 Q433 262 466 340Z" />
      <path fill="#d97b79" d="M110 228 L207 226 Q234 275 302 240 L369 257 L400 330 H328 L310 262
        Q235 312 197 247 L209 331 H99Z" />
      <path fill="#ffd9c5" d="M206 222 Q239 271 300 233 L310 250 Q239 297 193 238Z" />
      <g stroke="#ed9993" strokeWidth="3" fill="none">
        <path d="M214 230 l-9 11 M222 238 l-9 12 M231 244 l-7 14 M241 249 l-6 15 M252 251 l-3 17
          M263 251 v18 M274 249 l3 18 M285 246 l6 17 M295 241 l7 16" />
        {[215, 232, 249, 266, 283, 300, 317].map(x => <path key={x} d={`M${x} 278 l-6 61`} />)}
      </g>
      <path stroke="#b96846" strokeWidth="4" fill="none" d="M185 236 Q241 330 321 242 M178 237 Q206 288 252 301
        Q301 289 329 243" />
      <path stroke={gold} strokeWidth="2.6" fill="none" d="M185 235 Q241 329 321 241 M178 236 Q206 287 252 300
        Q301 288 329 242" />
      <circle cx="252" cy="301" r="7" fill={gold} />
      <path fill="#fff8cd" d="M252 294 l2 5 4 2 -4 1 -2 5 -2 -5 -4 -1 4 -2Z" />
    </g>
  )
}

function Face() {
  return (
    <g>
      <path fill={shade} d="M-76 -1 C-108 -30 -103 34 -79 30 L76 32 C102 38 113 -29 75 -2Z" />
      <path fill="#b75845" d="M82 10 Q99 -11 94 11 Q90 5 84 21Z M-85 8 Q-96 -9 -94 8 Q-90 6 -86 16Z" />
      <path fill={shade} d="M-82 -9 Q-83 -99 -5 -99 Q85 -99 82 -6 Q81 26 65 51 C57 67 25 89 7 96
        Q-6 100 -20 94 C-41 83 -63 61 -68 49 Q-81 30 -82 -9" />
      <path fill={skin} d="M-82 -9 Q-83 -98 -7 -98 Q78 -95 73 -8 Q74 24 56 38 L61 36
        Q56 63 5 95 Q-7 99 -20 94 C-41 83 -63 61 -68 49 Q-81 30 -82 -9" />
      <path fill={sun} d="M-75 -44 Q-74 14 -48 41 L-61 39 Q-54 65 -29 87 Q-94 40 -75 -44" />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <ellipse cx="86" cy="41" rx="9" ry="13" stroke={gold} strokeWidth="5" fill="none" />
          <path d="M78 46 Q81 55 88 54" stroke="#fff5c7" strokeWidth="3.5" fill="none" />
          <circle cx="85" cy="28" r="3.7" fill="#fff0a9" />
          <path fill="#ffaa8f" d="M18 25 C25 20 55 10 66 16 C72 29 38 39 18 25" />
          <path fill="#fff2cb" d="M34 22 Q44 15 55 17 Q46 22 34 22 M58 16 l4 1 -4 2Z" />
          <g transform={`translate(${36 - 4 * side} -1)`}>
            <path fill="#6d4030" transform={`translate(0 ${side * -1.6})`} d="M-20 -24 L-22 -30 L-19 -28 L-20 -31
              Q-15 -27 -1 -31 Q16 -35 28 -21 Q16 -29 5 -27 Q-11 -23 -20 -24" />
            <path fill="#e88e68" d="M-21 5 Q-5 -26 22 -11 Q-3 -20 -21 5 M-13 12 Q3 15 15 7 Q6 17 -13 12" />
            <path fill="#fffcf2" d="M-21 6 Q-6 -22 20 -4 Q15 11 -21 6" />
            <path fill={ink} d="M-12 -8 C-15 13 15 13 11 -10Z" />
            <path fill="#985635" d="M-10 -2 Q-1 6 9 -2 Q0 13 -10 -2" />
            <path fill="#42211f" d="M-22 7 Q-10 -17 11 -12 Q24 -7 31 -15 Q27 -4 17 -2 Q-5 -20 -22 7
              M8 -11 Q14 -12 14 -18 Q17 -13 14 -10 M14 -9 Q21 -12 21 -17 Q23 -12 19 -8 M8 6 Q16 3 20 -5 Q22 3 8 6" />
            <circle cx={-1 - side * 3} cy="-4" r="3.8" fill="white" />
            <circle cx={side * 4} cy="1.5" r="1.7" fill="#ffe9b9" />
          </g>
        </g>
      ))}
      <circle cx="52" cy="10" r="1.9" fill="#8c4a3d" />
      <path fill={shade} d="M0 12 C0 18 10 23 2 27 Q-6 32 -16 25 Q-1 29 -1 21Z" />
      <path fill="#fff4cd" d="M-12 20 q5 -4 8 0 q-5 5 -8 0" />
      <path fill="#f6586b" d="M-36 45 C-20 51 -18 39 -6 44 C6 38 12 48 27 38 C11 76 -22 80 -36 45" />
      <path fill="#d03850" d="M-36 45 C-20 51 -18 39 -6 44 C6 38 12 48 27 38 Q-4 67 -36 45" />
      <path fill="#862633" d="M-36 45 Q-7 57 27 38 C10 66 -17 71 -36 45" />
      <path fill="#fffef3" d="M-31 47 Q-3 56 22 41 Q16 54 -3 57 Q-22 58 -31 47" />
      <path fill="#ffd1c1" d="M-15 64 q7 1 14 -1 q-4 6 -14 1 M2 62 l5 -2 q-1 4 -5 2" />
      <path fill={shade} d="M27 35 q6 1 5 7Z" />
    </g>
  )
}

function Blowout() {
  return (
    <g fill={hair}>
      <path d="M5 -110 C-41 -143 -125 -104 -122 -33 C-117 42 -212 54 -147 134
        Q-122 165 -155 184 C-108 184 -114 139 -129 117 C-91 149 -151 200 -69 220
        C-116 186 -69 173 -79 136 Q-64 172 -39 172 C-74 146 -13 126 -68 82 Q-96 60 -96 16
        Q-104 -27 -81 -5 C-67 -53 -17 -35 -3 -77 C18 -58 65 -52 76 5 Q91 -19 99 5
        C116 61 39 74 77 130 C89 151 68 160 101 174 C80 152 140 155 111 113
        Q152 147 117 167 C215 131 112 92 126 49 C142 -5 138 -134 5 -110" />
      <path fill={chestnut} d="M-2 -104 Q-55 -128 -99 -79 C-118 -56 -104 -22 -133 19
        Q-104 -3 -97 -38 L-101 -20 C-84 -68 -26 -39 -2 -104 M13 -98 Q90 -137 126 -26
        Q103 -70 60 -72 L76 -62 Q30 -67 13 -98" />
      <path fill={chestnut} d="M-106 4 C-113 74 -44 62 -54 133 C-59 99 -150 96 -106 4
        M-152 67 C-157 121 -35 110 -102 186 C-81 134 -165 124 -152 67
        M111 16 C117 69 64 83 93 129 Q105 147 96 160 C137 125 72 117 111 16
        M132 25 C101 96 207 132 134 158 C180 122 82 110 132 25" />
      <path fill="#bd673e" d="M-24 -102 Q-96 -109 -110 -39 Q-86 -73 -50 -77 L-63 -83 Q-39 -84 -24 -102
        M-111 52 C-104 90 -41 96 -54 151 Q-35 117 -65 89 L-65 96Z M80 73 C47 125 119 117 89 168
        C99 132 39 130 80 73 M117 74 Q110 110 158 129 Q123 95 117 74
        M36 -91 Q73 -106 105 -66 Q92 -81 74 -81 L79 -85Z" />
      <path fill="#ffbb6a" d="M-10 -117 Q-122 -124 -122 -33 Q-109 -77 -54 -101 L-62 -106Z
        M-121 -13 C-127 46 -228 80 -139 149 C-210 80 -124 68 -121 -13 M-151 68 Q-133 102 -106 115 Q-149 106 -151 68
        M-113 147 C-111 169 -150 201 -69 220 C-130 191 -101 175 -113 147" />
      <path d="M0 -91 C-22 -32 -98 -73 -67 28 C-80 -55 -14 -17 0 -91 M-1 -89 Q-7 -32 -51 -35 Q-6 -43 -1 -89
        M8 -78 Q73 -46 65 17 Q81 -36 34 -68 M-79 52 C-90 95 -18 103 -42 161 C-9 100 -81 89 -79 52
        M97 45 C92 62 27 96 77 145 Q47 104 97 45 M134 70 C159 118 210 103 154 158 Q190 124 134 70" />
      <path fill={chestnut} d="M-32 -69 C-99 -52 -89 1 -56 37 C-83 -16 -72 -49 -32 -69
        M43 -66 Q64 -34 64 2 Q72 -42 43 -66" />
    </g>
  )
}

function Pinch() {
  return (
    <g transform="translate(468 151) rotate(5)">
      <path fill="#d17774" d="M-124 108 Q-63 90 -18 133 L12 222 Q-53 221 -87 152Z" />
      <path fill={shade} d="M-6 15 L29 23 Q43 17 38 -10 L57 -27 L98 16 Q100 34 78 53 Q66 65 65 106
        L7 91 Q32 48 -4 36Z" />
      <Tank />
      <path fill={skin} d="M7 93 Q28 57 2 39 L-9 32 C-24 23 -18 10 -5 13 Q13 14 28 28 Q35 34 41 21
        L47 -8 L22 -28 L-1 -16 C-15 -9 -23 -23 -10 -32 L15 -48 Q24 -53 34 -46 L68 -22 L65 53
        Q54 62 57 104Z" />
      <path fill={sun} d="M-16 -20 Q-19 -25 -10 -32 L15 -48 Q24 -53 34 -46 Q24 -49 16 -42Z
        M-8 32 Q11 41 18 56 Q21 68 9 87 L17 86 Q39 53 -8 32" />
      <path fill={shade} d="M60 -24 L92 26 L60 65 Q45 58 52 45 Q35 46 39 27 Q25 24 33 8 L44 -10Z" />
      <path fill={skin} d="M54 -24 C62 -37 79 -26 71 -13 L48 14 C37 25 28 14 35 4Z
        M71 -8 C80 -19 94 -6 86 4 L56 35 C45 45 33 34 44 22Z M85 10 C96 0 107 13 99 22
        L74 46 C64 57 51 47 60 36Z" />
      <g fill="#ee858e" stroke="#ffd1cc" strokeWidth="1.5">
        <path d="M-22 -14 Q-17 -23 -10 -24 Q-3 -23 -7 -17 Q-11 -13 -22 -14Z
          M-22 15 Q-11 12 -5 18 Q-2 24 -10 24 Q-18 23 -22 15Z" />
        {[[32, 16], [40, 36], [57, 49]].map(([x, y]) => (
          <path key={x} transform={`translate(${x} ${y})`} d="M0 0 Q1 -10 7 -14 Q16 -16 13 -8 Q9 -2 0 0" />
        ))}
      </g>
      <path fill={knit} d="M3 79 Q40 81 75 94 L63 179 Q58 231 8 223 Q-51 218 -31 161Z" />
      <path fill="#d17774" d="M75 94 L63 179 Q58 231 8 223 Q-50 219 -34 172 Q-24 206 6 206 Q59 215 75 94
        M-9 107 Q34 112 70 129 Q46 107 -9 107" />
      <path stroke="#e99490" strokeWidth="4" d="M9 85 l-8 17 M21 87 l-6 17 M34 89 l-5 18 M47 92 l-4 18
        M59 96 l-3 19 M8 123 l-13 51 M27 128 l-9 55 M45 134 l-6 41" />
      <path fill="#ffe2c3" d="M3 79 Q33 80 55 88 L11 86 Q-23 170 -34 187 Q-38 179 -31 161Z" />
    </g>
  )
}

function Tank() {
  return (
    <g>
      <rect x="-31" width="62" height="19" rx="9.5" fill={ink} />
      {[-22, -7, 8, 23].map(x => <circle key={x} cx={x} cy="10" r="5.5" fill="#a6b378" />)}
      <path fill="#426150" d="M-37 5 L-26 -6 H26 L37 5Z M-24 -5 L-16 -19 H11 L20 -5Z" />
      <path fill="#92ac64" d="M-37 3 L-27 -7 H8 L2 3Z M-24 -6 L-16 -19 H3 L-1 -6Z M-60 -15 H-12 V-9 H-60Z" />
      <path fill="#faba48" d="M-9 -19 H-3 V-7 H-9Z M17 -6 H23 L30 3 H24Z" />
      <path fill="#557951" d="M-64 -18 H-53 V-7 H-64Z" />
      <path stroke="#d7df8b" strokeWidth="3" d="M-62 -16 H-53 M-16 -18 H-9 M-27 -5 H-6" />
    </g>
  )
}

function Board() {
  const terrain = ['#afbc72', '#729d69', '#ecb86c', '#ced184', '#82b385']
  return (
    <g transform="translate(0 299) rotate(3)">
      <rect width="660" height="128" fill="#cb8054" />
      <rect y="10" width="660" height="118" fill="#ffe0a1" />
      {[0, 1, 2, 3, 4].map(row => (
        <g key={row} transform={`translate(${row % 2 * 36} ${26 + row * 25})`}>
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${i * 72} -15 l35 8 v14 l-35 8 -35 -8 v-14Z`}
              fill={terrain[(i * i + 2 * row + i + 1) % terrain.length]} />
          ))}
        </g>
      ))}
      <path d="M226 10 C222 50 347 34 375 71 Q400 98 522 99" stroke="#66afbd" strokeWidth="14" fill="none" />
      <ellipse cx="457" cy="47" rx="71" ry="17" fill="#683f29" opacity=".3" />
      <g transform="translate(609 38) scale(.7)"><Tank /></g>
      {[[190, 65], [359, 56], [546, 55]].map(([x, y]) => (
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
        <g key={i} transform={`translate(${251 + i * 46} ${53 - i * 14}) rotate(${i ? 13 : -19})`}>
          <ellipse cx="1" cy="16" rx="21" ry="7" fill={ink} opacity=".26" />
          <rect x="-16" y="-10" width="32" height="29" rx="5" fill="#ae3528" />
          <rect x="-16" y="-15" width="32" height="25" rx="5" fill="#f74b37" />
          <path d={i ? 'M-7 -8 h.1 M7 3 h.1' : 'M-7 -8 h.1 M7 -8 h.1 M-7 3 h.1 M7 3 h.1'}
            stroke="#fff6ce" strokeWidth="6" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
