import { useId } from 'react'

const ink = '#1e1622'
const skin = '#f6c8a6'
const shade = '#d89376'

export function Studio() {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Cabin />
      <Knit />
      <Hoodie />
      <path fill="#ad6445" d="M0 317 H640 V400 H0Z" />
      <Beanie />
      <Mouse />
      <Desks />
    </svg>
  )
}

function Cabin() {
  return (
    <g>
      <rect width="640" height="320" fill="#aa6746" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 66} width="63" height="318" fill={i % 3 ? '#bf8051' : '#cb895b'} />
      ))}
      <g transform="translate(24 26) rotate(-7)" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
        <path d="M0 0 H101 V75 H0Z" fill="#ffedc9" stroke="none" />
        <path d="M31 0 H71" stroke="#ebbf7a" strokeWidth="14" />
        <path d="M15 43 Q50 8 85 42 Q48 74 15 43 M51 14 v6 M26 20 l5 6 M75 19 l-5 7" />
        <circle cx="50" cy="41" r="12" fill={ink} />
        <circle cx="54" cy="37" r="4" fill="white" stroke="none" />
      </g>
      <path d="M378 0 H628 V200 H378Z" fill="#714030" />
      <path d="M389 0 H617 V185 H389Z" fill="#425892" />
      <path d="M389 122 L452 64 L518 118 L589 57 L617 82 V185 H389Z" fill="#849ada" />
      <path d="M389 136 Q538 146 617 104 V185 H389Z" fill="#d9e8ff" />
      <path d="M526 136 l18 -40 h-9 l23 -46 23 46 h-10 l20 40Z M577 117 l19 -42 20 42Z" fill="#253963" />
      <path d="M539 88 l19 -38 19 38 -19 -9Z M585 99 l11 -24 11 24 -12 -5Z" fill="#edf4ff" />
      <path d="M501 0 V183 M369 190 H636" stroke="#935435" strokeWidth="14" />
      {[[407, 37], [430, 74], [447, 26], [480, 57], [536, 19], [604, 43], [551, 115], [596, 153]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" fill="#fff" />
      ))}
    </g>
  )
}

function Knit() {
  const beard = '#804329'
  return (
    <g fill={ink} strokeLinecap="round">
      <path fill="#334569" d="M177 326 Q180 195 273 183 L340 180 Q428 184 458 326Z" />
      <path fill={shade} d="M280 150 L336 153 L338 190 Q310 214 279 188Z" />
      <path fill="none" stroke="#223152" strokeWidth="12" d="M274 183 Q306 222 344 183" />
      <g stroke="#f9e7be" fill="none">
        <path strokeWidth="5" d="M218 207 Q312 265 404 206 M221 252 Q308 308 406 250" />
        {[-3, -2, -1, 0, 1, 2, 3].map(i => (
          <g key={i} transform={`translate(${311 + i * 27} ${258 - i * i * 2.2}) rotate(${-i * 9})`}>
            <path strokeWidth="4" d="M-10 0 L0 -13 L10 0 L0 13Z" />
            <path stroke="#e26a48" strokeWidth="5" d="M0 -1 v2" />
          </g>
        ))}
      </g>
      <g transform="translate(311 108) rotate(-4)">
        <path d="M-58 -3 Q-75 -14 -68 13 Q-63 29 -52 19 M57 -5 Q75 -14 68 14 Q63 29 52 19" fill={shade} />
        <rect x="-57" y="-62" width="114" height="128" rx="45" fill="#ecb38c" />
        <path fill={beard} d="M-57 -10 L-46 17 Q-40 31 -24 33 Q-4 19 22 32 Q42 31 47 13 L57 -12
          Q62 71 15 69 L19 73 Q-34 75 -47 49 Q-59 36 -57 -10" />
        <path fill="#965330" d="M-56 7 Q-71 -28 -57 -51 L-70 -58 L-51 -62 L-62 -74 Q-37 -67 -12 -85 L-18 -74
          C29 -94 73 -61 56 4 Q47 -43 22 -44 Q3 -28 -31 -28 L-20 -39 Q-51 -36 -56 7" />
        <path d="M-43 -53 q18 1 35 -8 M-27 -47 l8 -2" stroke="#b87242" strokeWidth="5" />
        <path d="M-39 -14 Q-31 -14 -15 -20 M14 -19 Q24 -16 37 -17" stroke={beard} strokeWidth="6" fill="none" />
        <ellipse cx="-25" rx="6" ry="5" />
        <ellipse cx="24" rx="6" ry="5" />
        <path d="M-36 10 q11 7 21 1 M13 11 q12 5 22 -2 M1 4 Q-10 25 4 23"
          stroke="#c37b5f" strokeWidth="4" fill="none" />
        <path d="M-25 40 Q-3 32 23 36 Q19 53 7 53 Q-17 57 -25 40" fill="#ecb38c" />
        <path d="M-15 42 Q4 50 16 39" fill="none" stroke={ink} strokeWidth="4" />
      </g>
    </g>
  )
}

