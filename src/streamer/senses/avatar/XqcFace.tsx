// "This is you": the cartoon xQc in the facecam, wearing the player's expression (brief, 2026-12-14: "a cartoon
// version of XQC's face, basically showing, 'This is you,' and then your expression"). An original caricature drawn for
// this game: a lanky blond streamer in a gaming headset with a wide, elastic mouth, in front of his gaming chair.
//
// React draws the SVG once. One animation-frame loop reads the latest pose and mood, moves the rig on its springs and
// writes the changed attributes straight onto the elements, so a camera's 30 readings a second never re-render React.
import { useEffect, useId, useMemo, useRef } from 'react'
import { AT_REST, CARTOON, Wearing, dresser, ownParts, type Worn } from '../stuff/Wearing'
import type { StuffId } from '../stuff/types'
import { PARTS, paint, type Paint, type PartId } from './paint'
import { goneAside, restingMotion, rigTarget, slide, stepRig, type RigMotion } from './rig'
import type { FaceMood, FaceVoice, PoseFeed, PoseInput } from './types'

export type XqcFaceProps = {
  /** The player's face: a pose, or a reader called once per drawn frame. Left out, the mood's idle plays. */
  pose?: PoseFeed
  /** Sets the idle, the colour of the face and the posture. Default neutral. */
  mood?: FaceMood
  /** Talking and yelling, from the microphone or the Say box. */
  voice?: FaceVoice
  /** Freeze the face at this many seconds into its idle, settled: for screenshots and tests. */
  at?: number
  className?: string
  /** The accessible name. */
  label?: string
  /** Cut out of the room behind, with a pale edge, for standing over the stream. */
  cut?: boolean
  /** Cut out at the left edge of the stream: he goes and comes over that one. */
  left?: boolean
  /** What he has bought and wears (senses/stuff), and what it moves by, read once per drawn frame. */
  wears?: readonly StuffId[]
  worn?: () => Worn
  /** The colour of the pale edge. */
  edge?: string
}
const NOTHING: readonly StuffId[] = []

/** A pose reader that throws or returns junk must never take the facecam down: it reads as "no pose". */
export function readPose(feed: PoseFeed | undefined): PoseInput | null {
  if (feed === undefined) return null
  if (typeof feed !== 'function') return feed
  try {
    return feed() ?? null
  } catch {
    return null
  }
}

/** The facecam's framing: head and shoulders, and closer in when the window is small so the face still reads. */
const WIDE = '10 -6 220 183'
/** With things on him it goes down to where they stand (as CUT does), and with a hat further up. */
const FLOOR = 187
const HATTED = -24
const TIGHT = '30 6 180 150'
const TIGHT_BELOW_PX = 160
/** Cut out: head and shoulders, the hair and what flies off a rage inside it, in the sticker's shape (desk/grid.ts FACE_WIDE). */
const CUT = '24 -22 192 209'

/** The pale edge of a face cut out of its room, `wide` units of its drawing. */
export function CutEdge({ id, wide, color = '#fff6df' }: { id: string; wide: number; color?: string }) {
  return (
    <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
      <feMorphology in="SourceAlpha" operator="dilate" radius={wide} />
      <feGaussianBlur stdDeviation={wide * 0.16} />
      <feComponentTransfer>
        <feFuncA type="linear" slope="4" intercept="-1" />
      </feComponentTransfer>
      <feComposite in2="SourceAlpha" operator="over" result="a" />
      <feFlood floodColor={color} />
      <feComposite in2="a" operator="in" />
      <feMerge>
        <feMergeNode />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  )
}

const finite = (x: number | undefined) => (x !== undefined && Number.isFinite(x) ? x : undefined)

/** JSX spells SVG attributes in camelCase; paint() writes them as the DOM does. */
const jsx = (attrs: Record<string, string>) => {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(attrs)) out[k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v
  return out
}

