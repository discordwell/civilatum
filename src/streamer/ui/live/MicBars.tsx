// A microphone level as a few bars: the top bar's mic meter, the facecam's corner meter, the Say box's "Talking".
// While the player talks the bars bob (a Say line has no level of its own); silent, they rest low and dim.

const SHAPE = [0.45, 0.75, 1, 0.65, 0.35]

interface MicBarsProps {
  level: number // the microphone's level, 0..1
  talking: boolean
  bars?: number
  height?: number
  off?: boolean // no microphone: the bars sit grey
}

export function MicBars({ level, talking, bars = 4, height = 14, off = false }: MicBarsProps) {
  const lvl = off ? 0 : Math.max(talking ? 0.8 : 0.15, Math.min(1, level))
  return (
    <span className={`sm-mic${talking ? ' talking' : ''}${off ? ' off' : ''}`} style={{ height }} aria-hidden="true">
      {SHAPE.slice(0, bars).map((k, i) => (
        <i key={i} style={{ height: Math.max(3, Math.round(height * k * lvl)), animationDelay: `${-i * 0.11}s` }} />
      ))}
    </span>
  )
}
