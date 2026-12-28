// The directory belongs to the login. None of its streams touches the sim, the camera or the microphone.
import { memo, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CHANNELS } from '../content/login'
import { character } from '../senses/vtuber/cast'
import { Vtuber } from '../senses/vtuber/Vtuber'
import { fmtInt } from '../ui/format'
import { Icon } from '../ui/icons'
import { DEFAULT_CHANNEL } from './channel'

/** A cabinet playing to an empty room. Only the last reel ever spins. */
function Slots() {
  return (
    <svg className="lg-art" viewBox="-13 -8 260 282" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="lg-gold" x2="0" y2="1">
          <stop stopColor="#fffdab" />
          <stop offset=".25" stopColor="#ffaf26" />
          <stop offset=".55" stopColor="#ffdc51" />
          <stop offset=".9" stopColor="#e86a19" />
          <stop offset="1" stopColor="#ffca4e" />
        </linearGradient>
        <linearGradient id="lg-reel" x2="0" y2="1">
          <stop stopColor="#9b7699" />
          <stop offset=".32" stopColor="#fffad4" />
          <stop offset=".66" stopColor="#fff" />
          <stop offset="1" stopColor="#ac779a" />
        </linearGradient>
        <path id="lg-seven" d="M-19-19H19V-10Q3 5 4 23H-12Q-10 4 6-8H-10V-3H-19Z"
          fill="#ff2348" stroke="#911438" strokeWidth="3" strokeLinejoin="round" />
        <clipPath id="lg-window"><rect x="149" y="105" width="52" height="70" rx="6" /></clipPath>
      </defs>
      <g stroke="#ff6bac" strokeWidth="2" fill="#ff2c8f">
        <path d="M112 120L-20 7L72 121L-44 83L25 160L-60 219L105 190
          L205 266L177 195L290 211L219 135L280 54L158 121L207 0Z"
          opacity=".35" />
        <path d="M32 90Q36 24 112 24Q188 24 192 90Z" fill="#b10660" stroke="url(#lg-gold)" strokeWidth="9" />
        <rect x="203" y="131" width="28" height="21" rx="5" fill="url(#lg-gold)" />
        <path d="M224 142L230 76" stroke="#ffce53" strokeWidth="7" />
        <circle cx="229" cy="73" r="13" />
        <circle cx="225" cy="68" r="4" fill="white" />
      </g>
      <path d="M31 29l4 10 10 4-10 4-4 10-4-10-10-4 10-4ZM188 8l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z"
        fill="#fff5a4" />
      <text x="112" y="71" fontSize="29" fill="#fff1a8" stroke="#68134d" strokeWidth="5" paintOrder="stroke"
        textAnchor="middle" fontWeight="950" letterSpacing="-1" transform="rotate(-5 112 65)">JACKPOT</text>
      <rect x="11" y="80" width="203" height="133" rx="19" fill="#b60858" stroke="url(#lg-gold)" strokeWidth="7" />
      {[0, 1].map((n) => (
        <g key={n} className="lg-bulbs">
          {Array.from({ length: 15 }, (_, i) => (
            <circle key={i} cx={28 + 12 * i} cy={92 + ((i + n) % 2) * 96} r="3.4" />
          ))}
        </g>
      ))}
      <rect x="18" y="99" width="189" height="82" rx="9" fill="#450f34" />
      {[25, 87, 149].map((x) => <rect key={x} x={x} y="105" width="52" height="70" rx="6" fill="url(#lg-reel)" />)}
      <use href="#lg-seven" x="51" y="139" />
      <use href="#lg-seven" x="113" y="139" />
      <g clipPath="url(#lg-window)">
        <g className="lg-spin">
          <use href="#lg-seven" x="175" y="70" />
          {[0, 140].map((dy) => (
            <g key={dy} transform={`translate(175 ${140 + dy})`}>
              <path d="M-11 7L7-19L12 8" stroke="#188853" strokeWidth="4" fill="none" />
              <path d="M7-19Q21-23 21-9Q10-8 7-19" fill="#32ac46" />
              {[-10, 10].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="9" r="11" fill="#fa1444" stroke="#ac0a2c" strokeWidth="2" />
                  <circle cx={x - 3} cy="5" r="3" fill="#fff" />
                </g>
              ))}
            </g>
          ))}
          <use href="#lg-seven" x="175" y="209" />
        </g>
      </g>
      <path d="M12 200H213L225 226V274H0V226Z" fill="#830c52" stroke="#ef9634" strokeWidth="6" />
      <path d="M4 225H222" stroke="#ffd05c" strokeWidth="4" />
      <ellipse cx="174" cy="213" rx="25" ry="7" fill="#ff3071" stroke="#fff58d" strokeWidth="3" />
    </svg>
  )
}

