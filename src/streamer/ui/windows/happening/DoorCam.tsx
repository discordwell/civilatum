// The camera of his doorbell: who leans on it, and who it was once he has shouted something at the door.
import type { ReactElement } from 'react'
import type { Scene } from '../../../sim/systems/happening/types'
import type { GameState } from '../../../sim/types'
import { Tile, saysNow } from './Tile'
import { INK } from './walkers'

const hall = (
  <g strokeWidth="3">
    <path fill="#c9b79c" d="M0 0H260V190H0Z" stroke="none" />
    <path fill="#a98f70" d="M0 150Q130 118 260 150V190H0Z" />
    <path fill="#7a5a44" d="M92 134V46Q130 32 168 46V134Q130 126 92 134Z" />
    <path fill="none" stroke="#5b4030" d="M102 126V54Q130 44 158 54V126M130 48V124" />
    <circle cx="160" cy="92" r="4" fill="#ffd45c" />
    <path fill="#8f3f4a" d="M84 146Q130 130 176 146L190 160Q130 142 70 160Z" />
    <path fill="none" stroke="#a5937a" d="M0 40Q46 26 92 34M168 34Q214 26 260 40" />
  </g>
)

const eye = (x: number, y: number, look = 0): ReactElement => (
  <g key={x}>
    <ellipse cx={x} cy={y} rx="11" ry="13" fill="#fff" />
    <circle cx={x + look} cy={y + 2} r="5" />
  </g>
)

/** They press the bell: a thumb, an eye, and then an ear. */
const thumb = (
  <g>
    <path fill="#f0b48c" d="M20 200C10 90 60 8 140 14C214 20 246 96 236 200Z" />
    <path fill="none" stroke="#d08c62" strokeWidth="6" d="M70 150C66 90 96 52 138 54C182 56 200 98 196 150M92 160C88 112 108 78 138 80C168 82 178 118 176 160M114 168C112 132 122 104 138 106C156 108 158 136 156 168" />
  </g>
)
const peep = (
  <g>
    <path fill="#e8a983" d="M0 0H260V190H0Z" stroke="none" />
    <path fill="none" stroke="#7a4520" strokeWidth="16" d="M36 40Q120 -6 214 34" />
    <path fill="#fff" strokeWidth="7" d="M22 104Q126 10 238 104Q126 184 22 104Z" />
    <circle cx="130" cy="98" r="42" fill="#5fa8d8" />
    <circle cx="130" cy="98" r="20" />
    <circle cx="116" cy="84" r="9" fill="#fff" stroke="none" />
  </g>
)
const ear = (
  <g>
    <path fill="#e8a983" d="M0 0H260V190H0Z" stroke="none" />
    <path fill="#7a4520" d="M-6 -6H266V34Q200 12 150 28Q92 6 -6 44Z" />
    <path fill="#f3bd98" strokeWidth="7" d="M92 150C40 96 74 18 142 24C214 30 212 100 172 122C148 136 160 164 128 174Q104 176 92 150Z" />
    <path fill="none" strokeWidth="7" d="M96 92C98 50 170 44 174 84C176 110 142 112 138 136M118 96Q142 78 150 96" />
  </g>
)

