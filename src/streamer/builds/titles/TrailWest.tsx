import { memo } from 'react'
import { progress, type Frame } from './frame'

// One EGA screen pixel is four drawing units. The slab serifs share the little prompt's alphabet.
const alphabet: Record<string, string> = {
  A: '0e11111f111111', E: '1f10101e10101f', I: '1f04040404041f', K: '11121418141211',
  L: '1010101010101f', N: '11191915131311', P: '1e11111e101010', R: '1e11111e141211',
  S: '0f10100e01011e', T: '1f040404040404', W: '1111111515150a', Y: '11110a04040404',
}
const slabs: Record<string, string> = {
  A: '1c363663637f636363', E: '7f6360607c6060637f', I: '3e1c1c1c1c1c1c1c3e', L: '78606060606060637f',
  R: '7e3333333e36363373', S: '3f6360703e0703637e', T: '7f7f5d1c1c1c1c1c3e', W: '636363636b6b7f7736',
}

function letters(words: string, font: Record<string, string>, size: number) {
  return [...words].map((l, i) => (font[l] || '').match(/../g)?.map((row, y) =>
    [...parseInt(row, 16).toString(2).padStart(size, '0')].map((bit, x) =>
      bit === '1' ? `M${(size + 1) * i + x} ${y}h1v1h-1Z` : '').join('')).join('')).join('')
}

const trail = letters('TRAIL', slabs, 7)
const west = letters('WEST', slabs, 7)
const press = letters('PRESS ANY KEY', alphabet, 5)
const yellow = '#ffff55'
const red = '#aa0000'
const brown = '#aa5500'
const pink = '#ff5555'
const purple = '#aa00aa'
const blue = '#0000aa'

function Wheel({ x }: { x: number }) {
  return <g transform={`translate(${x} 103)`}>
    <path d="M-4 -9H5V-7H8V-4H10V5H8V8H5V10H-4V8H-7V5H-9V-4H-7V-7H-4Z"/>
    <path fill={brown} d="M-3 -8H4V-6H7V-3H9V4H7V7H4V9H-3V7H-6V4H-8V-3H-6V-6H-3Z"/>
    <path d="M-3 -6H4V-4H6V-2H7V3H6V5H4V7H-3V5H-5V3H-6V-2H-5V-4H-3Z"/>
    <path stroke={brown} d="M0 -8V8M-8 0H8M-5 -5L6 6M6 -5L-5 6"/>
    <path fill={yellow} d="M-1 -1H2V2H-1ZM-3 -8H4V-7H-3Z"/>
  </g>
}

// Draw the canvas bows, the wheels and the ox against a black keyline.
const Wagon = memo(function Wagon() {
  return <g fill="black">
    <path d="M-46 110H48V113H-46ZM-1 94V74H2V69H6V66H10V64H39V66H44V70H47V75H49V101H2V97H-23V94Z"/>
    <path fill="white" d="M1 89V75H4V70H8V67H12V66H38V68H43V72H45V76H47V89Z"/>
    {[10, 22, 34].map(x => <path key={x} transform={`translate(${x} 66)`} fill="#aaa"
      d="M0 0H3V2H6V5H8V10H9V23H7V10H6V6H4V3H2V2H0Z"/>)}
    <path d="M3 89V76H5V72H8V70H12V73H14V77H15V89Z"/>
    <path fill="#aaa" d="M17 87H47V89H17Z"/>
    <path fill={brown} d="M1 90H48V94H45V100H6V95H1ZM-28 94H2V96H-28Z"/>
    <path fill={yellow} d="M1 90H48V91H1ZM19 95H29V96H19Z"/>
    <Wheel x={11}/><Wheel x={38}/>
    <path d="M-51 98V91H-48V85H-43V82H-33V84H-11V86H-8V93H-6V100H-9V98H-11V111H-16V100H-19V110H-24V100
      H-31V111H-36V101H-39V111H-44V101H-48V98Z"/>
    <path fill={red} d="M-42 95H-18V108H-22V99H-40V108H-43V97Z"/>
    <path fill={brown} d="M-50 97V91H-48V87H-39V84H-34V86H-13V88H-11V96H-13V108H-16V98H-33V108H-36V98H-40V96
      H-44V99H-48V97Z"/>
    <path fill={pink} d="M-51 93H-45V97H-51ZM-11 87H-9V96H-11Z"/>
    <path fill="white" d="M-53 79H-51V83H-49V85H-42V83H-40V79H-38V85H-40V87H-51V85H-53Z
      M-28 86H-18V90H-21V94H-24V91H-28Z"/>
    <path d="M-46 88H-44V91H-46ZM-50 94H-49V95H-50Z"/>
    <path fill={yellow} d="M-38 84H-36V98H-38ZM-39 94H-23V96H-39Z"/>
  </g>
})