/** Just enough of the build to see how the AI interpreted the prompt. */
function Terminal() {
  return (
    <div className="lg-terminal">
      <span><b>❯</b> add a horse</span>
      <span className="lg-line">1 box, grey,</span>
      <span className="lg-line">as is tradition</span>
      <svg viewBox="0 0 240 109">
        <path d="M0 45H240M0 51H240M0 60H240M0 73H240M0 91H240M120 45V110M90 45L22 110M150 45L218 110
          M60 45L0 74M180 45L240 74"
          stroke="currentColor" opacity=".35" />
        <g className="lg-box" stroke="#e3ebf0" strokeWidth="1.3" strokeLinejoin="round">
          <path d="M78 25L114 9L162 22L126 40Z" fill="#d4d4d4" />
          <path d="M78 25L126 40V88L78 69Z" fill="#acacac" />
          <path d="M162 22L126 40V88L162 66Z" fill="#676767" />
        </g>
      </svg>
    </div>
  )
}

/** Nobody in front of the mic yet. The chair and boom are lit by the same two lights as Miso's room. */
const Studio = memo(function Studio() {
  return (
    <svg className="lg-art lg-studio" viewBox="-150 0 580 290" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="lg-trim">
          <stop stopColor="#ff8bfa" />
          <stop offset=".47" stopColor="#bc7bff" />
          <stop offset="1" stopColor="#5bfff5" />
        </linearGradient>
        <linearGradient id="lg-leather" x2=".2" y2="1">
          <stop stopColor="#45406c" />
          <stop offset="1" stopColor="#131029" />
        </linearGradient>
        <g id="lg-wing" strokeLinejoin="round">
          <path d="M112 107L88 126L47 172L63 299H104L89 202Z" fill="#120e28" />
          <path d="M95 134L61 177L71 254L69 181L93 158Z" fill="url(#lg-trim)" />
          <path d="M53 171L65 262" stroke="#b897ff" opacity=".44" strokeWidth="3" />
        </g>
      </defs>
      <g fill="none" strokeWidth="5" strokeLinecap="round">
        <path d="M-150 0H23V199M-150 104H23M-150 165H23" stroke="#361f59" strokeWidth="12" />
        <path d="M27 0V207M-150 100H23M-150 161H23" stroke="#ff98ff" />
        <path d="M208 44L241 25L274 44V82L241 101L208 82ZM241 101V139L274 158L307 139V101L274 82"
          stroke="#5af7ff" opacity=".7" />
        <path d="M-150 208H430" stroke="#161630" strokeWidth="26" />
        <path d="M-150 197H430" stroke="#56d5f9" />
      </g>
      <path d="M55 299L45 183Q43 170 56 155L80 127L90 77Q94 59 114 56Q140 52 166 56Q186 59 190 77
        L200 127L224 155Q237 170 235 183L225 299Z"
        fill="url(#lg-leather)" stroke="url(#lg-trim)" strokeWidth="5" />
      <path d="M79 130L97 76Q102 68 113 67H167Q178 68 183 76L201 130L186 220H94Z" fill="url(#lg-leather)" />
      <use href="#lg-wing" />
      <use href="#lg-wing" transform="translate(280) scale(-1 1)" />
      <g fill="#100e27" stroke="#685997" strokeWidth="3">
        <path d="M99 127L128 131L123 147L96 144Z M181 127L152 131L157 147L184 144Z" />
        <rect x="94" y="81" width="92" height="36" rx="12" />
        <rect x="90" y="208" width="100" height="54" rx="17" />
      </g>
      <path d="M125 93L140 103L155 93M132 92L140 97L148 92" fill="none" stroke="url(#lg-trim)" strokeWidth="3" />
      <path d="M5 301L43 254L28 231M274 301L237 254L251 231" stroke="#100c25" strokeWidth="26" fill="none" />
      {/* Boom and shock mount */}
      <path d="M440 48L214 177M440 63L216 191" stroke="#100b24" strokeWidth="9" />
      <circle cx="212" cy="185" r="12" fill="#342647" stroke="#100b24" strokeWidth="6" />
      <g transform="translate(211 185) rotate(27)">
        <rect x="-21" y="-14" width="42" height="70" rx="19" fill="#171129" stroke="#6ee4ff" strokeWidth="2" />
        <path d="M-18 23H18M-18 32H18" stroke="#604682" strokeWidth="4" />
        <path d="M-21 15H21" stroke="#65ffef" strokeWidth="5" />
      </g>
    </svg>
  )
})

type Feed = Exclude<keyof typeof CHANNELS, 'you'>