function Hoodie() {
  return (
    <g fill={ink} strokeLinecap="round">
      <path fill="#25605f" d="M93 244 C117 205 238 196 233 260 L214 299Z" />
      <path fill="#3c8983" d="M52 330 Q65 251 110 241 L183 236 Q249 249 248 331Z" />
      <path fill={shade} d="M118 204 H174 L168 251 Q140 283 113 249Z" />
      <path d="M94 243 Q131 301 190 241" stroke={ink} fill="none" strokeWidth="10" />
      <rect x="85" y="241" width="26" height="45" rx="12" transform="rotate(-28 98 263)" />
      <rect x="161" y="244" width="29" height="47" rx="13" transform="rotate(30 175 265)" />
      <path stroke="#70d6bc" strokeWidth="4" d="M178 260 l-6 12" />
      <path d="M122 286 l-4 36 M145 286 l6 36" stroke="#fceccd" strokeWidth="4" />
      <g transform="translate(155 174) rotate(8)">
        <path fill={shade} d="M59 -9 Q81 -10 71 16 Q65 27 55 20 M-59 -9 Q-80 -10 -71 15 Q-65 27 -55 20" />
        <path d="M-62 0 Q-65 -67 0 -68 Q64 -68 61 2 Q56 68 -2 69 Q-57 68 -62 0" fill={skin} />
        <path fill="#f5ce7f" d="M-62 0 Q-80 -32 -61 -60 L-72 -57 L-48 -72 L-30 -72 L-23 -91 L-11 -82
          Q17 -99 39 -74 L62 -77 L56 -62 Q80 -54 66 -9 L54 8 Q52 -28 29 -44 Q13 -25 -17 -28
          L-2 -43 Q-30 -28 -54 -31Z" />
        <path d="M-7 -59 Q8 -61 22 -70 M-14 -65 l12 -5" stroke="#ffdf97" strokeWidth="5" />
        <path d="M-43 -21 Q-31 -24 -17 -23 M10 -23 Q27 -31 38 -25" stroke="#a4673e" strokeWidth="5" fill="none" />
        <circle cx="-30" r="6" />
        <circle cx="22" r="6" />
        <path d="M-40 10 q9 6 20 1 M11 11 q10 5 21 -1 M-5 7 q-12 20 0 21" stroke={shade} strokeWidth="4" fill="none" />
        <g stroke={ink} strokeWidth="4" fill="none">
          <rect x="-52" y="-13" width="43" height="32" rx="11" />
          <rect x="1" y="-13" width="44" height="32" rx="11" />
          <path d="M-52 -4 l-10 -4 M-9 0 Q-4 -4 1 0 M45 -3 l17 -5 M-21 39 Q-12 46 9 36" />
        </g>
      </g>
    </g>
  )
}

function Beanie() {
  return (
    <g fill={ink} strokeLinecap="round">
      <path fill="#d19438" d="M360 321 Q374 243 453 247 L508 239 Q565 245 589 321Z" />
      <path fill={shade} d="M443 206 H501 L513 244 Q493 291 444 255Z" />
      <path fill="none" stroke="#a56828" strokeWidth="9" d="M437 253 Q483 297 519 242" />
      <g transform="translate(466 184) rotate(-13)">
        <path fill="#bd803b" d="M-59 -35 Q-78 19 -58 53 L-58 41 Q-40 65 12 68
          Q58 68 74 38 L62 45 Q74 19 60 -40Z" />
        <ellipse cx="59" cy="10" rx="11" ry="16" fill={shade} />
        <path fill="#f7bc96" d="M-61 -32 H59 V4 C58 48 23 78 -6 74 Q-71 62 -61 -32" />
        <path fill="#e5a44f" d="M-62 10 L-69 -42 H65 L59 15 L42 -17 L39 -10 L29 -23 Q3 -10 -25 -15 L-9 -26
          Q-28 -20 -51 -22Z" />
        <path fill="#bb3934" d="M-65 -31 Q-65 -110 26 -97 Q67 -92 68 -32Z" />
        <rect x="-71" y="-50" width="144" height="28" rx="9" fill="#e6593f" />
        <path stroke="#bb3934" strokeWidth="4" d="M-58 -41 v10 M-43 -41 v10 M-28 -41 v10 M-13 -41 v10
          M2 -41 v10 M17 -41 v10 M32 -41 v10 M47 -41 v10 M62 -41 v10" />
        <path d="M-42 -9 Q-30 -10 -17 -14 M16 -11 Q25 -14 38 -10" fill="none" stroke="#92562e" strokeWidth="5" />
        <path d="M-35 2 q6 -4 13 -2 q0 11 -7 11 t-6 -9 M18 1 q6 -4 13 -2 q0 11 -7 11 t-6 -9" />
        <path d="M-37 25 h.1 M-30 28 h.1 M-23 24 h.1 M25 22 h.1 M32 25 h.1 M39 21 h.1" stroke="#c47b55"
          strokeWidth="3" />
        <path d="M-40 15 q9 6 22 1 M13 15 q10 5 22 -2 M0 10 q-11 19 2 19" stroke={shade} strokeWidth="4" fill="none" />
        <path d="M-20 37 Q-13 48 11 41" stroke={ink} strokeWidth="4" fill="none" />
      </g>
      <path fill="#a56828" d="M420 321 V275 L439 321Z" />
      <path fill={shade} d="M369 319 L389 222 L403 187 Q417 182 422 202 L432 218
        Q448 214 444 230 Q437 245 415 254 L412 321Z" />
      <path fill={skin} d="M358 325 L387 244 Q378 232 375 211 Q372 192 385 201 L392 217 L381 188
        Q381 176 392 182 L403 209 L391 176 Q394 165 403 171 L415 205 L406 185 Q412 173 419 184
        L431 225 Q446 217 439 230 Q431 241 412 250 L406 326Z" />
      <path d="M386 201 l6 16 M397 193 l6 16 M409 189 l6 16" stroke={shade} strokeWidth="2" />
      <path fill="#d19438" d="M365 281 L422 294 L416 339 Q409 360 365 345 Q341 337 365 281" />
      <path d="M365 281 L422 294" stroke="#a56828" strokeWidth="12" />
    </g>
  )
}