const Mesa = memo(function Mesa({ id }: { id: string }) {
  return <>
    <pattern id={id} width="2" height="2" patternUnits="userSpaceOnUse">
      <path d="M0 0H1V1H0ZM1 1H2V2H1Z" fill={purple}/>
    </pattern>
    <path fill="black" d="M-300 -300H600V500H-300Z"/>
    <path fill={blue} d="M-300 -300H600V75H-300Z"/>
    <path fill={`url(#${id})`} d="M-300 33H600V59H-300Z"/>
    <path fill={purple} d="M-300 49H600V65H-300Z"/>
    <path fill={pink} d="M-300 61H600V110H-300Z"/>
    <path fill={`url(#${id})`} d="M-300 61H600V68H-300Z"/>
    {Array.from({ length: 31 }, (_, i) => <rect key={i} x={(i * 79 + 3) % 265} y={(i * 23 + 7) % 55}
      width="1" height="1" fill="white"/>)}
    <path fill={yellow} d="M56 88V78H58V73H61V70H65V67H71V65H83V67H89V70H93V73H96V78H98V88Z"/>
    <path fill={pink} d="M36 82h65v2H36ZM39 76h31v1H39Z"/>
    <path fill={red} d="M-300 70H9V75H18V78H27V66H35V64H46V81H51V84H63V91H166V87H180V82H185V69H197V78H201V83
      H209V86H217V73H226V69H245V80H248V74H600V104H-300Z"/>
    <path fill={brown} d="M-300 94H600V102H-300ZM188 70h4v12h-4ZM30 68h2v9h-2ZM217 73h5v11h-5Z"/>
    <path d="M-300 89H25V92H44V95H58V97H85V100H167V96H200V93H222V89H246V86H600V115H-300Z"/>
    <path fill={brown} d="M-300 102H600V113H-300Z"/>
    {[24, 51, 207, 243].map((x, i) => <path key={x} transform={`translate(${x} 101) scale(1 ${i % 2 ? 0.68 : 1})`}
      d="M-2 1V-11H-7V-13H-9V-22H-6V-15H-2V-29H2V-18H5V-25H8V-16H6V-14H2V1Z"/>)}
    <path d="M-300 113H600V124H-300ZM10 109h31v1H10Zm26 -5h21v1H36ZM169 108h31v1H169ZM72 105h7v1H72Z"/>
    <path fill={brown} d="M-300 115H600V117H-300Z"/>
    <path fill={yellow} d="M-300 118H600V119H-300Z"/>
  </>
})

export function TrailWest({ at, narrow, id, prompt = true }: Frame & { prompt?: boolean }) {
  const step = Math.floor(6 * progress(at, 0, 0.18))
  const wagon = (narrow ? 123 : 119) + Math.round(182 * (1 - progress(at, 0, 0.32)))
  const title = narrow ? 'translate(80 13) scale(1.5 3)' : 'translate(24 12) scale(3 4)'
  return <g transform="scale(4)" shapeRendering="crispEdges">
    <Mesa id={id}/>
    <g transform={title}>
      {[trail, west].map((d, i) => <g key={i} transform={`translate(${43 * i} ${(step - 6) * 3})`}>
        <path d={d} transform="translate(1 1)" stroke="black" strokeWidth="2"/>
        <path d={d} transform="translate(.5 1)" fill={red}/>
        <path d={d} fill={yellow}/>
      </g>)}
    </g>
    <g transform={`translate(${wagon} 0)${narrow ? ' translate(0 12) scale(.86 .89)' : ''}`}>
      <Wagon/>
    </g>
    {prompt && at >= 0.32 && at % 1 < 0.64 &&
      <path d={press} transform={narrow ? 'translate(78 132)' : 'translate(40 129) scale(2)'} fill="white"/>}
  </g>
}
