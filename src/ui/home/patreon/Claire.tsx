import { useId } from 'react'

const ink = '#1e1622'
const hair = '#30202b'
const skin = '#f9c39c'
const shade = '#d98e70'
const wool = '#fff3d9'
const rib = '#e8d2ae'

export function Claire() {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <GamesRoom />
      <path fill={ink} d="M172 116 Q168 22 276 23 Q372 15 374 128 C372 192 421 221 390 271 L140 259Z" />
      <path fill={shade} d="M230 178 H300 L308 245 H221Z" />
      <path fill={skin} d="M227 199 Q263 232 302 195 L307 239 H222Z" />
      <g fill={wool}>
        <path d="M93 336 Q98 243 175 231 L213 219 Q261 244 315 219 C401 222 426 255 464 333Z" />
        <path fill={rib} d="M205 237 L214 213 Q255 237 313 213 L319 237 Q265 266 205 237" />
        <path d="M213 211 Q257 234 313 211 L317 230 Q261 258 205 230Z" />
        <g stroke={rib} strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M224 218 l-3 13 M237 222 l-2 13 M250 224 v13 M263 225 v13 M276 224 l1 13
                   M289 222 l2 13 M302 218 l3 13" />
          {[247, 281, 315].map(x => (
            <path key={x} d={`M${x} 261 l7 7 7 -7 m-14 15 l7 7 7 -7 m-14 15 l7 7 7 -7`} />
          ))}
        </g>
        <path fill={rib} d="M344 331 Q378 299 373 266 Q397 293 408 276 L452 331Z" />
      </g>
      <Head />
      <Board />
      <Sleeves />
      <Pinch />
      <Pieces />
    </svg>
  )
}

function Head() {
  return (
    <g transform="translate(273 122) rotate(5)" fill={ink} strokeLinecap="round">
      <path fill={skin} d="M-76 -13 Q-79 -85 0 -85 Q78 -85 76 -13 C76 40 34 88 0 88 S-76 40 -76 -13" />
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <ellipse cx="76" cy="10" rx="10" ry="16" fill={shade} />
          <ellipse cx="76" cy="33" rx="6" ry="9" fill="none" stroke="#ffd36c" strokeWidth="4" />
          <circle cx="76" cy="24" r="4" fill="#fff0b4" />
          <ellipse cx="49" cy="29" rx="16" ry="8" fill="#ee7975" opacity=".41" />
          <path transform={`translate(0 ${side * 1.5})`} d="M14 -21 Q35 -32 51 -16 Q36 -25 18 -16 Q13 -15 14 -21" />
          <path fill="#fff9ed" d="M17 7 Q30 -12 47 2 Q41 17 17 7" />
          <path d="M16 8 Q25 -9 40 -5 Q46 -3 52 -7 Q50 1 43 1 Q30 -5 16 8" />
          <ellipse cx="32" cy="3" rx="8.7" ry="9" />
          <circle cx={32 - 2.5 * side} cy="1" r="2.8" fill="white" />
        </g>
      ))}
      <path d="M2 12 Q-7 30 3 30" stroke={shade} strokeWidth="4.5" fill="none" />
      <path fill="#d55453" d="M-31 37 Q-15 43 0 41 Q13 42 31 34 C20 74 -18 71 -31 37" />
      <path fill="#792637" d="M-28 39 Q0 49 28 37 C19 65 -16 66 -28 39" />
      <path fill="#fffaf0" d="M-24 40 Q0 48 24 38 C13 54 -14 55 -24 40" />
      <path fill={hair} d="M16 -67 Q62 -59 73 4 C76 -18 106 -19 102 40
        C113 -65 74 -111 10 -100 C-48 -116 -108 -81 -101 14 C-96 94 -148 116 -104 183
        Q-99 191 -103 202 Q-75 185 -89 150 C-65 173 -81 194 -70 210
        C-79 172 -41 167 -69 98 Q-90 75 -85 22 C-92 -41 -19 -33 16 -67" />
      <path fill={hair} d="M-12 -61 C-50 -41 -73 -25 -62 17 Q-84 -25 -59 -47Z" />
      <path fill={hair} d="M99 -25 C120 43 77 67 95 117 Q113 155 88 179 C136 153 115 110 121 84 Q132 114 126 132
        C155 100 109 70 104 25Z" />
      <path fill="#503340" d="M11 -88 Q-61 -96 -86 -29 Q-62 -55 -42 -58 L-54 -45 Q-4 -64 11 -88
        M32 -89 Q77 -83 88 -38 Q61 -71 32 -89 M-90 62 Q-122 119 -96 152 Q-105 130 -90 62
        M103 65 Q93 92 110 135 Q114 104 103 65" />
    </g>
  )
}