function Caption({ title, name, you = false }: { title: string; name: string; you?: boolean }) {
  return (
    <div className="lg-caption">
      <strong>{title}</strong>
      <div>
        <bdi>{name}</bdi>
        {you ? <b>YOU</b> : (
          <svg width="15" height="15" viewBox="0 0 16 16">
            <path fill="#b589ff" d="M8 0l2 1.7 2.7-.2.7 2.6 2.2 1.5-.9 2.5.9 2.4-2.2 1.5-.7 2.6-2.7-.2L8 16
              l-2-1.6-2.7.2-.7-2.6-2.2-1.5.9-2.4-.9-2.5 2.2-1.5.7-2.6 2.7.2Z" />
            <path d="M4.5 8L7 10.5l4.7-5" fill="none" stroke="#211439" strokeWidth="2" />
          </svg>
        )}
      </div>
    </div>
  )
}

function Live({ id, children }: { id: Feed; children: ReactNode }) {
  const info = CHANNELS[id]
  const [viewers, setViewers] = useState<number>(info.viewers)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = window.setInterval(() => {
      if (document.hidden || reduced.matches) return
      const delta = Math.max(1, Math.round(info.viewers / 3200))
      setViewers(info.viewers + Math.round((Math.random() * 2 - 1) * delta))
    }, id === 'gary' || id === 'slots' ? 6200 : 1300 + info.viewers % 1700)
    return () => window.clearInterval(timer)
  }, [id, info])
  return (
    <div className="lg-feed">
      <div className={`lg-video lg-${id}`}>
        {children}
        <span className="lg-status">LIVE</span>
        <span className="lg-count"><Icon name="eye" /> {fmtInt(viewers)}</span>
      </div>
      <Caption title={info.title} name={'name' in info ? info.name : character(id).name} />
    </div>
  )
}

// Keep the live SVGs out of the typing path. Give the two happy streams different times to laugh.
const Broadcasts = memo(function Broadcasts() {
  return (
    <>
      <Live id="gary"><Vtuber who="gary" mood="bored" previewAt={0} /></Live>
      <Live id="lagsalot"><Vtuber who="lagsalot" mood="frustrated" previewAt={1} /></Live>
      <Live id="chum"><Vtuber who="chum" mood="neutral" voice={{ talk: 0.7 }} previewAt={5} /></Live>
      <Live id="slots"><Slots /></Live>
      <Live id="bigTony"><Vtuber who="bigTony" mood="happy" previewAt={3} /></Live>
      <Live id="code"><Terminal /></Live>
      <Live id="telly"><Vtuber who="telly" mood="happy" previewAt={0} /></Live>
    </>
  )
})

/** A few viewers already like the name. Reuse six hearts even if someone types very fast. */
function Reactions({ name }: { name: string }) {
  const hearts = useRef<HTMLDivElement>(null)
  const last = useRef(name)
  const next = useRef(0)
  useEffect(() => {
    const changed = last.current !== name
    last.current = name
    if (!changed || !name || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const i = next.current++ % 6
    const heart = hearts.current!.children[i]!
    const drift = [12, -7, 5, -15, 20, -2][i]
    heart.animate([
      { transform: 'scale(.25)', opacity: 0 },
      { transform: `translate(${drift / 2}px, -1.4em) scale(1.1)`, opacity: 1, offset: .18 },
      { transform: `translate(${drift}px, -3em) rotate(${drift}deg)`, opacity: 1, offset: .5 },
      { transform: `translate(0, -6em) scale(.7)`, opacity: 0 },
    ], 680)
  }, [name])
  return (
    <div className="lg-hearts" ref={hearts}>
      {['#63ffeb', '#ffa4ef', '#ffe883', '#dfc7ff', '#59fff4', '#ff8cd5'].map((fill) => (
        <svg key={fill} viewBox="0 0 24 24">
          <path d="M12 21L3 12C-2 5 7-1 12 6C17-1 26 5 21 12Z" stroke="#231334" strokeWidth="2" fill={fill} />
        </svg>
      ))}
    </div>
  )
}

export function Channels({ name }: { name: string }) {
  return (
    <div className="lg-directory" aria-hidden>
      <div className="lg-browse">
        <h2><em>Live channels</em> we think you’ll like</h2>
        <span>Sort by <b>Recommended ⌄</b></span>
      </div>
      <div className="lg-page">
        <Broadcasts />
        <div className={`lg-feed lg-mine${name ? ' named' : ''}`}>
          <div className="lg-video">
            <Studio />
            <Reactions name={name} />
            <span className="lg-status">OFFLINE</span>
            <span className="lg-count"><Icon name="eye" /> {CHANNELS.you.waiting}</span>
          </div>
          <Caption title={CHANNELS.you.title} name={name || DEFAULT_CHANNEL} you />
        </div>
      </div>
    </div>
  )
}