export function XqcFace({ pose, mood = 'neutral', voice, at, className, label = 'This is you', cut = false, left, wears = NOTHING, worn, edge }: XqcFaceProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const props = useRef({ pose, mood, voice, at, left, worn })
  props.current = { pose, mood, voice, at, left, worn }
  const on = wears.join()
  // The first frame is drawn by React (and by a server render), so the face is right before the loop starts.
  const first = useMemo(() => {
    const t = finite(at) ?? 0
    return paint(rigTarget(readPose(pose), mood, voice ?? {}, t), t)
  }, [])
  useEffect(() => {
    const root = svg.current
    if (!root) return
    const els = new Map<PartId, Element[]>()
    const dress = dresser(root)
    for (const el of ownParts(root)) {
      const part = PARTS.find((p) => p === el.getAttribute('data-part'))
      if (part) els.set(part, [...(els.get(part) ?? []), el])
    }
    const shown = new Map<PartId, Record<string, string>>(PARTS.map((p) => [p, { ...first[p] }]))
    const apply = (next: Paint) => {
      for (const p of PARTS) {
        const el = els.get(p)
        const had = shown.get(p)
        if (!el || !had) continue
        for (const [k, v] of Object.entries(next[p])) {
          if (had[k] === v) continue
          for (const x of el) x.setAttribute(k, v)
          had[k] = v
        }
      }
    }
    const fit = () => {
      if (cut) return root.setAttribute('viewBox', CUT)
      const { width: w, height: h } = root.getBoundingClientRect()
      if (h > 0 && on !== '') {
        const top = on.split(',').includes('hat') ? HATTED : -6
        const tall = Math.max(FLOOR - top, (220 * h) / w)
        return root.setAttribute('viewBox', `${120 - (tall * w) / h / 2} ${FLOOR - tall} ${(tall * w) / h} ${tall}`)
      }
      // A window wider than the framing shows more room, never less of the face.
      const wide = h > 0 && w / h > 220 / 183 ? `${120 - (183 * w) / h / 2} -6 ${(183 * w) / h} 183` : WIDE
      root.setAttribute('viewBox', w > 0 && w < TIGHT_BELOW_PX ? TIGHT : wide)
    }
    fit()
    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    resized?.observe(root)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let motion: RigMotion | null = null
    const start = performance.now()
    let last = start
    let raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const p = props.current
      const frozen = finite(p.at)
      const t = frozen ?? (now - start) / 1000
      const target = rigTarget(readPose(p.pose), p.mood, p.voice ?? {}, t, p.left)
      if (frozen !== undefined || !motion) motion = restingMotion(target)
      else stepRig(motion, target, (now - last) / 1000)
      last = now
      const next = paint(motion.at, t, { still: reduce?.matches ?? false })
      const x = slide(motion.at.roll + motion.at.slump * 4, 120, { cut, left: p.left ?? false, laden: on !== '' }) + goneAside(motion.at, 200, p.left)
      const w = on === '' ? AT_REST : (p.worn?.() ?? AT_REST)
      // He ends sooner than a VTuber does, and may not be seen from below.
      next.who.transform = `translate(${(x + w.jolt * 0.56).toFixed(1)} ${(-w.lift * 0.24).toFixed(1)}) ${next.who.transform}`
      apply(next)
      if (on !== '') dress(w, t, reduce?.matches ? 0 : 1)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      resized?.disconnect()
    }
  }, [first, cut, on, left])

  const a = (p: PartId) => ({ 'data-part': p, ...jsx(first[p]) })
  const u = (name: string) => `url(#${id}-${name})`
  return (
    <svg
      ref={svg}
      className={className}
      viewBox={cut ? CUT : WIDE}
      preserveAspectRatio={cut ? 'xMidYMax meet' : 'xMidYMax slice'}
      role="img"
      aria-label={label}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      <defs>
        <radialGradient id={`${id}-room`} gradientUnits="userSpaceOnUse" cx="120" cy="56" r="190">
          <stop offset="0" stopColor="#2d5157" />
          <stop offset=".7" stopColor="#102429" />
          <stop offset="1" stopColor="#0a1a1e" />
        </radialGradient>
        <radialGradient id={`${id}-glowA`}>
          <stop offset="0" stopColor="#b36bff" stopOpacity=".47" />
          <stop offset=".25" stopColor="#b36bff" stopOpacity=".39" />
          <stop offset=".6" stopColor="#b36bff" stopOpacity=".12" />
          <stop offset="1" stopColor="#b36bff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glowB`}>
          <stop offset="0" stopColor="#4fd6e8" stopOpacity=".37" />
          <stop offset=".25" stopColor="#4fd6e8" stopOpacity=".29" />
          <stop offset=".6" stopColor="#4fd6e8" stopOpacity=".12" />
          <stop offset="1" stopColor="#4fd6e8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-chair`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#344b53" />
          <stop offset="1" stopColor="#152227" />
        </linearGradient>
        <linearGradient id={`${id}-wing`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22333a" />
          <stop offset="1" stopColor="#0c1518" />
        </linearGradient>
        <linearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="92" y1="58" x2="148" y2="150">
          <stop offset="0" stopColor="#fcdcc0" />
          <stop offset="1" stopColor="#eab089" />
        </linearGradient>
        <linearGradient id={`${id}-neck`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d99a74" />
          <stop offset=".5" stopColor="#e9b08b" />
        </linearGradient>
        <linearGradient id={`${id}-hair`} gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="88">
          <stop offset="0" stopColor="#fff3b8" />
          <stop offset=".45" stopColor="#f6d46e" />
          <stop offset="1" stopColor="#d9a63c" />
        </linearGradient>
        <linearGradient id={`${id}-hairBack`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d7a43d" />
          <stop offset="1" stopColor="#a87a26" />
        </linearGradient>
        <linearGradient id={`${id}-hoodie`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#26393f" />
          <stop offset="1" stopColor="#111b1f" />
        </linearGradient>
        <linearGradient id={`${id}-rgb`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff5fd0" />
          <stop offset=".5" stopColor="#6fd3ff" />
          <stop offset="1" stopColor="#6ff7a8" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} gradientUnits="userSpaceOnUse" x1="124" y1="0" x2="154" y2="0">
          <stop offset="0" stopColor="#a8583c" stopOpacity="0" />
          <stop offset="1" stopColor="#a8583c" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={`${id}-flush`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff3b2f" stopOpacity="0" />
          <stop offset=".16" stopColor="#ff3b2f" stopOpacity=".8" />
          <stop offset="1" stopColor="#d9141f" stopOpacity=".95" />
        </linearGradient>
        <clipPath id={`${id}-face`}>
          <path {...a('face-clip')} />
        </clipPath>
        <clipPath id={`${id}-mouth`}>
          <path {...a('mouth-clip')} />
        </clipPath>
        <clipPath id={`${id}-eyeL`}>
          <ellipse {...a('eyeL-clip')} cx="105" cy="93" rx="8.2" />
        </clipPath>
        <clipPath id={`${id}-eyeR`}>
          <ellipse {...a('eyeR-clip')} cx="135" cy="93" rx="8.2" />
        </clipPath>
      </defs>

      {/* The room: a dark studio with the RGB setup glowing behind. */}
      {!cut && (
        <>
          <rect x="-300" y="-20" width="840" height="240" fill={u('room')} />
          <circle cx="4" cy="26" r="104" fill={u('glowA')} />
          <circle cx="242" cy="20" r="110" fill={u('glowB')} />
        </>
      )}
      {cut && <CutEdge id={`${id}-edge`} wide={2.6} color={edge} />}

      <g filter={cut ? u('edge') : undefined}>
      {/* The gaming chair: what is left when nobody is in view. */}
      <g {...a('chair')}>
        <path d="M120 12C150 12 167 20 169 40C170 57 164 73 162 90C177 99 191 113 195 140L199 200H41L45 140C49 113 63 99 78 90C76 73 70 57 71 40C73 20 90 12 120 12Z" fill={u('chair')} stroke="#5d7b84" strokeOpacity=".45" strokeWidth="1.2" />
        <path d="M78 90C63 99 49 113 45 140L41 200H76L80 122C80 108 82 97 78 90ZM162 90C177 99 191 113 195 140L199 200H164L160 122C160 108 158 97 162 90Z" fill={u('wing')} />
        <path d="M83.5 90C80 72 78 53 82 39C86 27 99 20.5 111 19.5M156.5 90C160 72 162 53 158 39C154 27 141 20.5 129 19.5" fill="none" stroke="#e2702f" strokeOpacity=".8" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="86" y="62" width="7" height="15" rx="3.5" fill="#081014" />
        <rect x="147" y="62" width="7" height="15" rx="3.5" fill="#081014" />
        <rect x="98" y="31" width="44" height="24" rx="11" fill="#3b525a" />
        <path d="M76 200V170C76 160 84 156 94 156H146C156 156 164 160 164 170V200Z" fill="#26383f" />
        <path d="M80 162C84 158 90 157.5 96 157.5H144C150 157.5 156 158 160 162" fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="1.5" />
        <path d="M102 34.5H138" stroke="#fff" strokeOpacity=".12" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      <g {...a('who')}>
        {/* Lanky: narrow shoulders in a hoodie, a long neck. */}
        <path d="M54 200C58 175 77 162 102 157L138 157C163 162 182 175 186 200Z" fill={u('hoodie')} />
        <path d="M95 163C92 150 104 144 120 144C136 144 148 150 145 163C136 156 104 156 95 163Z" fill="#2f454d" />
        <path d="M108.5 124L107.5 160Q120 167 132.5 160L131.5 124Z" fill={u('neck')} />
        <path d="M117.5 153q3-3.2 6 0" fill="none" stroke="#c4835f" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M110 164L107 189M130 164L133 189" stroke="#dfe8ea" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />
        <rect x="104.6" y="187" width="4.4" height="7" rx="1.6" fill="#9fb2b8" />
        <rect x="131" y="187" width="4.4" height="7" rx="1.6" fill="#9fb2b8" />

        <g {...a('head')}>
          <path d="M84 108C71 80 76 36 112 22C150 10 175 46 157 108Z" fill={u('hairBack')} />
          <path {...a('face')} fill={u('skin')} />
          <g clipPath={u('face')}>
            <rect x="120" y="40" width="40" height="160" fill={u('shade')} />
            <path d="M86 76C104 68 126 60 154 60L154 68C128 68 106 78 86 90Z" fill="#b0603c" opacity=".2" />
            <rect {...a('tint')} x="80" y="40" width="80" height="160" fill="#ff5a3c" />
            <rect {...a('flush')} x="80" width="80" fill={u('flush')} />
          </g>
          <path d="M151.2 66C153 78 153 90 151.5 99C150.6 106 148.5 112 146 117" fill="none" stroke="#7fe3ff" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />

          <g {...a('features')}>
            <path {...a('bags')} d="M98.5 101.5q6.5 3.6 13 0M128.5 101.5q6.5 3.6 13 0" fill="none" stroke="#b8846c" strokeWidth="1.4" strokeLinecap="round" />
            <g {...a('blush')}>
              <ellipse cx="97" cy="110" rx="7.5" ry="4" fill="#ff7d8c" />
              <ellipse cx="143" cy="110" rx="7.5" ry="4" fill="#ff7d8c" />
            </g>
            {(['L', 'R'] as const).map((s) => (
              <g key={s}>
                <ellipse {...a(`eye${s}-white`)} cx={s === 'L' ? 105 : 135} cy="93" rx="8.2" fill="#fbf7f1" />
                <g clipPath={u(`eye${s}`)}>
                  <g {...a(`eye${s}-pupil`)}>
                    <circle r="4" fill="#2f5a70" />
                    <circle r="2.2" fill="#0d171c" />
                    <circle cx="-1.3" cy="-1.5" r="1.1" fill="#fff" />
                  </g>
                  <path {...a(`eye${s}-cap`)} fill={u('skin')} stroke="#2b1d17" strokeWidth="2.4" />
                  <path {...a(`eye${s}-cheek`)} fill={u('skin')} stroke="#b77a5c" strokeWidth="1.6" />
                </g>
                <path {...a(`eye${s}-lid`)} fill="none" stroke="#2b1d17" strokeLinecap="round" />
              </g>
            ))}
            <g {...a('nose')}>
              <ellipse cx="120.5" cy="114.2" rx="5.5" ry="1.7" fill="#b8704f" opacity=".3" />
              <path d="M117.5 91C118.5 98 120.5 105 124.5 109.5C126 113 122 115 117.6 113" fill="none" stroke="#c27b57" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="121.6" cy="110" r="1.9" fill="#fff" opacity=".35" />
              <path d="M119.4 95.5q1.4 5 3.6 9.2" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" />
            </g>
            <path {...a('mouth')} fill="#4a1420" />
            <g clipPath={u('mouth')}>
              <ellipse {...a('tongue')} fill="#e5636f" />
              <path {...a('teeth-top')} fill="#fffdf8" />
              <path {...a('teeth-bottom')} fill="#f1ebe1" />
            </g>
            <path {...a('mouth-line')} fill="none" stroke="#7a3a2e" strokeWidth="1.9" strokeLinejoin="round" />
            <path {...a('creases')} fill="none" stroke="#c78a68" strokeWidth="1.6" strokeLinecap="round" />
            <g transform="translate(95 96)">
              <path {...a('tearL')} d="M0-3C1.8-.5 2.4 1 2.4 2A2.4 2.4 0 0 1-2.4 2C-2.4 1-1.8-.5 0-3Z" fill="#8fd8ff" stroke="#fff" strokeWidth=".6" />
            </g>
            <g transform="translate(145 96)">
              <path {...a('tearR')} d="M0-3C1.8-.5 2.4 1 2.4 2A2.4 2.4 0 0 1-2.4 2C-2.4 1-1.8-.5 0-3Z" fill="#8fd8ff" stroke="#fff" strokeWidth=".6" />
            </g>
          </g>

          {/* The hair: a tousled blond mop with a fringe swept across the forehead to the left. */}
          <g {...a('hair')}>
            <path
              d="M84 84L82 80Q72 80 68 73Q75 73 77 66C74 52 79 40 88 32Q86 22 95 18Q101 11 111 13Q119 7 129 10Q141 8 148 16Q160 17 162 29C167 40 168 54 164 64Q171 69 173 76Q166 78 160 80L156 82L153 72Q150 60 142 57Q137 56 136 57Q135 63 131 68Q129 60 122 60Q118 68 112 76Q110 66 104 65Q97 74 90 88Q90 77 88 72Z"
              fill={u('hair')}
            />
            <path d="M114 13Q115 1 127-3Q122 5 131 11Z" fill={u('hair')} />
            <path d="M118 38C114 48 110 58 104 67M138 32C136 44 131 53 125 62M100 42C96 54 93 64 91 76M150 30C152 40 152 50 150 60" fill="none" stroke="#d29d33" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
            <path d="M96 30C108 22 126 19 144 24M88 48C96 39 108 35 120 35" fill="none" stroke="#fff8d8" strokeWidth="2.6" strokeLinecap="round" opacity=".85" />
          </g>

          {(['L', 'R'] as const).map((s) => (
            <g key={s} {...a(`brow${s}-g`)}>
              <path {...a(`brow${s}`)} fill="none" stroke="#8a5a14" strokeWidth="5.2" strokeLinecap="round" />
              <path
                {...a(`pop${s}`)}
                d={s === 'L' ? 'M98 88l-3 6M105 87v7M112 88l3 6' : 'M128 88l-3 6M135 87v7M142 88l3 6'}
                fill="none"
                stroke="#fff6cf"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* The headset: band over the hair, two cups with an RGB strip, and the boom mic. */}
          <path d="M82 100C75 -8 165 -8 158 100" fill="none" stroke="#111d22" strokeWidth="7" strokeLinecap="round" />
          <path d="M88 56C92 22 148 22 152 56" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="2" strokeLinecap="round" />
          <rect x="71" y="79" width="21" height="42" rx="9.5" fill="#0c171b" />
          <rect x="148" y="79" width="21" height="42" rx="9.5" fill="#0c171b" />
          <rect x="73.8" y="85" width="3.2" height="30" rx="1.6" fill={u('rgb')} />
          <rect x="163" y="85" width="3.2" height="30" rx="1.6" fill={u('rgb')} />
          <path d="M80 118C79 134 88 143 99 143" fill="none" stroke="#0c171b" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="95" y="138.5" width="13" height="9" rx="4.5" fill="#22343b" />

          {/* Rage: a vein mark that throbs, and steam from the ears. */}
          <g {...a('vein')}>
            <path d="M-6-2Q-2-2-2-6M2-6Q2-2 6-2M6 2Q2 2 2 6M-2 6Q-2 2-6 2" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            <path d="M-6-2Q-2-2-2-6M2-6Q2-2 6-2M6 2Q2 2 2 6M-2 6Q-2 2-6 2" fill="none" stroke="#ff2f45" strokeWidth="2.8" strokeLinecap="round" />
          </g>
          {([0, 1, 2, 3] as const).map((i) => (
            <g key={i} {...a(`steam${i}`)} fill="#f4f8f8">
              <circle r="1" />
              <circle cx=".9" cy=".5" r=".75" />
              <circle cx="-.85" cy=".55" r=".7" />
            </g>
          ))}
          <path
            {...a('shout')}
            d="M70 110l-12-5M68 123H54M70 136l-12 5M170 110l12-5M172 123h14M170 136l12 5"
            fill="none"
            stroke="#ffd15c"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      </g>
      {on !== '' && <Wearing who="you" ids={wears} id={(name) => `${id}-${name}`} units={CARTOON} flip={left} room={!cut} />}
      </g>
    </svg>
  )
}
