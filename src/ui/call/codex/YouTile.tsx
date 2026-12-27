export function YouTile() {
  return (
    <svg
      className="cx-you-svg"
      viewBox="0 0 380 240"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="You, camera on and muted"
    >
      <defs>
        <linearGradient id="cx-you-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#292541" />
          <stop offset="1" stopColor="#1d1c31" />
        </linearGradient>
        <radialGradient id="cx-you-glow" cx=".8" cy=".78" r=".7">
          <stop offset="0" stopColor="#9b76df" stopOpacity=".72" />
          <stop offset="1" stopColor="#9b76df" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cx-you-robe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4b9b96" />
          <stop offset=".7" stopColor="#2d716f" />
          <stop offset="1" stopColor="#235b5e" />
        </linearGradient>
      </defs>
      <rect width="380" height="240" fill="url(#cx-you-wall)" />
      <rect y="154" width="380" height="86" fill="#49345a" />
      <path d="M0 166q91-39 184 0v74H0z" fill="#5874a5" />
      <path d="M18 166q71-22 137 0" fill="none" stroke="#8199c0" strokeWidth="5" opacity=".65" />
      <ellipse cx="304" cy="185" rx="133" ry="106" fill="url(#cx-you-glow)" />
      <g>
        <rect x="246" y="124" width="105" height="72" fill="#111022" stroke="#9974d8" strokeWidth="4" />
        <path d="M261 143h74M261 156h54M261 169h63" stroke="#7cf4c5" strokeWidth="3" />
        <path d="M236 201h125l-14 11H251z" fill="#b58ce4" />
      </g>
      <ellipse cx="166" cy="224" rx="88" ry="12" fill="#171523" opacity=".45" />
      <g transform="translate(164 69)">
        <path d="M-79 171q7-67 50-91 27-14 51 0 42 23 54 91z" fill="url(#cx-you-robe)" />
        <path d="M-35 82h70v92h-70z" fill="#edf0f4" />
        <path d="M-6 84h12v90H-6z" fill="#b3261e" />
        <path d="M-39 83l25 34 18-21 18 21 25-34" fill="none" stroke="#9fd3c9" strokeWidth="5" />
        <path d="M-55 141q12 10 20 25M55 141q-12 10-20 25" fill="none" stroke="#77b9b1" strokeWidth="3" opacity=".55" />
        <path d="M-31 72h62v38q-31 20-62 0z" fill="#bd8460" />
        <path d="M-55 44q0-39 28-54 33-17 64 3 26 17 27 50l-13 44q-17 25-47 25-33 0-50-27z" fill="#dba27c" />
        <path d="M-55 44q-2-42 25-62 27-20 60-7 28 10 43 41l-13-5-12 19-14-20-15 18-12-22-15 25-10-16-16 33z"
          fill="#4a3426" />
        <path d="M-55 42q-4 35 14 57l-22-20q-13-31 8-61zM47 40q4 35-16 59l24-21q12-32-8-62z" fill="#3b2a22" />
        <path d="M-27 46q14-5 29 0M9 46q15-5 29 1" fill="none" stroke="#4d382d" strokeWidth="3" strokeLinecap="round" />
        <path d="M-25 54q14-11 28 0-14 10-28 0zM10 54q14-11 28 0-14 10-28 0z" fill="#f1e9dc" stroke="#48302c"
          strokeWidth="2" />
        <ellipse cx="-11" cy="54" rx="3.5" ry="5" fill="#2b2020" />
        <ellipse cx="24" cy="54" rx="3.5" ry="5" fill="#2b2020" />
        <path d="M-2 57q-4 11 4 16" fill="none" stroke="#995f51" strokeWidth="2" strokeLinecap="round" />
        <path d="M-16 76q15 2 30 0" fill="none" stroke="#70423f" strokeWidth="3" strokeLinecap="round" />
        <path d="M-26 63q7 6 14 1M13 64q7 5 14-1" fill="none" stroke="#9a6255" strokeWidth="2" opacity=".6" />
        <g fill="#70483d" opacity=".62">
          <circle cx="-24" cy="67" r="1.3" /><circle cx="-17" cy="71" r="1.1" /><circle cx="-9" cy="69" r="1.2" />
          <circle cx="14" cy="69" r="1.2" /><circle cx="22" cy="71" r="1.1" /><circle cx="29" cy="67" r="1.3" />
        </g>
        <path d="M-53 78q-10-5-11 6 1 11 13 12l9-5-2-11zM53 78q10-5 11 6-1 11-13 12l-9-5 2-11z"
          fill="#dba27c" stroke="#ae725e" strokeWidth="2" />
      </g>
    </svg>
  )
}
