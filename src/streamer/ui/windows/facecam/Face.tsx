// The cartoon streamer in the facecam: an original drawing (the look spike's face.svg and face-mad.svg, placeholders
// until the face spike's art), with the brows, eyes and mouth swapped for each expression the sim reports. While he
// talks the mouth flaps; a yell shakes him.
import type { Expr } from '../../../sim/systems/senses/types'

export type FaceExpr = Exclude<Expr, 'away'>

const BROWS: Record<FaceExpr, [string, string]> = {
  happy: ['M73 79q10-9 21-2', 'M106 77q11-7 21 2'], // face.svg
  frustrated: ['M72 74q12 4 22 10', 'M106 84q10-6 22-10'], // face-mad.svg
  neutral: ['M73 79q10-5 21-1', 'M106 78q11-4 21 1'],
  bored: ['M73 82q10-3 21 0', 'M106 82q11-3 21 0'],
}

function Eyes({ expr }: { expr: FaceExpr }) {
  const ink = '#1d2a30'
  if (expr === 'happy')
    return (
      <g fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round">
        <path d="M77 93q7-8 14 0" />
        <path d="M109 93q7-8 14 0" />
      </g>
    )
  if (expr === 'bored')
    return (
      <g>
        <ellipse cx="84" cy="96" rx="5" ry="3.5" fill={ink} />
        <ellipse cx="116" cy="96" rx="5" ry="3.5" fill={ink} />
        <path d="M76 93.5h16M108 93.5h16" stroke="#c98f6d" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
  return (
    <g fill={ink}>
      <ellipse cx="84" cy="94" rx="5" ry={expr === 'neutral' ? 6 : 5.5} />
      <ellipse cx="116" cy="94" rx="5" ry={expr === 'neutral' ? 6 : 5.5} />
    </g>
  )
}

function Mouth({ expr }: { expr: FaceExpr }) {
  switch (expr) {
    case 'happy': // face.svg
      return (
        <g>
          <path d="M78 116q22 30 44 0q-22 6-44 0Z" fill="#5b1b25" />
          <path d="M81 117q19 5 38 0l-2 5q-17 4-34 0Z" fill="#fff" />
          <path d="M90 130q10 5 20 0q-10-6-20 0Z" fill="#e5636f" />
        </g>
      )
    case 'frustrated': // face-mad.svg
      return (
        <g>
          <path d="M80 124q20-10 40 0q-20 8-40 0Z" fill="#5b1b25" />
          <path d="M84 123q16-6 32 0l-1 3q-15-4-30 0Z" fill="#fff" />
        </g>
      )
    case 'neutral':
      return <path d="M86 121q14 5 28 0" fill="none" stroke="#5b1b25" strokeWidth="4" strokeLinecap="round" />
    case 'bored':
      return <path d="M87 124q13-2 26 1" fill="none" stroke="#5b1b25" strokeWidth="4" strokeLinecap="round" />
  }
}

/** The mouth open mid-word, drawn over the expression's mouth every other beat while he talks. */
const OPEN = (
  <g>
    <ellipse cx="100" cy="124" rx="12" ry="9" fill="#5b1b25" />
    <path d="M89 119q11 3 22 0l-1 3q-10 2-20 0Z" fill="#fff" />
    <ellipse cx="100" cy="129" rx="6" ry="3" fill="#e5636f" />
  </g>
)

export function Face({ expr, talking, yell }: { expr: FaceExpr; talking: boolean; yell: boolean }) {
  return (
    <svg
      className={`sm-face${talking ? ' talking' : ''}${yell ? ' yell' : ''}`}
      viewBox="0 0 200 200"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sm-face-hair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0a8" />
          <stop offset=".55" stopColor="#f1cc63" />
          <stop offset="1" stopColor="#d9a93e" />
        </linearGradient>
        <linearGradient id="sm-face-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8d3b2" />
          <stop offset="1" stopColor="#eebb96" />
        </linearGradient>
        <linearGradient id="sm-face-rgb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5fd0" />
          <stop offset=".5" stopColor="#6fd3ff" />
          <stop offset="1" stopColor="#6ff7a8" />
        </linearGradient>
      </defs>
      <path d="M14 200c6-38 42-54 86-54s80 16 86 54Z" fill="#16252b" />
      <path d="M74 152c8 14 18 22 26 22s18-8 26-22" fill="none" stroke="#2a3f46" strokeWidth="5" strokeLinecap="round" />
      <path d="M86 126h28v24c0 10-28 10-28 0Z" fill="#dfab86" />
      <ellipse cx="59" cy="98" rx="9" ry="13" fill="#eebb96" />
      <ellipse cx="141" cy="98" rx="9" ry="13" fill="#eebb96" />
      <path d="M61 78c0-30 78-30 78 0l-2 34c-4 24-21 36-37 36s-33-12-37-36Z" fill="url(#sm-face-skin)" />
      <path
        d="M52 86c-6-34 14-62 50-62 32-1 54 18 50 50-4-10-12-15-22-13-6-11-22-10-30-3-8-7-22-6-28 3-10 1-17 10-20 25Z"
        fill="url(#sm-face-hair)"
      />
      <path
        d="M58 58c-4-20 10-36 30-38-8 6-11 13-10 22Z M84 32c10-18 40-24 60-8-14-3-28 0-38 10Z M112 30c24-8 46 8 42 34-4-12-14-20-26-22Z M50 74c-6-10-4-22 4-30 0 10 4 18 10 22Z"
        fill="url(#sm-face-hair)"
      />
      <path d="M78 40c10-8 24-10 36-6M104 30c14 0 26 6 32 16" fill="none" stroke="#fff7cf" strokeWidth="3" strokeLinecap="round" opacity=".8" />
      <g stroke="#c4922f" strokeWidth="5" fill="none" strokeLinecap="round">
        <path d={BROWS[expr][0]} />
        <path d={BROWS[expr][1]} />
      </g>
      <Eyes expr={expr} />
      <path d="M100 97q5 10-1 13" fill="none" stroke="#d39a76" strokeWidth="3" strokeLinecap="round" />
      <g className="sm-face-mouth">
        <Mouth expr={expr} />
      </g>
      <g className="sm-face-open">{OPEN}</g>
      <path d="M50 92c-6-56 106-56 100 0" fill="none" stroke="#0c171b" strokeWidth="10" strokeLinecap="round" />
      <rect x="38" y="80" width="22" height="36" rx="9" fill="#0c171b" />
      <rect x="140" y="80" width="22" height="36" rx="9" fill="#0c171b" />
      <rect x="41.5" y="84" width="3" height="28" rx="1.5" fill="url(#sm-face-rgb)" />
      <rect x="155.5" y="84" width="3" height="28" rx="1.5" fill="url(#sm-face-rgb)" />
      <path d="M50 110c4 22 18 30 32 28" fill="none" stroke="#0c171b" strokeWidth="4.5" strokeLinecap="round" />
      <rect x="78" y="132" width="16" height="10" rx="5" fill="#22343b" />
    </svg>
  )
}
