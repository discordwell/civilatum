import { memo } from 'react'
import { FLIP as letters } from '../../world/signs/flip'
import { out, progress, Wash, type Frame } from './frame'

// What the game opens with (world/games/flipLot/eyes.ts `titleEye`), drawn: it is up while the game is fetched, and then the letters and the car
// stand where they stood.

const ink = '#2b1238', cream = '#fff5d7', plum = '#6d4270', red = '#d8282f'
/** Where each letter stands: the middle of its foot; and how far it leans. */
const feet = [[305, -2], [363, 1], [415, -1], [473, 1], [600, -2], [685, 1], [775, 2]] as const
/** How wide each is as it is drawn in signs/flip.ts. */
const wide = [94, 84, 40, 96, 86, 97, 100]

const Lot = memo(function Lot({ id }: { id: string }) {
  return <>
    <Wash id={id} colors={['#6a59c0', '#a765ac', '#fb7274', '#ff8c5a', '#ffac62']}/>
    <Wash id={id + 'sea'} colors={['#e98f62', '#8d5f96', '#6a4aa0']}/>
    <Wash id={id + 'sun'} colors={['#ffe884', '#ffcf62', '#ffa04e']}/>
    <Wash id={id + 'type'} colors={['#ffe14e', '#ffb62c', '#ff8426']}/>
    <path fill="#6a59c0" d="M-900 5H2000V-900H-900Z"/>
    <path d="M-900 0H2000V290H-900Z" fill={`url(#${id})`}/>
    <circle cx="512" cy="126" r="186" fill="#ffd79c" opacity=".26"/>
    <circle cx="512" cy="126" r="96" fill={`url(#${id}sun)`}/>
    <path fill="#ff8a62" d="M434 171h157l-3 6H437ZM446 188h133l-6 8H453ZM466 206h93l-12 9H480Z"/>
    {[0, 1].map((k) => <path key={k} fill={k ? '#ffae6c' : '#9a59a6'} transform={k ? undefined : 'translate(-6 13)'}
      d="M-300 60C-260 -20 -120 -40 20 6C70 -40 170 -34 214 12C262 -14 330 14 336 60C392 62 402 142 346 148C250 158 180 122 96 132C-30 146 -260 140 -300 60ZM392 142a22 22 0 1 0 44 0a22 22 0 1 0 -44 0
        M614 128C616 84 672 78 694 100C716 58 790 56 822 78C852 22 948 8 1004 44C1060 6 1200 -10 1340 30V120C1220 156 1060 96 936 128C840 150 770 116 694 146C650 158 614 154 614 128Z"/>)}
    <path d="M-900 288H2000V400H-900Z" fill={`url(#${id}sea)`}/>
    <path d="M-900 420C-300 392 260 344 540 330C760 326 900 334 2000 352V700H-900Z" fill="#23409c"/>
    <path d="M-900 420C-300 392 260 344 540 330C760 326 900 334 2000 352" fill="none" stroke="#e0652c" strokeWidth="6"/>
    {[-60, 60, 170, 262, 338, 410, 640, 720, 810, 910, 1020].map((x, i) => i % 2 ? null : <path key={x} fill="#5d9bd2" d={`M${x} ${x < 540 ? 377 - x * 0.082 : 334}l46 -3v26l-46 6Z`}/>)}
    <path fill={plum} d="M-900 470C-300 420 260 366 540 354C760 350 900 356 2000 384V1300H-900Z"/>
    <path fill="#5b3465" d="M640 372L1200 420V700H700L600 470ZM-200 440L300 384L180 480H-300Z"/>
    <path fill="none" stroke={ink} strokeWidth="9" opacity=".45" d="M860 590C790 540 820 496 930 500M900 604C860 566 880 530 960 530"/>
    {/* The board, the pins, the canvas with its cross, and the ramp. */}
    <path fill={ink} d="M548 288h88v42h-88Z"/><path fill="#7d5c97" d="M553 292h78v33h-78Z"/>
    {[[556, 1], [574, 1], [593, 1], [612, 1], [630, 1], [565, 1.12], [584, 1.12], [603, 1.12], [575, 1.25], [594, 1.25], [584, 1.4]].map(([x, k]) =>
      <g key={`${x}${k}`} transform={`translate(${x} ${334 + k! * 21}) scale(${k! * 0.92})`}>
        <path d="M-5 0C-10 -13 -4 -18 -4 -25C-6 -34 6 -34 4 -25C4 -18 10 -13 5 0Z" fill="#fbe9e2" stroke={ink} strokeWidth="1.6"/><path d="M-4 -21H4" stroke={red} strokeWidth="2.6"/>
      </g>)}
    <path fill="#4c86c4" d="M508 374H632L642 424H504Z"/><path fill="#ff7a1c" d="M516 379H624L632 412H512Z"/><path fill={cream} d="M556 393h30v5h-30ZM568 386h7l1 20h-8Z"/>
    <path fill="#2b62bd" d="M504 414H612L604 540H452Z"/><path fill={cream} d="M534 446L578 462V476L534 460L490 478V464Z"/>
    <path d="M612 414L606 540" stroke={red} strokeWidth="11"/><path d="M612 414L606 540" stroke={cream} strokeWidth="11" strokeDasharray="13 13"/>
    {/* The deck it stands on. */}
    <path fill="#4a80bd" d="M-900 486L150 476H574L606 536L660 556L820 700L1500 1300H-900Z"/><path fill="#36429f" opacity=".55" d="M-230 1300L250 500H470L680 1300ZM-420 700L-160 520H-60L-120 700Z"/>
    <path d="M568 536L900 652" stroke={red} strokeWidth="13"/><path d="M660 568L900 652" stroke={cream} strokeWidth="13" strokeDasharray="100 100"/>
  </>
})

const Tyre = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <rect x={x} y={y} width={w} height={h} rx={w * 0.36} ry={w * 0.4}/>
/** What stands before the sky of him and his car: in cream and wide it is the paper edge. */
const shape = <>
  <Tyre x={182} y={372} w={102} h={126}/><Tyre x={392} y={376} w={78} h={134}/><ellipse cx="490" cy="400" rx="26" ry="50"/>
  <path d="M232 321L430 326V342L232 338Z"/><rect x="205" y="311" width="48" height="38" rx="5"/><rect x="418" y="311" width="28" height="42" rx="5"/>
  <path d="M264 386L300 356L306 334H386L398 342H432L458 346L470 412L400 432H264Z"/><ellipse cx="408" cy="300" rx="20" ry="27"/>
  <path d="M346 330C338 276 352 262 374 262C404 262 414 290 404 336Z"/><path d="M352 318C318 324 318 280 344 288" fill="none"/>
</>

/** The red car from behind, its nose over the edge, and he on his books. */
const Car = memo(function Car({ id }: { id: string }) {
  return <g strokeLinejoin="round" strokeLinecap="round">
    <Wash id={id + 'hat'} colors={['#fff07a', '#ffc21c', '#e08a10']}/>
    <g stroke={cream} strokeWidth="17" fill={cream}>{shape}</g>
    <g stroke={ink} strokeWidth="5">
      <ellipse cx="484" cy="400" rx="27" ry="50" fill="#1d1430"/><ellipse cx="494" cy="400" rx="14" ry="38" fill="#efc6c3"/><ellipse cx="495" cy="400" rx="9" ry="25" fill={red}/>
      <path d="M262 470L396 432" strokeWidth="11"/><path d="M284 442l14 -8l-6 -8l14 -6" stroke="#f0a024" strokeWidth="6" fill="none"/>
      <path fill={red} d="M264 386L300 356H398L432 342L458 346L470 412L400 432H264Z"/><path fill="#ff5a4a" d="M270 384L302 360H396L384 386Z" stroke="none"/><path fill="#a31329" d="M388 386L402 360L456 350L464 408L400 428L388 428Z" stroke="none"/>
      <rect x="268" y="396" width="26" height="22" rx="4" fill="#d18a18"/><rect x="352" y="398" width="26" height="22" rx="4" fill="#d18a18"/>
      <path fill="#8a1230" d="M334 322H386L380 372H336Z"/>
      <ellipse cx="408" cy="300" rx="20" ry="27" fill="none" strokeWidth="9"/>
    </g>
    {/* He, from behind. */}
    <path d="M352 318C316 326 316 280 344 288" fill="none" stroke={ink} strokeWidth="12"/><path d="M352 318C316 326 316 280 344 288" fill="none" stroke="#ff9c92" strokeWidth="6"/>
    <g stroke={ink} strokeWidth="4.5">
      <ellipse cx="376" cy="316" rx="24" ry="20" fill="#a14d28"/><ellipse cx="400" cy="282" rx="11" ry="14" fill="#8c3b20"/><circle cx="378" cy="292" r="25" fill="#b9592b"/>
      <path d="M352 286C350 250 406 246 407 282C392 292 368 294 352 286Z" fill={`url(#${id}hat)`}/>
      <ellipse cx="366" cy="297" rx="13" ry="16" fill="#8c3b20"/><ellipse cx="367" cy="298" rx="7" ry="10" fill="#d97a68" stroke="none"/><path d="M360 262q14 -8 28 -2" stroke="#fffbd0" fill="none"/>
    </g>
    <g stroke={ink} strokeWidth="5">
      <path d="M306 336V372M372 338V374" strokeWidth="12"/>
      <path fill={red} d="M232 321L430 326V342L232 338Z"/><path fill={cream} d="M280 323h20v16h-20ZM364 325h24v16h-24Z" stroke="none"/>
      <rect x="205" y="311" width="48" height="38" rx="5" fill={ink} stroke={cream} strokeWidth="2.5"/><rect x="418" y="311" width="28" height="42" rx="5" fill="#5a3440"/>
      <g fill="#1d1430"><Tyre x={182} y={372} w={102} h={126}/><Tyre x={392} y={376} w={74} h={134}/></g>
      <path d="M200 398q34 -12 66 0M200 474q34 12 66 0M404 402q10 -10 24 -10" stroke="#4a3b66" strokeWidth="4" fill="none"/>
      <ellipse cx="453" cy="443" rx="21" ry="63" fill="#f3cdc8"/><ellipse cx="455" cy="443" rx="14" ry="42" fill="#e5383f"/><ellipse cx="457" cy="443" rx="5" ry="13" fill="#c9b6dd"/>
    </g>
  </g>
})

export function FlipLot({ at, id, narrow }: Frame) {
  const come = out(progress(at, 0, 0.24)), nods = Math.sin(at * 9) * 1.2
  return <>
    <g transform={narrow ? 'translate(108 24) scale(.8)' : undefined}>
      <Lot id={id}/>
      {letters.map((d, i) => {
        const [x, r] = feet[i]!
        const land = 0.26 + 0.031 * i
        const drop = progress(at, land - 0.16, 0.16)
        const bounce = Math.sin(Math.PI * progress(at, land, 0.12)), u = 1 - drop
        // They hop one after the other, as the real ones do.
        const hop = ((at - 0.9 - i * 0.15) % 1.8) / 0.7, high = at > 0.9 + i * 0.15 && at !== 0 && hop < 1 ? 4 * hop * (1 - hop) * 46 : 0
        return <g key={i} transform={`translate(${x} ${277 - 420 * u * u - 10 * bounce - high}) rotate(${r + 40 * u}) scale(.8) translate(${-wide[i]! / 2} -140)`} strokeLinejoin="round" fillRule="evenodd">
          <path d={d} stroke="#7c1c3c" strokeWidth="13" transform="translate(9 3)" fill="#a8234a"/>
          <path d={d} stroke="#8f431c" strokeWidth="13"/>
          <path d={d} fill={`url(#${id}type)`}/>
        </g>
      })}
      <g transform={`translate(${-560 * (1 - come) + (narrow ? 34 : 0)} ${40 * (1 - come) + nods}) rotate(${-5 * (1 - come)} 330 440)`}><Car id={id}/></g>
    </g>
  </>
}