function GamesRoom() {
  return (
    <g>
      <rect width="640" height="400" fill="#c0775d" />
      <path fill="#efb47e" d="M0 260 L604 0 H0Z M640 128 L361 310 H640Z" />
      <path fill="#ae6948" d="M0 53 H181 V321 H0Z" />
      <path stroke="#cf8b59" strokeWidth="16" d="M0 57 H181 M0 183 H181 M0 294 H640 M175 49 V321" />
      <g fill="#387369">
        <rect x="-8" y="80" width="48" height="95" rx="4" fill="#d99452" />
        <rect x="44" y="73" width="40" height="102" rx="4" />
        <rect x="85" y="78" width="39" height="98" rx="4" fill="#a44b47" transform="rotate(-14 85 78)" />
        <rect x="-12" y="247" width="132" height="39" rx="4" fill="#624663" />
        <rect x="-28" y="211" width="155" height="33" rx="4" fill="#d9a04f" />
        <path d="M602 239 Q596 183 572 142 M602 238 Q594 165 634 108" stroke="#387369" strokeWidth="5" />
        <path d="M603 213 Q551 220 537 165 Q591 165 603 213 M598 185 Q608 118 671 133 Q648 181 598 185" />
        <path fill="#679359" d="M582 161 Q526 136 549 83 Q596 110 582 161 M612 144 Q597 86 639 57 Q659 116 612 144
          M601 234 Q624 180 668 195 Q641 233 601 234" />
      </g>
      <path d="M555 229 H642 L631 286 H568Z" fill="#ce6345" />
      <path d="M0 3 Q131 65 269 22 Q465 98 640 10" fill="none" stroke="#854136" strokeWidth="3" />
      {[[27, 18], [93, 34], [158, 42], [398, 57], [460, 60], [526, 52], [588, 35]].map(([x, y]) => (
        <g key={x} fill="#fffbc2">
          <circle cx={x} cy={y} r="20" opacity=".25" />
          <circle cx={x} cy={y} r="8" />
        </g>
      ))}
    </g>
  )
}

function Sleeves() {
  return (
    <g fill={wool}>
      <path d="M159 245 Q107 248 95 300 C82 356 143 342 227 345 L236 295 Q187 279 162 292" />
      <path d="M145 293 Q177 289 207 294 Q175 277 145 293" fill={rib} />
      <path fill={shade} d="M219 311 L273 302 Q295 295 323 305 Q339 313 316 317
        L301 316 L331 333 Q340 344 318 345 L218 339Z" />
      <path fill={skin} d="M218 305 C247 310 266 293 294 306 L334 322 Q346 332 330 333 L302 324
        L334 337 Q346 347 328 347 L295 335 L317 345 Q329 354 311 355 L279 344 L292 351
        Q301 360 284 359 L257 348 Q228 348 218 339Z" />
      <path stroke={shade} strokeWidth="2" d="M302 324 l25 9 M295 335 l23 10 M279 344 l11 6" />
      <path d="M326 325 l6 2 M328 340 l5 2 M312 348 l5 2 M285 353 l4 2"
        stroke="#d86d61" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(223 321) rotate(7)">
        <rect x="-21" y="-29" width="42" height="58" rx="8" fill={rib} />
        <path stroke={wool} strokeWidth="5" d="M-15 -17 H15 M-15 -6 H15 M-15 5 H15 M-15 16 H15" />
      </g>
      <path d="M398 269 Q394 249 442 219 L508 234 Q530 256 516 283 C529 344 443 361 397 324 Q369 300 398 269" />
      <path fill={rib}
        d="M398 268 Q423 255 445 271 Q427 251 398 268 M517 281 Q507 296 486 299 Q504 302 517 281" />
    </g>
  )
}

