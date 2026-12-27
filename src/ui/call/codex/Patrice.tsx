import { cx } from '../../kit'

export function Patrice({ talking, reading, small = false }: {
  talking: boolean
  reading: boolean
  small?: boolean
}) {
  return (
    <svg
      className={cx('cx-person', small && 'cx-person-small')}
      viewBox="0 0 620 380"
      preserveAspectRatio="xMidYMin slice"
      role="img"
      aria-label="Patrice Ommundsen on camera"
    >
      <defs>
        <linearGradient id="cx-patrice-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9d1c0" />
          <stop offset=".72" stopColor="#c2b7a4" />
          <stop offset="1" stopColor="#9d8069" />
        </linearGradient>
        <linearGradient id="cx-patrice-desk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#87614c" />
          <stop offset="1" stopColor="#4d3430" />
        </linearGradient>
        <linearGradient id="cx-patrice-face" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d79a79" />
          <stop offset=".6" stopColor="#c9876b" />
          <stop offset="1" stopColor="#a96759" />
        </linearGradient>
        <linearGradient id="cx-patrice-jacket" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#376771" />
          <stop offset=".65" stopColor="#214852" />
          <stop offset="1" stopColor="#17313b" />
        </linearGradient>
        <linearGradient id="cx-patrice-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#513342" />
          <stop offset=".55" stopColor="#34232f" />
          <stop offset="1" stopColor="#221b29" />
        </linearGradient>
        <linearGradient id="cx-patrice-window" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a9c7d1" />
          <stop offset="1" stopColor="#567283" />
        </linearGradient>
        <radialGradient id="cx-patrice-lamp" cx=".1" cy=".4" r=".8">
          <stop offset="0" stopColor="#f3d58d" stopOpacity=".27" />
          <stop offset="1" stopColor="#f3d58d" stopOpacity="0" />
        </radialGradient>
        <filter id="cx-patrice-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <rect width="620" height="380" fill="url(#cx-patrice-wall)" />
      <rect y="255" width="620" height="125" fill="url(#cx-patrice-desk)" />
      <rect y="250" width="620" height="8" fill="#422b2c" />
      <rect width="620" height="380" fill="url(#cx-patrice-lamp)" />

      <g>
        <rect x="34" y="34" width="180" height="126" rx="3" fill="#efe5cf" stroke="#70523f" strokeWidth="8" />
        <circle cx="78" cy="80" r="24" fill="#c99545" stroke="#6f503b" strokeWidth="4" />
        <path d="M66 80l9 9 19-23" fill="none" stroke="#f7e7ba"
          strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        {small ? <path d="M111 68h87M111 86h67" stroke="#927353" strokeWidth="7" /> : (
          <g fill="#55483e" fontFamily="Arial, sans-serif">
            <text x="111" y="70" fontSize="11">SERVICE AWARD</text>
            <text x="111" y="91" fontSize="15" fontWeight="700">20 YEARS</text>
          </g>
        )}
        <path d="M111 112h74M111 126h51" stroke="#aa8e6e" strokeWidth="4" />

        <rect x="457" y="31" width="131" height="156" fill="url(#cx-patrice-window)" stroke="#4e5d65" strokeWidth="8" />
        <path d="M522 31v156M457 108h131" stroke="#4e5d65" strokeWidth="6" />
        <path d="M465 173q21-37 42-4v18h-42zM516 161q21-47 43-5v31h-43zM564 149q15-27 24-7v45h-24z"
          fill="#688695" opacity=".84" />

        <path d="M56 280h136v11H56z" fill="#3e2a2b" />
        <path d="M72 280v-39h42v39M132 280v-54h32v54" fill="#b7ab9c" />
        <path d="M77 241h31v9H77zM137 226h21v9h-21z" fill="#d89c50" />
        <path d="M361 239h136v11H361z" fill="#543a34" />
        <path d="M386 238v-58h28v58M425 238v-42h25v42M461 238v-70h28v70" fill="#80624f" />
        <path d="M386 180h28M425 196h25M461 168h28" stroke="#d0ae79" strokeWidth="4" />
        <path d="M530 264q-9-38 16-53 31 17 26 53z" fill="#537d58" />
        <path d="M548 216q-22-27-5-50 21 24 13 50M551 217q17-31 44-24-13 26-44 24" fill="#709b67" />
        <path d="M527 263h37v14h-37z" fill="#bd704c" />
        <rect x="235" y="268" width="145" height="12" rx="2" fill="#3f2c2f" />
        <path d="M91 250l64-9 12 39-66 7z" fill="#f1e6d0" stroke="#6e5144" strokeWidth="3" />
        <path d="M104 258l34-5M107 267l39-5" stroke="#b99975" strokeWidth="3" />
        <path d="M153 244l19-10" stroke="#304c4d" strokeWidth="4" strokeLinecap="round" />
        <path d="M247 267v-40h119v40" fill="#c6b59e" stroke="#59423d" strokeWidth="3" />
        <path d="M257 237h69v10h-69zM257 253h93v6h-93z" fill="#f5ecd8" />
        <path d="M257 237l11-4h18l11 4" fill="#e9d39d" />
      </g>

      <ellipse cx="316" cy="359" rx="160" ry="16" fill="#211a1f" opacity=".29" filter="url(#cx-patrice-soft)" />
      <g className="cx-patrice-body">
        <path d="M147 380q13-93 99-126 29-10 68-10 44 0 76 12 77 30 96 124z" fill="url(#cx-patrice-jacket)" />
        <path d="M252 248h113l28 132H227z" fill="#f2e7d4" />
        <path d="M304 251h18v129h-18z" fill="#f2e7d4" />
        <path d="M268 248l38 43 37-43" fill="none" stroke="#255e63" strokeWidth="5" />
        <path d="M282 253q24 24 48 0" fill="none" stroke="#2d9c79" strokeWidth="4" />
        <rect x="295" y="282" width="32" height="42" rx="2" fill="#e7c976" stroke="#277d68" strokeWidth="4" />
        <path d="M300 290h22M300 298h22M300 306h14" stroke="#506c67" strokeWidth="2" />

        <g transform="translate(25 15) scale(.92)">
          <path d="M280 216h78v65q-38 25-78 0z" fill="url(#cx-patrice-face)" />
          <path d="M221 145q-2-68 48-105 50-35 108-17 43 13 68 55 16 27 14 66-28-43-68-58-59-23-119 3-29 12-51 56z"
            fill="url(#cx-patrice-hair)" />
          <path d="M241 122q8-60 52-78 59-23 103 17 32 29 31 78v47q-10 45-45 66-40 26-91 4-42-18-57-61z"
            fill="url(#cx-patrice-face)" />
          <ellipse cx="230" cy="164" rx="16" ry="21" fill="url(#cx-patrice-face)" stroke="#9d6255" strokeWidth="3" />
          <ellipse cx="430" cy="164" rx="16" ry="21" fill="url(#cx-patrice-face)" stroke="#9d6255" strokeWidth="3" />
          <path d="M226 157q-8 6 1 14M434 157q8 6-1 14" fill="none" stroke="#a76559"
            strokeWidth="2" strokeLinecap="round" />
          <path d="M240 140q-10-57 20-91 41-38 101-26 44 8 68 50-32-21-70-19-63 4-119 46z" fill="#4a3040" />
          <path d="M239 127q-22 40 5 99-23-10-31-38-5-32 14-61z" fill="#44303e" />
          <path d="M419 127q12 31-2 62-8 11-17 17 11-38 2-70z" fill="#44303e" />
          <path d="M263 82q40-41 87-30 36 5 63 36-36-14-69-9-41 6-81 3z" fill="#5c3a49" />

          <path d="M268 133q17-11 35-2" fill="none" stroke="#4a2f37" strokeWidth="5" strokeLinecap="round" />
          <path d="M351 131q18-10 36 2" fill="none" stroke="#4a2f37" strokeWidth="5" strokeLinecap="round" />
          <g className={cx('cx-blink', reading && 'cx-look-down')}>
            <path d="M270 151q16-13 33 0-16 11-33 0z" fill="#f1e5d2" stroke="#49303a" strokeWidth="3" />
            <path d="M352 151q17-13 34 0-17 11-34 0z" fill="#f1e5d2" stroke="#49303a" strokeWidth="3" />
            <ellipse cx={reading ? 282 : 289} cy={reading ? 153 : 151} rx="5" ry="7" fill="#30232d" />
            <ellipse cx={reading ? 364 : 370} cy={reading ? 153 : 151} rx="5" ry="7" fill="#30232d" />
            <path d="M270 148q16-12 33 0M352 148q17-12 34 0" fill="none" stroke="#c9826b" strokeWidth="2" />
          </g>
          <path d="M329 153q-8 19 4 25" fill="none" stroke="#92584e" strokeWidth="3" strokeLinecap="round" />
          <path d="M323 180q8 3 16 0" fill="none" stroke="#b97060" strokeWidth="2" />
          <path d="M249 218q31 21 64 24M400 218q-31 21-64 24" fill="none" stroke="#a86b5c"
            strokeWidth="3" opacity=".28" />
          <path d="M268 184q9 7 18 2M391 184q-9 7-18 2" fill="none" stroke="#a96559"
            strokeWidth="3" strokeLinecap="round" opacity=".72" />
          <g fill="none" stroke="#684752" strokeWidth="4">
            <circle cx="287" cy="151" r="25" />
            <circle cx="369" cy="151" r="25" />
            <path d="M312 151h32" />
          </g>
          {talking ? (
            <g className="cx-mouth cx-mouth-talk">
              <path d="M313 202q22-8 46 0" fill="none" stroke="#713b46" strokeWidth="4" strokeLinecap="round" />
              <path d="M316 202q19 14 40 0-19 22-40 0z" fill="#722f3f" />
              <path d="M321 204q14 5 29 0" fill="none" stroke="#e4aa96" strokeWidth="2" strokeLinecap="round" />
            </g>
          ) : (
            <path className="cx-mouth" d="M314 203q21 10 43 0" fill="none" stroke="#713b46"
              strokeWidth="4" strokeLinecap="round" />
          )}
        </g>
        <path d="M395 270q29-20 56 6l-7 55q-30-8-54-29z" fill="#2d5960" />
        <path className={cx('cx-patrice-hand', talking && 'cx-gesture')} d="M444 288q12-9 24 0l-3 28q-15-5-25 2z"
          fill="#d08b6d" />
        <path d="M445 301l15-3M444 308l15-3M444 315l12-2" stroke="#91574f" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  )
}