const boxes = (x: number, y: number, n: number): ReactElement => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${x + ((i * 7) % 5) - 2} ${y - i * 19})`}>
        <path fill={i % 3 === 1 ? '#f6e3c0' : '#fff4dc'} d="M0 0H104V17H0Z" />
        <path stroke="#d8433a" strokeWidth="5" d="M12 9H60" />
      </g>
    ))}
  </g>
)
const courier = (
  <g>
    <path fill="#d8433a" d="M34 200Q40 134 92 132Q144 134 150 200Z" />
    <ellipse cx="92" cy="92" rx="40" ry="44" fill="#ffcfa6" />
    <path fill="#e8915c" stroke="none" d="M60 104h6v4h-6zM70 110h5v4h-5zM112 104h6v4h-6z" />
    <path fill="#d8433a" d="M48 76Q46 36 92 34Q138 36 136 76L160 84Q92 60 48 76Z" />
    <path fill="#fff" strokeWidth="3" d="M78 44H106V62H78Z" />
    {eye(78, 88, 3)}
    {eye(108, 88, 3)}
    <path fill="#fff" d="M74 112Q92 124 114 112Q108 130 92 130Q78 130 74 112Z" />
    {boxes(146, 170, 10)}
    <path fill="#ffcfa6" d="M134 156Q150 146 164 158L158 172Q142 174 134 156Z" />
  </g>
)
const buried = (
  <g>
    {boxes(-20, 176, 10)}
    {boxes(80, 184, 10)}
    {boxes(178, 178, 10)}
    <path fill="#ffcfa6" d="M96 72H164V104H96Z" />
    {eye(114, 86)}
    {eye(146, 86)}
    <path fill="#d8433a" d="M92 74V60H168V74Z" />
  </g>
)
/** With the glass she listens with. */
const olsen = (
  <g>
    <path fill="#e58bb0" d="M40 200Q46 138 112 134Q180 138 186 200Z" />
    <path fill="#fff" d="M96 136L112 166L130 136Z" />
    <ellipse cx="112" cy="92" rx="46" ry="48" fill="#ffdcc0" />
    <g fill="#9fb7d9" strokeWidth="4">
      <path d="M58 58a15 13 0 1 1 30 0a15 13 0 1 1-30 0M78 38a15 13 0 1 1 30 0a15 13 0 1 1-30 0M108 34a15 13 0 1 1 30 0a15 13 0 1 1-30 0M136 52a15 13 0 1 1 30 0a15 13 0 1 1-30 0" />
      <path fill="none" stroke="#fff" d="M66 58H80M86 38H100M116 34H130M144 52H158" />
    </g>
    <path fill="#fff" strokeWidth="6" d="M66 92a20 20 0 1 0 40 0a20 20 0 1 0-40 0M118 92a20 20 0 1 0 40 0a20 20 0 1 0-40 0M106 90H118" />
    <circle cx="90" cy="94" r="6" />
    <circle cx="142" cy="94" r="6" />
    <path fill="none" strokeWidth="5" d="M98 124Q112 132 128 122M76 66L98 62M126 62L148 66" />
    <path fill="#bfe8f5" fillOpacity=".85" d="M184 82H226L220 144H190Z" />
    <path fill="none" stroke="#fff" strokeWidth="5" d="M194 92L198 132" />
    <path fill="#ffdcc0" d="M176 128Q196 110 226 122Q232 144 212 150Q184 152 176 128Z" />
  </g>
)
const post = (
  <g>
    <path fill="#31508f" d="M24 200Q30 134 86 130Q142 134 148 200Z" />
    <ellipse cx="86" cy="90" rx="38" ry="42" fill="#d99a72" />
    <path fill="#31508f" d="M42 72Q40 40 86 38Q132 40 130 72Q86 58 42 72Z" />
    <path fill={INK} d="M44 70Q86 54 128 70L132 80Q86 64 40 80Z" />
    <circle cx="86" cy="54" r="7" fill="#ffd45c" />
    {eye(72, 88)}
    {eye(102, 88)}
    <path fill="#6b4a34" d="M86 108Q64 100 54 118Q74 126 86 116Q98 126 118 118Q108 100 86 108Z" />
    <path fill="#d9a45a" d="M124 104H244V190H124Z" />
    <path stroke="#b07f3c" strokeWidth="5" d="M184 106V188" />
    <path fill="#fff" strokeWidth="4" d="M136 124H232V160H136Z" />
    <text x="184" y="149" textAnchor="middle" fontSize="19" fontWeight="900" stroke="none">NOBODY</text>
  </g>
)
/** His shoulder has seen things. */
const salty = (
  <g>
    <path fill="#3d5a7d" d="M30 200Q36 136 104 132Q176 136 182 200Z" />
    <path fill="#fff" stroke="none" d="M138 138Q162 142 170 160Q160 158 160 172Q152 166 150 178Q146 160 138 162Z" />
    <path fill="none" stroke="#ffd45c" strokeWidth="5" d="M92 150V190M116 150V190" />
    <path fill="#efeae0" d="M66 100Q60 162 104 160Q148 162 142 100Q104 128 66 100Z" />
    <ellipse cx="104" cy="88" rx="40" ry="38" fill="#e8a983" />
    <path fill="#efeae0" d="M68 106Q104 92 140 106Q132 132 104 132Q76 132 68 106Z" />
    <path fill="#8a2b3c" strokeWidth="4" d="M92 114Q104 120 116 114Q112 124 104 124Q96 124 92 114Z" />
    <path fill="#2c3347" d="M56 66Q58 26 104 26Q150 26 152 66L162 74Q104 54 46 74Z" />
    <path fill="#ffd45c" strokeWidth="4" d="M104 34L108 44L118 45L110 51L113 61L104 55L95 61L98 51L90 45L100 44Z" />
    {eye(122, 84, -2)}
    <path fill={INK} d="M74 74H98Q100 96 86 96Q72 94 74 74Z" />
    <path fill="none" strokeWidth="4" d="M74 78L62 72M98 78L142 72" />
    <path fill="none" stroke="#a8b8c8" strokeWidth="6" d="M204 34Q196 60 206 84M224 40Q214 64 224 92" />
  </g>
)
/** Looked into from above. */
const empty = (
  <g>
    <path fill="#a98f70" d="M0 0H260V190H0Z" stroke="none" />
    <path fill="#e6b873" d="M58 40L20 12L10 50L48 66ZM202 40L240 12L250 50L212 66ZM62 156L30 186H230L198 156Z" />
    <path fill="#d9a45a" d="M52 34H208V160H52Z" />
    <path fill="#8a5f2c" d="M70 52H190V142H70Z" />
    <path fill="#a9743a" stroke="none" d="M70 142L96 116H164L190 142Z" />
    <g className="moth">
      <path fill="#efe6d2" strokeWidth="3" d="M130 92Q112 74 108 90Q108 104 130 98Q152 104 152 90Q148 74 130 92Z" />
      <path strokeWidth="4" d="M130 88V104" />
    </g>
  </g>
)
const card = (
  <g transform="rotate(-3 130 95)">
    <path fill="#fffdf4" d="M16 14H244V178H16Z" />
    <g stroke="none" fontWeight="800">
      <text x="30" y="46" fontSize="17" fontWeight="900" textLength="198" lengthAdjust="spacingAndGlyphs">SORRY WE MISSED YOU</text>
      <text x="30" y="72" fontSize="16">You were</text>
      <text x="58" y="98" fontSize="18">out</text>
      <text x="58" y="124" fontSize="18">asleep</text>
      <text x="58" y="150" fontSize="18">live</text>
      <text x="98" y="150" fontSize="13.5" fill="#31508f" textLength="130" lengthAdjust="spacingAndGlyphs">(we could hear you)</text>
    </g>
    <path fill="none" strokeWidth="3" d="M32 84H48V100H32ZM32 110H48V126H32ZM32 136H48V152H32Z" />
    <path fill="none" stroke="#d8433a" strokeWidth="6" d="M30 134L51 154M51 134L30 154" />
  </g>
)

const VIEWS: Record<string, ReactElement> = {
  ring: <>{hall}{thumb}</>,
  'ring again': peep,
  'ring and ring': ear,
  pizza: <>{hall}{courier}</>,
  pizzas: <>{hall}{buried}</>,
  olsen: <>{hall}{olsen}</>,
  parcel: <>{hall}{post}</>,
  salty: <>{hall}{salty}</>,
  left: hall,
  open: empty,
  card: <>{hall}{card}</>,
}

export function DoorCam({ s, scene }: { s: GameState; scene: Scene }) {
  const view = VIEWS[scene.look]
  if (!view) return null
  const rings = scene.look.startsWith('ring')
  const says = saysNow(scene)
  return (
    <Tile s={s} className={`door${rings && scene.t - scene.lookAt < 1.6 ? ' rings' : ''}`} says={says && { text: says.text }}>
      <div className="pic">
        <svg key={scene.look} viewBox="0 0 260 190" fill={INK} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          {view}
        </svg>
        <small>Front door</small>
        {rings && <em>DING DONG</em>}
      </div>
    </Tile>
  )
}