function Pinch() {
  return (
    <g>
      <path fill={shade} d="M457 224 L470 196 Q470 186 447 182 Q432 178 443 167 L484 164
        L494 126 L522 144 C544 176 509 192 500 237Z" />
      <Tank />
      <path fill={skin} d="M458 227 L467 200 Q471 188 446 183 C430 180 432 163 446 163
        Q461 162 477 176 Q485 180 489 173
        L495 141 L480 125 L459 135 C445 141 440 125 451 119 L474 107 Q481 104 489 108
        L516 128 L493 169 Q494 190 507 197 L495 236Z" />
      <path fill={skin} d="M499 124 Q518 120 516 139 L500 158 Q485 167 485 153Z
        M517 138 Q533 138 525 154 L510 172 Q495 178 498 164Z M527 156 Q538 162 529 176 L518 187
        Q504 191 507 181Z" />
      <path d="M443 173 h7 M455 128 l4 -2 M492 153 l4 -5 M504 166 l4 -5 M513 181 l4 -5"
        stroke="#d86d61" strokeWidth="6" strokeLinecap="round" />
      <g transform="translate(481 228) rotate(16)">
        <rect x="-38" y="-19" width="76" height="38" rx="9" fill={rib} />
        <path stroke={wool} strokeWidth="5" d="M-25 -12 V12 M-12 -12 V12 M0 -12 V12 M12 -12 V12 M25 -12 V12" />
      </g>
    </g>
  )
}

function Tank() {
  return (
    <g>
      <rect x="424" y="151" width="55" height="16" rx="8" fill={ink} />
      {[433, 445, 457, 469].map(x => <circle key={x} cx={x} cy="159" r="4" fill="#aead69" />)}
      <path d="M416 155 L426 144 H475 L483 155Z M399 138 H444 V143 H399Z" fill="#365248" />
      <path d="M430 146 L437 132 H461 L469 146Z M398 136 H406 V145 H398Z" fill="#668353" />
      <path d="M450 133 V146" stroke="#ffcf62" strokeWidth="6" />
    </g>
  )
}

function Board() {
  const board = useId()
  const terrain = ['#bec477', '#8da764', '#eac678', '#b2bd76', '#729764']
  return (
    <g>
      <rect y="312" width="640" height="88" fill="#b76c45" />
      <clipPath id={board}>
        <path d="M49 322 H585 L674 400 H-24Z" />
      </clipPath>
      <g clipPath={`url(#${board})`}>
        <rect y="322" width="640" height="80" fill="#fcdf9d" />
        {[0, 1, 2, 3].map(row => (
          <g key={row} transform={`translate(${row % 2 * 36} ${332 + row * 24})`}>
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d={`M${i * 72} -15 l35 8 v14 l-35 8 -35 -8 v-14Z`}
                fill={terrain[(i * i + 2 * row + i) % terrain.length]} />
            ))}
          </g>
        ))}
        <path d="M91 316 C93 366 242 346 234 379 Q232 394 315 410" stroke="#659fb1" strokeWidth="13" fill="none" />
      </g>
    </g>
  )
}

function Pieces() {
  return (
    <g>
      <g transform="translate(177 228) scale(.84)"><Tank /></g>
      {[[61, 359], [132, 381], [464, 388]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${x < 200 ? 1 : -1} 1)`} fill={ink}>
          <ellipse rx="21" ry="6" />
          <path d="M-10 0 L-6 -22 H6 L10 0 H3 L0 -12 L-3 0Z" />
          <circle cy="-38" r="8" fill="#d28c5a" />
          <path d="M-12 -37 Q-9 -56 9 -45 L12 -37Z M-13 -16 L-9 -32 H9 L12 -16Z"
            fill={x < 200 ? '#365984' : '#536d44'} />
          <path d="M-9 -16 L20 -35" stroke={ink} strokeWidth="5" />
          <path stroke="#d28c5a" strokeWidth="6" strokeLinecap="round" d="M-6 -18 h1 M9 -28 h1" />
        </g>
      ))}
      {[0, 1].map(i => (
        <g key={i} transform={`translate(${372 + i * 46} ${369 - i * 8}) rotate(${i ? 13 : -15})`}>
          <rect x="-16" y="-10" width="32" height="29" rx="5" fill="#9d3131" />
          <rect x="-16" y="-15" width="32" height="25" rx="5" fill="#df463a" />
          <path d={i ? 'M-7 -8 h.1 M7 3 h.1' : 'M-7 -8 h.1 M7 -8 h.1 M-7 3 h.1 M7 3 h.1'}
            stroke="#fff6ce" strokeWidth="6" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