function Mouse() {
  return (
    <g>
      <path stroke={ink} strokeWidth="4" d="M255 341 Q282 294 128 326 T40 304" fill="none" />
      <path fill={ink} d="M213 350 Q201 311 257 315 Q284 319 284 349 C282 363 217 361 213 350" />
      <path fill={shade} d="M226 309 Q251 285 281 307 Q287 319 272 315 L258 315 L248 336 L208 334Z" />
      <path fill={skin} d="M186 303 L225 299 Q261 295 278 316 Q285 329 272 325 L257 314
        L273 330 Q275 342 264 336 L245 320 L258 333 Q263 345 251 341 L232 328
        Q224 327 245 343 Q254 354 240 354 L213 339 L182 339Z" />
      <path fill="#25605f" d="M147 302 Q164 272 194 295 L193 304Z" />
      <path fill="#3c8983" d="M205 298 Q178 282 164 292 Q128 309 141 330 Q150 350 193 349Z" />
      <path fill="#25605f" d="M210 296 L199 350 Q194 355 172 349 L185 290Z" />
    </g>
  )
}

function Desks() {
  const display = useId()
  return (
    <g fill={ink}>
      <path d="M36 305 Q-22 363 87 382 T244 404 M577 307 Q653 349 541 362 T524 406
        M567 324 Q648 342 610 370 T596 406" stroke={ink} strokeWidth="4" fill="none" />
      <path d="M34 295 H54 V344 H83 L93 357 H0 V344 H34Z M565 309 H587 V355 H618 L628 366 H530 L541 355 H565Z" />
      <g transform="translate(-49 173) skewY(10)">
        <rect width="138" height="124" rx="8" />
        <path fill="#302846" d="M8 9 H130 V110 H8Z" />
        <g strokeWidth="5" strokeLinecap="round">
          <path d="M41 26 H63 M57 48 H79 M41 90 H74" stroke="#fc708c" />
          <path d="M75 26 H109 M87 48 H99 M65 61 H116 M48 73 H82" stroke="#76eac1" />
          <path d="M35 37 H92 M88 90 H108" stroke="#a18cee" />
        </g>
      </g>
      <g transform="translate(535 220) skewY(-9)">
        <rect width="145" height="114" rx="8" />
        <clipPath id={display}><rect x="9" y="9" width="126" height="90" /></clipPath>
        <g clipPath={`url(#${display})`}>
          <rect width="145" height="114" fill="#244d6a" />
          {['200112', '001123', '301123', '211233', '011223'].map((row, j) => (
            <g key={row} transform={`translate(${j * 22 + 7} ${j % 2 * 13})`}>
              {row.split('').map((color, i) => (
                <path key={i} d={`M-14 ${26 * i} l7 -12 h14 l7 12 -7 12 h-14Z`}
                  fill={['#427ec5', '#7eba66', '#539054', '#cb9e57'][+color]} />
              ))}
            </g>
          ))}
          <circle cx="51" cy="52" r="9" stroke="#ffe6aa" strokeWidth="2" fill="#d84c31" />
          <path fill="white" d="M46 57 V50 L51 46 L56 50 V57Z" />
        </g>
      </g>
      <path d="M103 353 L236 369 L216 400 L70 382Z" />
      <path d="M105 361 l117 14 M98 368 l117 14 M91 375 l117 14"
        stroke="#726880" strokeDasharray="8 3" strokeWidth="5" />
      {['translate(315 341)', 'translate(477 306) scale(.85)'].map((transform, i) => (
        <g key={transform} transform={transform} color={i ? '#90c6c7' : '#fff1d5'}>
          <ellipse cx="4" cy="44" rx="31" ry="8" fill="#854333" />
          <path d="M18 9 Q48 8 35 30 Q28 36 18 32" fill="none" stroke="currentColor" strokeWidth="7" />
          <path d="M-23 0 H23 V37 Q22 48 0 48 Q-23 48 -23 36Z" fill="currentColor" />
          <ellipse rx="23" ry="6" fill="currentColor" />
          <ellipse cy="1" rx="19" ry="4" fill="#482a26" />
        </g>
      ))}
    </g>
  )
}
