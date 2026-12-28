import { memo } from 'react'
import { CHANNEL_TEXT } from '../content/login'

/** A cabinet playing to an empty room. Only the last reel ever spins. */
export const Slots = memo(function Slots({ pull }: { pull: boolean }) {
  return (
    <svg className={pull ? 'lg-art lg-pull' : 'lg-art'} viewBox="-13 -8 260 282" preserveAspectRatio="xMidYMax meet">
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
        <g className="lg-lever">
          <path d="M224 142L230 76" stroke="#ffce53" strokeWidth="7" />
          <circle cx="229" cy="73" r="13" />
          <circle cx="225" cy="68" r="4" fill="white" />
        </g>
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
})

/** First the box, then four wheels. The box gets the speed. */
export const Terminal = memo(function Terminal({ step, done }: { step: number; done: boolean }) {
  const { ask, did } = CHANNEL_TEXT.prompts[step]!
  const wheels = step === 2 || (step === 1 && done)
  const gone = step === 2 && done
  return (
    <div className="lg-terminal" data-step={step}>
      <div className="lg-console">
        <div><b>❯ </b><span key={step} className="lg-command">{ask}</span></div>
        {done && <div>{did}</div>}
      </div>
      <svg viewBox="0 0 240 108" preserveAspectRatio="xMidYMax meet">
        <path d="M0 45H240M0 51H240M0 60H240M0 73H240M0 91H240M120 45V110M90 45L22 110M150 45L218 110
          M60 45L0 74M180 45L240 74"
          stroke="currentColor" opacity=".35" />
        {wheels && (
          <g className="lg-wheels">
            {[[70, 69], [165, 64], [92, 90], [147, 88]].map(([x, y]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <ellipse rx="13" ry="15" fill="#071419" stroke="#76abae" strokeWidth="2" />
                <ellipse cx="2" rx="7" ry="9" fill="#adc9cb" stroke="#444e57" strokeWidth="2" />
                <circle cx="3" r="3" fill="#182732" />
              </g>
            ))}
          </g>
        )}
        {(step > 0 || done) && (
          <g className={gone ? 'lg-gone' : 'lg-box'} stroke="#e3ebf0" strokeWidth="1.3" strokeLinejoin="round">
            <path d="M78 21L114 5L162 18L126 36Z" fill="#d4d4d4" />
            <path d="M78 21L126 36V80L78 61Z" fill="#acacac" />
            <path d="M162 18L126 36V80L162 58Z" fill="#676767" />
          </g>
        )}
      </svg>
    </div>
  )
})

/** Nobody in front of the mic yet. The chair and boom are lit by the same two lights as Miso's room. */
export const Studio = memo(function Studio() {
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
