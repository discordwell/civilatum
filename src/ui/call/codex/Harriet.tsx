import { cx } from '../../kit'

export function Harriet({ talking, small = false, scene = 'office' }: {
  talking: boolean
  small?: boolean
  scene?: 'office' | 'corridor'
}) {
  const office = scene === 'office'
  return (
    <svg
      className={cx('cx-person', small && 'cx-person-small')}
      viewBox="0 0 620 380"
      preserveAspectRatio="xMidYMin slice"
      role="img"
      aria-label="Harriet Tolliver on camera"
    >
      <defs>
        <linearGradient id="cx-harriet-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={office ? '#cbd6dd' : '#b9a69d'} />
          <stop offset="1" stopColor={office ? '#8395a1' : '#75615d'} />
        </linearGradient>
        <linearGradient id="cx-harriet-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={office ? '#514452' : '#59474a'} />
          <stop offset="1" stopColor={office ? '#292c3d' : '#302b37'} />
        </linearGradient>
        <linearGradient id="cx-harriet-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c58d72" />
          <stop offset=".55" stopColor="#b77865" />
          <stop offset="1" stopColor="#8f5a56" />
        </linearGradient>
        <linearGradient id="cx-harriet-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8d9d5" />
          <stop offset=".55" stopColor="#a5a9af" />
          <stop offset="1" stopColor="#747983" />
        </linearGradient>
        <linearGradient id="cx-harriet-suit" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#54384c" />
          <stop offset=".6" stopColor="#302b41" />
          <stop offset="1" stopColor="#1c2435" />
        </linearGradient>
      </defs>

      <rect width="620" height="380" fill="url(#cx-harriet-wall)" />
      {office ? (
        <g>
          <rect y="257" width="620" height="123" fill="url(#cx-harriet-floor)" />
          <rect x="37" y="32" width="205" height="139" fill="#f0e7d6" stroke="#6c6259" strokeWidth="8" />
          <path d="M61 69h145M61 91h116M61 114h134" stroke="#ad8a5a" strokeWidth="5" />
          <path d="M62 140h81" stroke="#685452" strokeWidth="8" />
          <rect x="430" y="31" width="152" height="177" fill="#8caab8" stroke="#536876" strokeWidth="8" />
          <path d="M506 31v177M430 117h152" stroke="#536876" strokeWidth="6" />
          <path d="M438 190h31v18h-31zM477 171h28v37h-28zM514 151h30v57h-30zM553 180h29v28h-29z" fill="#688596" />
          <path d="M280 249h245v12H280z" fill="#312738" />
          <path d="M307 248v-48h45v48M374 248v-73h42v73M438 248v-35h37v35" fill="#aeb4b8" />
          <circle cx="329" cy="193" r="8" fill="#c7984b" /><circle cx="394" cy="164" r="8" fill="#c7984b" />
          <path d="M510 245q-10-35 16-52 29 17 24 52z" fill="#5b825e" />
          <path d="M526 195q-20-26-2-48 19 23 11 48M529 196q17-27 39-19-12 22-39 19" fill="#769d70" />
          <rect x="506" y="244" width="38" height="14" fill="#a8654d" />
        </g>
      ) : (
        <g>
          <path d="M0 0h620v380H0z" fill="#bba9a0" />
          <path d="M0 244l165-108h290l165 108v136H0z" fill="#a28b84" opacity=".65" />
          <path d="M0 252h620v128H0z" fill="url(#cx-harriet-floor)" />
          <path d="M209 77h202v170H209z" fill="#45434f" stroke="#292b38" strokeWidth="9" />
          <path d="M310 77v170M209 161h202" stroke="#292b38" strokeWidth="6" />
          <path d="M244 96h134M244 116h87" stroke="#c6ad85" strokeWidth="5" />
          <rect x="52" y="47" width="142" height="70" fill="#ede4d5" stroke="#6d5a53" strokeWidth="7" />
          <text x="69" y="73"
            fontFamily="Public Sans, sans-serif" fontSize="11" fontWeight="700" fill="#50434a">MEETING ROOM 3</text>
          <path d="M69 91h105M69 104h79" stroke="#b28958" strokeWidth="4" />
          <rect x="270" y="22" width="80" height="10" rx="5" fill="#f7efdc" opacity=".85" />
          <rect x="514" y="57" width="69" height="54" rx="2" fill="#3b3d50" stroke="#d1a24c" strokeWidth="4" />
          <text x="544" y="93"
            fontFamily="Public Sans, sans-serif" fontSize="22" fontWeight="700" fill="#eed6a0">3</text>
          <path d="M528 73h39" stroke="#b9c5ce" strokeWidth="3" />
          <path d="M46 297h122M46 313h84" stroke="#d2b89b" strokeWidth="5" opacity=".62" />
          <path d="M471 282h103v12H471z" fill="#2c2832" /><path d="M493 282v-69h43v69" fill="#c5b9ad" />
          <path d="M34 240h116" stroke="#e0c3a4" strokeWidth="4" opacity=".65" />
        </g>
      )}

      <ellipse cx="319" cy="359" rx="166" ry="16" fill="#1e1a24" opacity=".3" />
      <g className="cx-harriet-body">
        <path d="M126 380q13-96 99-129 41-13 91-13 53 0 92 15 74 28 88 127z" fill="url(#cx-harriet-suit)" />
        <path d="M269 244h99l26 136H243z" fill="#eee6d8" />
        <path d="M311 245h20v135h-20z" fill="#a72d28" />
        <path d="M300 248l20 30 20-30" fill="none" stroke="#dbad59" strokeWidth="4" />
        <path d="M214 278l54-32 34 36-45 62zM401 267l46-33 43 39-58 34z" fill="#60445e" opacity=".9" />
        <path d="M278 212h77v66q-38 23-77 0z" fill="url(#cx-harriet-face)" />
        <path d="M244 115q5-47 44-69 50-27 99-2 38 20 44 68l-8 80q-11 48-54 72-47 25-89 0-43-25-54-70z"
          fill="url(#cx-harriet-face)" />
        <ellipse cx="237" cy="165" rx="15" ry="20" fill="url(#cx-harriet-face)" stroke="#89534f" strokeWidth="3" />
        <ellipse cx="433" cy="165" rx="15" ry="20" fill="url(#cx-harriet-face)" stroke="#89534f" strokeWidth="3" />
        <path d="M234 158q-7 6 1 13M436 158q7 6-1 13" fill="none" stroke="#995b54"
          strokeWidth="2" strokeLinecap="round" />
        <path d="M235 139q-2-58 40-92 44-36 101-13 39 16 54 54-34-13-66-9-72 7-129 60z" fill="url(#cx-harriet-hair)" />
        <path d="M238 128q-12 27 3 55l-17-20q-8-23 14-52zM414 129q10 27-5 56l18-22q9-25-13-51z" fill="#777c87" />
        <path d="M250 82q32-30 73-33 41 1 75 26-37-4-73 2-35 5-75 5z" fill="#e3e2dc" />
        <path d="M269 130q20-11 38-1M352 136q19-10 37 1" fill="none" stroke="#4c303c"
          strokeWidth="5" strokeLinecap="round" />
        <g className="cx-blink">
          <path d="M270 153q17-13 34 0-17 11-34 0z" fill="#f3e8d8" stroke="#4a303b" strokeWidth="3" />
          <path d="M351 153q17-13 34 0-17 11-34 0z" fill="#f3e8d8" stroke="#4a303b" strokeWidth="3" />
          <ellipse cx="289" cy="153" rx="5" ry="7" fill="#2d222c" />
          <ellipse cx="370" cy="153" rx="5" ry="7" fill="#2d222c" />
          <path d="M270 149q17-11 34 0M351 149q17-11 34 0" fill="none" stroke="#aa6e63" strokeWidth="2" />
          <path d="M273 160q14 6 28 0M354 160q14 6 28 0" fill="none" stroke="#945c5c" strokeWidth="2" opacity=".7" />
        </g>
        <path d="M268 148h38v12h-38zM351 148h38v12h-38zM306 153h45" fill="none" stroke="#6f707a"
          strokeWidth="3" opacity=".85" />
        <path d="M329 157q-7 20 4 25" fill="none" stroke="#865249" strokeWidth="3" strokeLinecap="round" />
        <path d="M315 124q14-5 28 0" fill="none" stroke="#9a6159" strokeWidth="2" opacity=".65" />
        <path d="M323 182q8 3 16 0" fill="none" stroke="#a96459" strokeWidth="2" />
        <path d="M270 185q9 6 18 1M390 185q-9 6-18 1" fill="none" stroke="#a5625a"
          strokeWidth="3" strokeLinecap="round" opacity=".6" />
        {talking ? (
          <g className="cx-mouth cx-mouth-talk">
            <path d="M311 202q23-8 47 0" fill="none" stroke="#673641" strokeWidth="4" strokeLinecap="round" />
            <path d="M314 202q20 14 41 0-20 22-41 0z" fill="#6d2e40" />
            <path d="M319 204q15 5 30 0" fill="none" stroke="#dda08d" strokeWidth="2" />
          </g>
        ) : (
          <path className="cx-mouth" d="M312 203q22-4 45 0" fill="none" stroke="#673641"
            strokeWidth="4" strokeLinecap="round" />
        )}
        <circle cx="237" cy="185" r="6" fill="#d0a54d" /><circle cx="433" cy="185" r="6" fill="#d0a54d" />
        <path d="M401 261q37-20 74 8l-12 64q-35-11-63-35z" fill="#3c2e4b" />
      </g>
    </svg>
  )
}
