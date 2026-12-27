import { DeckFrame, type SlideProps } from './DeckFrame'

function Binoculars() {
  return (
    <g transform="translate(875 92) rotate(-8)" stroke="#20233b" strokeWidth="5">
      <rect x="-41" y="-22" width="82" height="33" rx="8" fill="#96653a" />
      <circle r="11" cy="-8" fill="#ffc651" />
      {[-1, 1].map(sign => (
        <g key={sign} transform={`translate(${sign * 57} 0)`}>
          <rect x="-31" y="-66" width="62" height="36" rx="10" fill="#425777" />
          <path d="M-31-49H31L49 0H-49Z" fill="#537392" />
          <circle r="49" fill="#38475d" />
          <circle r="39" fill="#fffdf3" stroke="#93bfcd" />
          <circle r="22" cx="-14" cy="7" fill="#81482f" />
          <circle r="10" cx="-17" cy="10" fill="#171829" />
          <circle r="7" cx="-8" cy="-3" fill="white" stroke="none" />
          <path d="M-23-21Q4-37 24-16" fill="none" stroke="#d2eef4" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

const colors = ['#ca422e', '#3571ae', '#855189', '#b9642b']
const point = (angle: number, r: number) => [Math.sin(angle) * r, -Math.cos(angle) * r].join(' ')

export function PieSlide({ script, line }: SlideProps) {
  const { slices } = script
  let angle = 0
  return (
    <DeckFrame page="pie">
      <Binoculars />
      <g transform="translate(298 357)">
        {slices.map(({ label, share }, i) => {
          const start = angle
          angle += share * 2 * Math.PI
          const shift = point((start + angle) / 2, line.at === i && share < 1 ? 14 : 0)
          const arc = `M0 0L${point(start, 201)}A201 201 0 ${share > .5 ? 1 : 0} 1 ${point(angle, 201)}Z`
          return (
            <g key={label} transform={`translate(${shift})`} stroke="#fff9ec" strokeWidth="4" fill={colors[i]}
              opacity={line.at === i ? 1 : .46} className={line.at === i ? 'cx-shadow' : undefined}>
              {share >= 1 ? <circle r="201" /> : <path d={arc} />}
            </g>
          )
        })}
      </g>
      {slices.map(({ label }, i) => {
        const active = line.at === i
        const y = 365 + (i - (slices.length - 1) / 2) * 95
        return (
          <g key={label} transform={`translate(552 ${y})`}>
            {active && <path d="M-24 0L16-40H439V40H16Z" fill="#fffdf5" stroke={colors[i]} strokeWidth="4" />}
            <rect x="25" y="-18" width="36" height="36" fill={colors[i]} />
            <text x="86" y={active ? 16 : 11} fontSize={active ? 48 : 33} fontWeight={active ? 820 : 550}>
              {label}
            </text>
          </g>
        )
      })}
    </DeckFrame>
  )
}
