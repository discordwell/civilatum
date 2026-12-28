import { Slots } from '../identity/ChannelArt'

const line = '#251635'

// The two channels that had their cameras off at login.
export function Dave({ at, awake }: { at: number; awake: boolean }) {
  const bob = Math.sin(at * 6)
  return <>
    <div className="ln-machine">
      <Slots pull={false}/>
      <svg viewBox="0 0 100 80" fill={line} stroke={line} strokeWidth="6" strokeLinecap="round">
        <path d="M72 0C138 104 9 99 28 50" fill="none"/>
        <g transform={`translate(30 44) rotate(${12 * bob})`}>
          <path d="M-9 -19V-32M9 -19V-32" stroke="white"/>
          <path d="M-15 -19H15V-7Q0 12 -15 -7Z"/>
          <path d="M-12 -14H12" stroke="#a794cb" strokeWidth="3"/>
        </g>
      </svg>
    </div>
    <svg className="ln-dave" viewBox="0 0 200 205" stroke={line} strokeWidth="5" strokeLinejoin="round">
      <path d="M14 218Q24 164 96 163Q178 163 188 218" fill="#8b62e4"/>
      <path d="M56 180L28 208M147 180L173 208" stroke="#d4c5fb" strokeWidth="13"/>
      <g transform={`rotate(${awake ? -7 + bob * 3 : 4} 100 153)`}>
        <path d="M38 74Q9 16 71 51H126Q187 13 159 74L182 140Q142 189 95 186Q35 178 15 132Z" fill="#a396b2"/>
        <path d="M43 62L42 44L61 55M142 53L161 44L155 66" fill="#fc91a4" strokeWidth="3"/>
        <path d="M19 132Q59 147 91 111Q125 142 179 132Q115 230 19 132Z" fill="#fff0de" stroke="none"/>
        {[58, 130].map(x => <g key={x} transform={`translate(${x} 109)`}>
          <ellipse rx="36" ry="30" fill="#4e415f" stroke="none"/>
          <ellipse rx="21" ry={awake ? 22 : 15} fill="#fff"/>
          <circle cx="-5" cy="1" r="10" fill={line}/>
          <circle cx="-9" cy="-4" r="4" fill="white" stroke="none"/>
        </g>)}
        <path d="M76 132Q70 120 93 120T108 132Q90 153 76 132Z" fill={line}/>
        <ellipse cx="92" cy="158" rx={awake ? 18 : 9} ry={awake ? 13 + bob * 5 : 10} fill="#8f254e"/>
        <path d="M39 68Q13 14 87 18Q162 8 152 61Q146 80 104 64Q94 56 83 66Q57 81 39 68Z" fill="#54cfff"/>
        <path d="M44 42Q60 58 74 40M110 40Q129 56 141 36" strokeLinecap="round" fill="none"/>
        <path d="M39 46Q14 49 21 86M154 48Q178 47 173 87" fill="none" strokeWidth="10"/>
        {[20, 176].map(x => <rect key={x} x={x - 10} y="86" width="20" height="46" rx="10" fill="#ffce2c"/>)}
      </g>
    </svg>
  </>
}

export function Box({ at, done }: { at: number; done: boolean }) {
  return <svg className="ln-box" viewBox="0 0 190 196" stroke="#131d32" strokeWidth="5" strokeLinejoin="round">
    <path d="M18 205L23 158L137 136L170 157L177 204" fill="#484993"/>
    <g transform={`rotate(${Math.sin(at * 4) * 4 + (done ? 8 : -5)} 100 150)`}>
      <path d="M20 55L131 62V176L20 160Z" fill="#c9d6df"/>
      <path d="M131 62L167 43V151L131 176Z" fill="#757eaa"/>
      <path d="M20 55L63 36L167 43L131 62Z" fill="#fffaff"/>
      <path d="M19 101V58C19 -9 155 -14 155 64V102" strokeWidth="12" fill="none"/>
      {[18, 147].map(x => <rect key={x} x={x - 13} y="85" width="26" height="50" rx="9" fill="#52edff"/>)}
      <path d="M39 82L118 89V149L39 140Z" fill="#10152e"/>
      <path d={done ? 'M50 100L66 113L50 123M80 124H108' : 'M60 98V116M92 100V119'}
        stroke="#5affc2" strokeWidth="8" fill="none"/>
      <path d="M147 130Q136 160 105 148" fill="none"/>
      <rect x="84" y="142" width="26" height="12" rx="6" fill="#707ea1"/>
    </g>
  </svg>
}
