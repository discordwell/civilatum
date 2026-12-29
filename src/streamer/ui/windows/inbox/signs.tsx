// The postage stamp of everybody who writes: a small drawing on their colour, known at a glance on a closed envelope, on
// their letter and on the letters behind it. No real logo: a real company has a thing in its place. A sender with no
// drawing yet has their initial.
import { Fragment } from 'react'
import type { ReactElement } from 'react'
import { SITE_BRAND } from '../../../content/login'
import { ROSTER } from '../../../content/mail'
import type { MailDef } from '../../../content/mail'
import { Vtuber } from '../../../senses/vtuber/Vtuber'
import { initialOf } from './mailText'

const INK = '#14201f'

// The pen: each part is a shape on a 40 by 40 ground.
const p = (d: string, fill: string, turn?: string): ReactElement => <path key={d} d={d} fill={fill} transform={turn} />
const l = (d: string, stroke: string, w = 2.4): ReactElement => (
  <path key={d} d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
)
const c = (x: number, y: number, r: number, fill: string): ReactElement => <circle key={`${x} ${y} ${r}`} cx={x} cy={y} r={r} fill={fill} />
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0, turn?: string): ReactElement => (
  <rect key={`${x} ${y} ${w} ${h}`} x={x} y={y} width={w} height={h} rx={rx} fill={fill} transform={turn} />
)
const t = (text: string, x: number, y: number, size: number, fill: string, turn?: string): ReactElement => (
  <text key={text} x={x} y={y} fontSize={size} fontWeight={900} textAnchor="middle" fill={fill} transform={turn}>
    {text}
  </text>
)

interface Sign {
  ground: string
  art: ReactElement[]
}

/** The site's own mail: a television, and in it what the mail is about. */
const TV = '#e8fbf8'
const site = (shows: ReactElement[]): Sign => ({
  ground: '#0b6e6a',
  art: [l('M14 5l6 6 6-6', TV), r(6, 11, 28, 21, TV, 4), ...shows, r(11, 33.5, 5, 2.5, TV, 1), r(24, 33.5, 5, 2.5, TV, 1)],
})
const CLIPS = site([c(15, 18, 2.6, '#0b6e6a'), c(15, 25, 2.6, '#0b6e6a'), c(15, 18, 1, TV), c(15, 25, 1, TV), l('M17 19l9 5.5M17 24l9-5.5', '#0b6e6a', 2)])

const TERMINAL: Sign = {
  ground: '#bcdcff',
  art: [r(5, 8, 30, 24, '#14304a', 3.5), l('M11 15l5 5-5 5', '#8fc8ff', 2.8), r(19, 23.5, 10, 2.8, '#8fc8ff', 1.4)],
}
/** He sat for it himself. */
const CLAUDE: Sign = {
  ground: '#ffe2b8',
  art: [
    r(6, 14, 28, 17, '#d77d5c'),
    r(6, 14, 28, 2.4, '#eda183'),
    ...[8, 13, 23, 28].map((x) => r(x, 31, 4, 5, '#a9553b')),
    r(2, 22, 5, 5, '#eda183'),
    r(33, 22, 5, 5, '#eda183'),
    r(11.5, 18, 3.4, 6, INK),
    r(25, 18, 3.4, 6, INK),
    r(11.5, 18, 1.6, 2, '#fff1d6'),
    r(25, 18, 1.6, 2, '#fff1d6'),
    r(17, 27, 6, 1.4, INK),
    r(4.5, 12, 31, 2.6, '#a9b9bd'),
    p('M9 12.4a11 9 0 0 1 22 0Z', '#fff'),
    r(17.8, 2.6, 4.4, 9.6, '#e3ebec'),
  ],
}
const receipt = (sum: string, tilt?: string): ReactElement[] => [
  <g key="receipt" transform={tilt}>
    {[
      p('M10 4h20v32l-3.3-2.6-3.4 2.6-3.3-2.6-3.3 2.6-3.4-2.6L10 36Z', '#fff'),
      r(13.5, 8, 13, 2.4, '#0b6e6a'),
      r(13.5, 13, 13, 1.7, '#a9bfbd'),
      r(13.5, 16.6, 9, 1.7, '#a9bfbd'),
      t(sum, 20, 30, 12, '#0b6e6a'),
    ]}
  </g>,
]
const PAPER: Sign = {
  ground: '#e6c98f',
  art: [r(6, 6, 28, 29, '#fffdf4', 1), r(9, 9, 22, 5, INK), r(9, 17, 10, 9, '#7fa3ad'), r(21, 17, 10, 2, '#8d9a99'), r(21, 20.5, 10, 2, '#8d9a99'), r(21, 24, 10, 2, '#8d9a99'), r(9, 29, 22, 2, '#8d9a99')],
}

const SIGNS: Record<string, Sign> = {
  // ---------- sponsors ----------
  'JUICER Energy': {
    ground: '#ff8a1f',
    art: [r(13.5, 5, 13, 4, '#d9b98a', 1.5), r(11.5, 8, 17, 27, '#fff3dc', 3.5), p('M22.5 11.5 14.5 22.5h5L17.5 31.5 26 19.5h-5Z', '#ff5a00')],
  },
  'ThroneSeat Chairs': {
    ground: '#5b44c9',
    art: [p('M12 11.5 10.5 4l5 3.5L20 2.5l4.5 5 5-3.5-1.5 7.5Z', '#ffd15c'), r(12, 13, 16, 14, '#f2eaff', 4), r(9.5, 25, 21, 5.5, '#c9b8ff', 2.5), r(18.4, 30, 3.2, 4, '#f2eaff'), l('M12 36h16', '#f2eaff', 2.8)],
  },
  'StompKey Pedals': {
    ground: '#dfe8ea',
    art: [
      p('M3 22c0-5 2-9 3-15 4 2 8 3 11 2 2 5 8 7 15 8 4 .6 5 3 5 5Z', INK, 'translate(1 3)'),
      r(3, 26, 35, 3, INK, 1.5),
      r(4, 31.5, 32, 4, '#ff8f3f', 2),
    ],
  },
  'GhostTunnel VPN': {
    ground: '#3b8ea5',
    art: [
      p('M5 40V19a15 15 0 0 1 30 0v21Z', '#081a20'),
      p('M11.5 36V21a8.5 8.5 0 0 1 17 0v15l-3.4-3-2.8 3-2.3-2.6-2.3 2.6-2.8-3Z', '#e8fbff'),
      c(17, 21, 1.9, INK),
      c(23.5, 21, 1.9, INK),
      c(20.2, 26, 1.5, INK),
    ],
  },
  'HyperGrip Mice': {
    ground: '#c6f36f',
    art: [l('M20 2.5v4M20 33.5v4M4 20h5M31 20h5', INK, 2.8), r(12, 7.5, 16, 25, INK, 8), r(18.8, 11.5, 2.4, 7, '#c6f36f', 1.2)],
  },
  Gridfall: {
    ground: '#1d3b4a',
    art: [
      r(5, 26, 8.5, 8.5, '#6fd3ff', 1.2),
      r(15.7, 26, 8.5, 8.5, '#6fd3ff', 1.2),
      r(26.5, 26, 8.5, 8.5, '#3b8fb8', 1.2),
      r(5, 15.3, 8.5, 8.5, '#3b8fb8', 1.2),
      r(21, 8, 9.5, 9.5, '#ffd15c', 1.2, 'rotate(22 26 12)'),
      l('M18 6l-2-3M34 8l1.5-3', '#ffd15c', 2),
    ],
  },
  'CrateCoin Foundation': {
    ground: '#2b1636',
    art: [c(20, 20, 15, '#ffc93f'), c(20, 20, 11.8, '#e08f16'), r(13.5, 13.5, 13, 13, '#ffe9a8', 1.2), l('M13.5 13.5l13 13M26.5 13.5l-13 13', '#a86200', 2.2)],
  },
  'KeyKrush Keyboards': {
    ground: '#ff7ad9',
    art: [r(5.5, 9, 29, 25, '#a82a83', 5), r(8, 6, 24, 21, '#fff', 4), l('M22 6l-4 7 5 3.5-4 10.5', '#a82a83', 2.2), l('M18 13l-4-1M23 16.5l5 2', '#a82a83', 1.8)],
  },
  MealPrompt: {
    ground: '#2f8f5b',
    art: [c(20, 9, 2.6, '#f2f6ee'), p('M6 27a14 14 0 0 1 28 0Z', '#f2f6ee'), r(3.5, 29, 33, 4.5, '#f2f6ee', 2.2), l('M13.5 17.5l4.5 3.5-4.5 3.5M20.5 24.5h6', '#2f8f5b', 2.4)],
  },
  'Gacha Gamblor Publishing': {
    ground: '#4a0f6b',
    art: [
      c(20, 20.5, 15, '#ffb52e'),
      c(14.5, 15, 4, '#fff'),
      c(25.5, 15, 4, '#fff'),
      c(15.3, 15.6, 1.9, '#4a1c00'),
      c(24.7, 15.6, 1.9, '#4a1c00'),
      l('M9.5 10.5l6-1.5M30.5 8.5l-6 1', '#4a1c00', 2),
      p('M9.5 22.5h21a10.5 10.5 0 0 1-21 0Z', '#fff'),
      l('M9.5 22.5h21M14.7 22.5v8M20 22.5v10M25.3 22.5v8', '#4a1c00', 1.5),
    ],
  },
  'FlexFrame Desks': {
    ground: '#6fd3ff',
    art: [p('M20 2.5l6 6.5H14Z', '#fff'), r(4, 13, 32, 5, '#123a4a', 2), r(9, 18, 4, 16, '#123a4a'), r(27, 18, 4, 16, '#123a4a'), r(6, 33, 10, 3, '#123a4a', 1.2), r(24, 33, 10, 3, '#123a4a', 1.2), l('M16.5 24c1.8 2.4 5.2 2.4 7 0', '#fff', 2.2)],
  },
  'Saplings for Prompts': {
    ground: '#cdeeb0',
    art: [l('M20 28V13', '#2f7f3b', 3), p('M20 19C20 10 13 7 6.5 7.5 7 15 11 20 20 19Z', '#4fbf5a'), p('M20 14.5c0-8 6-11 13-11-.5 8-4 12-13 11Z', '#2f9f45'), p('M11 26h18l-2.5 11h-13Z', '#c2703a'), r(9.5, 24.5, 21, 4, '#a85a28', 1.5)],
  },
  PromptPal: {
    ground: '#ffb8d4',
    art: [p('M7 5h26a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H20l-8 7.5V28H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4Z', '#fff'), c(13.5, 13, 2.2, INK), c(26.5, 13, 2.2, INK), l('M12 18.5c4 4.5 12 4.5 16 0', INK, 2.6)],
  },
  'TitanBox PCs': {
    ground: '#3a4f78',
    art: [r(9, 3, 22, 34, '#0b1420', 3), c(20, 12, 6.5, '#6fd3ff'), c(20, 12, 2.4, '#0b1420'), c(20, 27, 6.5, '#ff7ad9'), c(20, 27, 2.4, '#0b1420')],
  },
  'Brynlee from SteadyEra': {
    ground: '#ffd0e0',
    art: [r(9, 2.5, 22, 35, '#7d3a5c', 4), r(12, 6, 16, 8, '#ffeef5', 1.5), c(20, 25, 8, '#ff8fb8'), t('1', 20, 29.5, 13, '#fff')],
  },
  SoupLine: {
    ground: '#ffd9a0',
    art: [p('M4 19h32c0 9-6 15-16 15S4 28 4 19Z', '#c8452f'), r(2.5, 17, 35, 4, '#fff6e6', 2), r(14, 33, 12, 3.5, '#8f2c1c', 1), l('M13 13c-3-4 3-5 0-9M20 13c-3-4 3-5 0-9M27 13c-3-4 3-5 0-9', '#e08f4a', 2.2)],
  },
  PassPal: {
    ground: '#2f3d8f',
    art: [r(4, 13, 32, 14, '#fff', 4), ...[11, 17, 23].map((x) => t('*', x, 28, 17, '#2f3d8f')), r(27.5, 16, 2.2, 8, '#ff7a59'), l('M10 33h20', '#8fa0ff', 2.4)],
  },
  'The Plastic Fern Company': {
    ground: '#ffe48f',
    art: [
      l('M20 27C20 16 20 11 20 5M20 26C15 18 11 14 5 13M20 26C25 18 29 14 35 13M20 27C14 23 9 22 5 23M20 27C26 23 31 22 35 23', '#2fae66', 3),
      p('M12 26h16l-2.5 11h-11Z', '#8a5ad0'),
      p('M27 27l8 3-2.5 6-7-2.5Z', '#fff'),
      t('$', 30.4, 34.3, 6, INK, 'rotate(20 30 32)'),
    ],
  },
  'Tyre Barn': {
    ground: '#e2574c',
    art: [c(20, 21, 16, INK), c(20, 21, 9.5, '#d9dfe2'), c(20, 21, 3, INK), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => r(18.4, 3.6, 3.2, 4, '#e2574c', 1, `rotate(${a} 20 21)`)), p('M4 9 20 1l16 8v3H4Z', '#fff')],
  },
  'Ringtone Chart': {
    ground: '#ffb8d4',
    art: [r(11, 3, 18, 34, INK, 4), r(13.5, 8, 13, 22, '#fff', 1.5), t('2', 20, 25, 17, '#e23f80'), l('M6 13c-2 3-2 9 0 12M34 13c2 3 2 9 0 12', INK, 2.4)],
  },
  'Foley & Sons': {
    ground: '#7fb8a4',
    art: [p('M12 4h11v18c4 2 11 3 12 8v4H12Z', '#8a4b26'), r(12, 33, 24, 3.6, '#3a1d0c', 1), l('M23 12h-5M23 17h-5', '#ffd9a0', 1.8), l('M5 34l3-3M4 28h3M7 39l2-3', '#fff', 2)],
  },
  'Your Smoke Detector': {
    ground: '#c8d6dc',
    art: [c(20, 21, 15, '#fff'), c(20, 21, 9, '#e3eaec'), l('M14 21h12M16 17.5h8M16 24.5h8', '#9fb0b6', 1.8), c(29, 29, 2.6, '#ff3b30'), l('M31 5c3 1 5 3 6 6M9 5C6 6 4 8 3 11', '#ff3b30', 2.4)],
  },
  'Building Management': {
    ground: '#8fb4ff',
    art: [r(9, 4, 22, 36, '#c9562c'), ...[8, 16, 24].flatMap((y) => [13, 22].map((x) => r(x, y, 5, 5.5, y === 16 && x === 22 ? '#ffe27a' : '#5a2412', 0.6))), r(17, 32, 6, 8, '#3a1408', 0.8)],
  },
  'City Power': {
    ground: '#14304a',
    art: [c(20, 16, 11.5, '#ffd84a'), r(15, 26, 10, 7, '#c8d6dc', 1.5), r(16.5, 33, 7, 3, '#8d9a99', 1.5), p('M22 8 14.5 17.5h5L17.5 25 26 14.5h-5Z', '#fff')],
  },
  'Keyboard Warehouse': {
    ground: '#ffcf8a',
    art: [p('M3 17 20 9l17 8v19H3Z', '#b06a2c'), r(8, 21, 24, 8, '#fff', 2), r(8, 27, 24, 3, '#c8d6dc', 1.5), l('M13 25.2h14', INK, 2)],
  },
  'Marcel, bus 14': {
    ground: '#8fd6a0',
    art: [r(6, 5, 28, 28, '#e23f3f', 4), r(9, 8, 22, 6, INK, 1.5), t('14', 20, 13.2, 6.4, '#ffd84a'), r(9, 16, 22, 9, '#cfeaff', 1.5), c(11.5, 29, 1.8, '#ffe27a'), c(28.5, 29, 1.8, '#ffe27a'), r(9, 33, 5, 4, INK, 1), r(26, 33, 5, 4, INK, 1)],
  },
  'the lighthouse': {
    ground: '#1d2f5a',
    art: [p('M16 12h8l3 25H13Z', '#fff'), p('M15.2 19h9.6l.8 6.5H14.4Z', '#e23f3f'), p('M13.6 32h12.8l.6 5H13Z', '#e23f3f'), r(15.5, 6.5, 9, 6, '#ffd84a', 1), p('M14 7 20 2.5 26 7Z', '#e23f3f'), p('M26 8 40 3v11Z', '#ffe99a'), p('M14 8 0 3v11Z', '#ffe99a')],
  },
  'Theo (12)': {
    ground: '#ffe08f',
    art: [c(15, 23, 12, INK), c(15, 23, 5.5, '#c8d6dc'), c(15, 23, 1.8, INK), l('M25 32 34 12', '#5b7f8a', 5), p('M29.5 12.5 31 4l3 4.5 4-3.5-1.5 9Z', '#5b7f8a')],
  },
  Ulla: {
    ground: '#cdb8ff',
    art: [l('M6 34 33 7M34 34 9 8', '#8a5a2a', 2.8), c(33.5, 6.5, 2.4, '#ffd84a'), c(8.5, 7.5, 2.4, '#ffd84a'), c(20, 24, 12, '#e23f80'), l('M10 21c6-5 14-5 20 0M9 26c7-5 15-5 22 0M12.5 32c5-4 10-4 15 0', '#ff9ec7', 2)],
  },
  Jonas: {
    ground: '#6f7bd6',
    art: [r(4, 16, 32, 20, INK, 2), p('M4 15 34 7l1.4 5L5.4 20Z', '#fff'), p('M9 13.7l5-1.4-1 5.4-5 1.4ZM19 11l5-1.3-1 5.3-5 1.4ZM29 8.4l5-1.3.4 4.6-5.4 1.6Z', INK), l('M13 27h13M22 23l4.5 4-4.5 4', '#ff7a59', 2.6), l('M12 33 28 21', '#fff', 2.4)],
  },
  'Dr. Weber, dentist': {
    ground: '#8fdcd6',
    art: [p('M9 9c4-4 8-1 11 0 3-1 7-4 11 0 4 5 1 11-1 15-1 5-1 11-4.5 11-3 0-2-8-5.5-8s-2.5 8-5.5 8C11 35 11 29 10 24 8 20 5 14 9 9Z', '#fff'), c(15.5, 17, 1.7, INK), c(24.5, 17, 1.7, INK), l('M16.5 21.5c2 2.2 5 2.2 7 0', INK, 1.9)],
  },
  Henk: {
    ground: '#9fdcff',
    art: [r(0, 29, 40, 11, '#2a7fc0'), p('M3 24h34l-5 9H9Z', '#e2574c'), r(13, 15, 13, 9, '#fff', 1), r(16, 17.5, 3, 3, '#2a7fc0'), r(21, 17.5, 3, 3, '#2a7fc0'), r(18, 8, 4, 7, INK), l('M27 9l4-3M28 13h5', INK, 2.2), l('M3 35c3-2 5 2 8 0s5 2 8 0 5 2 8 0 5 2 8 0', '#bfe8ff', 1.8)],
  },
  'the night shift at a bakery': {
    ground: '#22305a',
    art: [c(32, 8, 5, '#ffe99a'), c(29.5, 6.5, 4, '#22305a'), p('M5 27c0-9 7-13 15-13s15 4 15 13c0 4-2 6-5 6H10c-3 0-5-2-5-6Z', '#e0a050'), l('M12 19l4 5M18.5 17.5l4 5M25.5 18l4 5', '#fff0d0', 2.4)],
  },
  'I Want It Back': {
    ground: '#ff9d6f',
    art: [c(20, 20, 15, '#fff'), c(20, 20, 15, 'none'), l('M20 20V10M20 20l7 4', INK, 2.8), l('M9 6 4 10M31 6l5 4', INK, 3.2), l('M9.5 25a11.5 11.5 0 0 0 9 6.5', '#e2574c', 2.4), p('M6.5 27.5 9 21l4.5 5Z', '#e2574c')],
  },
  'Concerned Citizen': {
    ground: '#b8c48f',
    art: [r(4, 14, 14, 19, INK, 5), r(22, 14, 14, 19, INK, 5), r(17, 17, 6, 6, INK), c(11, 26, 5, '#cfeaff'), c(29, 26, 5, '#cfeaff'), c(12, 26, 2, INK), c(28, 26, 2, INK), r(6, 9, 9, 6, '#4a5a5c', 2), r(25, 9, 9, 6, '#4a5a5c', 2)],
  },
  Downstairs: {
    ground: '#4a3f6b',
    art: [l('M15 30V10l15-3v19', '#fff', 3), c(11.5, 30, 4.2, '#fff'), c(26.5, 26.5, 4.2, '#fff'), l('M6 6l28 28', '#ff4f4f', 3.6)],
  },
  ListGuy: {
    ground: '#ffd15c',
    art: [r(7, 3, 26, 34, '#fffdf4', 2), t('1', 13, 14, 9, '#e2574c'), t('2', 13, 24, 9, '#e2574c'), t('1', 13, 34, 9, '#e2574c'), l('M18.5 11h10M18.5 21h10M18.5 31h10', INK, 2.2)],
  },
  'Horse Weekly': {
    ground: '#a8e0b0',
    art: [p('M12 38c0-9-1-13-6-17 0-4 3-6 7-9l3-8 4 5c9 1 14 9 14 29Z', '#8a4b26'), p('M20 9c8 2 13 10 14 29h-6c0-13-3-20-10-25Z', '#3a1d0c'), c(17.5, 16.5, 1.7, '#fff'), c(17.2, 16.7, 0.9, INK), c(9, 21, 1, '#3a1d0c')],
  },
  'The Survey Team': {
    ground: '#6fd3c9',
    art: [r(4, 6, 32, 28, '#fff', 3), l('M9 13h22M9 18h15', '#9fb0b6', 2.2), ...[9.5, 16.5, 23.5].map((x) => p(`M${x} 23l1.5 3 3.3.500-2.4 2.3.600 3.2-3-1.6-3 1.6.600-3.2-2.4-2.3 3.3-.500Z`, '#ffb52e')), c(30.5, 27.5, 2.3, '#d5dee0')],
  },
  'Your Stars, by AI': {
    ground: '#2b1c5a',
    art: [c(16, 20, 12, '#ffe99a'), c(21, 17, 10.5, '#2b1c5a'), p('M29 9l1.8 4.2L35 15l-4.2 1.8L29 21l-1.8-4.2L23 15l4.2-1.8Z', '#fff'), c(31, 29, 1.4, '#fff'), c(24, 32, 1, '#fff'), c(34, 5, 1, '#fff')],
  },
  // ---------- and those who want your card ----------
  'You, next year': {
    ground: '#bfe8ff',
    art: [c(20, 18, 11, '#f0c49a'), p('M9 17c0-13 22-13 22 0-3-5-6-6-11-6s-8 1-11 6Z', '#c8d6dc'), c(16, 17, 1.5, INK), c(24, 17, 1.5, INK), p('M9.5 20c2 3 5 2 10.5 2s8.5 1 10.5-2c1 9-3 17-10.5 17S8.5 29 9.5 20Z', '#e8eef0'), l('M17 25.5h6', '#8a5a3a', 1.8)],
  },
  'Worldwide Office of Silence': {
    ground: '#8d9a99',
    art: [p('M4 20c6-9 11-8 16-5 5-3 10-4 16 5-6 9-11 10-16 10S10 29 4 20Z', '#d94a5a'), l('M6 20h28', '#fff', 2.4), l('M10 17.5v5M14 17.5v5M18 17.5v5M22 17.5v5M26 17.5v5', '#fff', 1.8), r(28.5, 16.5, 5, 7, '#ffd15c', 1.5)],
  },
  'PC Doctor Online': {
    ground: '#fff',
    art: [r(11, 8, 18, 27, '#c8d6dc', 9), l('M20 8V3', '#8d9a99', 2.2), r(17.5, 15, 5, 14, '#e23f3f', 1), r(13, 19.5, 14, 5, '#e23f3f', 1)],
  },
  'Bureau of Real People': {
    ground: '#d6c08f',
    art: [r(4, 8, 32, 24, '#fffdf4', 2.5), c(13, 17, 4, '#5b7f8a'), p('M6.5 28c0-8 13-8 13 0Z', '#5b7f8a'), l('M23 15h9M23 20h9', '#9fb0b6', 2.2), t('OK?', 27.5, 29, 7, '#e2574c', 'rotate(-8 27 27)')],
  },
  // ---------- the site, and what was sold ----------
  [`${SITE_BRAND} Payouts`]: site([t('$', 20, 27, 16, '#0b6e6a')]),
  [`${SITE_BRAND} Partners`]: site([p('M20 13.5l2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7-4.8 2.7 1-5.5-4-3.8 5.4-.7Z', '#0b6e6a')]),
  [`${SITE_BRAND} Clips`]: CLIPS,
  [`${SITE_BRAND} Ads`]: site([t('AD', 20, 26.5, 12, '#0b6e6a')]),
  [`${SITE_BRAND} Emotes`]: site([c(15.5, 18.5, 1.8, '#0b6e6a'), c(24.5, 18.5, 1.8, '#0b6e6a'), l('M12.500 14.500l5 2M27.500 14.500l-5 2M15 27.500c2-3 8-3 10 0', '#0b6e6a', 2.2)]),
  [`${SITE_BRAND} Legal`]: site([t('§', 20, 27.5, 16, '#0b6e6a')]),
  [SITE_BRAND]: CLIPS,
  [`${SITE_BRAND} Highlights`]: site([p('M16 15.5v12l10-6Z', '#0b6e6a')]),
  'Merch Desk': {
    ground: '#11414a',
    art: [p('M13 9c2.5 3.5 11.5 3.5 14 0l9 6-4 7.5-4-2V36H12V20.5l-4 2L4 15Z', '#ffb347'), p('M13 9c-.5-8 14.5-8 14 0-2.5 3.5-11.5 3.5-14 0Z', '#d97f14'), r(15, 21, 10, 2.2, '#5a3200'), r(15, 25, 7, 2.2, '#5a3200')],
  },
  'Early Access Tips': {
    ground: '#ffdf8a',
    art: [r(9.5, 10, 21, 26, '#fffdf4', 5), r(8, 5.5, 24, 5.5, '#b97a1a', 2), c(15, 31, 3.6, '#ffb52e'), c(22, 32, 3.6, '#e89a1c'), c(26, 27, 3.6, '#ffb52e'), c(18.5, 25.5, 3.6, '#e89a1c'), r(16, 7, 8, 2, '#5a3a00', 1)],
  },
  // ---------- the machines ----------
  Claude: CLAUDE,
  Mom: {
    ground: '#ffd0d6',
    art: [
      c(20, 7.5, 5, '#7a4b34'),
      c(20, 19, 12, '#7a4b34'),
      p('M7 40c0-9 6-12 13-12s13 3 13 12Z', '#3b8ea5'),
      c(20, 21, 9.2, '#ffd9b8'),
      p('M10.6 18.5c4-1 7-3 9-6 2 3 6 5 9.8 6-.6-6.4-4.6-9-9.6-9s-8.800 2.600-9.200 9Z', '#7a4b34'),
      ...[15.5, 24.5].map((x) => <circle key={x} cx={x} cy={21.5} r={3.4} fill="#fff" stroke={INK} strokeWidth={1.5} />),
      c(15.5, 21.8, 1.2, INK),
      c(24.5, 21.8, 1.2, INK),
      l('M18.900 21.500h2.200', INK, 1.4),
      l('M16.500 26.600c2 1.800 5 1.800 7 0', '#c0394b', 1.8),
    ],
  },
  'Claude (terminal 1)': TERMINAL,
  OpenAI: {
    ground: '#cfe0d6',
    art: [r(8, 4, 25, 32, '#2f4d3d', 2.5), r(8, 4, 5, 32, '#1f3529', 2), l('M20 15l-4 5 4 5M25.5 15l4 5-4 5', '#d6f5c8', 2.6)],
  },
  Codex: {
    ground: '#cfe0d6',
    art: [r(8, 4, 25, 32, '#2f4d3d', 2.5), r(8, 4, 5, 32, '#1f3529', 2), l('M20 15l-4 5 4 5M25.5 15l4 5-4 5', '#d6f5c8', 2.6)],
  },
  'Mimicry Voice AI': {
    ground: '#7a2fd0',
    art: [p('M13 38V17a9 9 0 0 1 18 0c0 9-6 13-6 21Z', '#4fe08a'), p('M13.5 14C7 13.5 4 18.5 6.5 24c2-3.5 4.5-3.5 7.5-3.5Z', '#ffd15c'), c(19, 15.5, 3.2, '#fff'), c(18.3, 15.5, 1.5, INK), p('M25 38c0-8 6-12 6-20 4 6 4 14 2 20Z', '#2fae62')],
  },
  'Prompt Daily': PAPER,
  'Claude API Billing': { ground: '#8fcac6', art: receipt('$') },
  'Island (terminal 2)': {
    ground: '#8fe3ff',
    art: [c(32, 8, 4.5, '#ffd15c'), r(0, 29, 40, 11, '#2a8fc0'), p('M5 31c4-8 26-8 30 0Z', '#f2d38a'), l('M19 27c0-7 1-10 3-14', '#8a5a2a', 3), l('M22 13c-6-5-11-2-12 2M22 13c6-4 10-1 11 3M22 13c-2-6 0-8 3-9', '#2f9f45', 3.4)],
  },
  'Account Security': {
    ground: '#55707a',
    art: [l('M13 18v-5a7 7 0 0 1 14 0v5', '#e8eef0', 3.8), r(7.5, 17, 25, 19, '#ffd15c', 4), c(20, 26.5, 6, '#fff'), c(20, 26.5, 2.8, INK)],
  },
  'Roblox Studio': {
    ground: '#ffcf8a',
    art: [p('M10 15l4-7.5h13l5 7.5Z', '#c9562c'), p('M14 14l2.5-4.5h4V14ZM22.5 14V9.5h3.5l3 4.5Z', '#ffe9c8'), r(3, 14.5, 34, 9, '#e0703a', 2.5), ...[5, 10, 15, 20, 25, 30, 35].map((x) => c(x, 25, 2.7, INK)), l('M3 35h34', '#a86a2a', 2.2)],
  },
  'Local Pond Authority': {
    ground: '#c9ecf2',
    art: [r(0, 29, 40, 11, '#5aa9c4'), p('M8 25c0 6 5 9 12 9s14-3 14-11c-3.5 2.5-7 2.5-10.5 1 1.5-2.5 2.3-5 1.2-8.3a6.2 6.2 0 0 0-12.2 1.3c0 3.5 1.2 4.5 1.2 6-2.5 0-5.7 0-5.7 2Z', '#ffe066'), p('M13 15.5 6 17.5l7 2.5Z', '#ff9a3a'), c(18, 15.5, 1.6, INK), l('M4 32.5h9M26 35.5h10', '#e8fbff', 1.6)],
  },
  'Business Banking': {
    ground: '#3a4a68',
    art: [p('M20 4 37 14H3Z', '#e8edf5'), r(6, 16.5, 5.5, 13, '#e8edf5'), r(17.2, 16.5, 5.5, 13, '#e8edf5'), r(28.5, 16.5, 5.5, 13, '#e8edf5'), r(3, 31, 34, 5, '#e8edf5', 1)],
  },
  'Corner PC Repair': {
    ground: '#ffbe85',
    art: [r(4, 6, 32, 22, '#3a2a1a', 3), r(7, 9, 26, 16, '#8fe3ff', 1), r(10, 13, 20, 7.5, '#f7d9b0', 3.7, 'rotate(-18 20 17)'), r(17, 14, 6, 5.5, '#e0b27a', 1, 'rotate(-18 20 17)'), r(16.5, 28, 7, 4, '#3a2a1a'), r(11, 32, 18, 3.5, '#3a2a1a', 1.5)],
  },
  // ---------- fans, and the others ----------
  'Dana K.': {
    ground: '#9fd3ff',
    art: [r(7, 3.5, 26, 33, '#fff', 1.5), ...[9, 14, 29, 33].map((y) => r(11, y, y === 9 ? 11 : 18, 1.6, '#b5c4c8')), t('C', 21.5, 28, 17, '#e8641b', 'rotate(-10 21 22)')],
  },
  "Benji's Owner": {
    ground: '#a8dfb8',
    art: [r(5, 11, 5, 8, '#c98a4a'), r(9, 17, 18, 10, '#c98a4a'), r(23, 7, 12, 12, '#d99a58'), r(23, 4, 5, 7, '#7a4a1f'), r(9, 27, 5, 8, '#a86d34'), r(22, 27, 5, 8, '#a86d34'), r(29, 10.5, 2.6, 2.6, INK), r(33, 14, 3.5, 3, INK)],
  },
  'Grandma Ruth': {
    ground: '#d9c4ff',
    art: [
      c(20, 7, 5.5, '#e4e8ec'),
      c(20, 20, 13.5, '#e4e8ec'),
      c(20, 22.5, 10.5, '#f6cfae'),
      l('M12.5 21a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M20.3 21a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0', '#5b44c9', 1.9),
      c(16.1, 21, 1.3, INK),
      c(23.9, 21, 1.3, INK),
      l('M16 28.5c2.5 2 5.5 2 8 0', '#a8582a', 1.9),
    ],
  },
  'Ms. Alvarez, Grade 6': {
    ground: '#2f6b4a',
    art: [p('M20 13.5c-4-4-14-2.5-14 7.5 0 9.5 7 16 10.5 16 1.5 0 2-.8 3.5-.8s2 .8 3.5.8C27 37 34 30.5 34 21c0-10-10-11.5-14-7.5Z', '#ff9a4a'), l('M20 13c0-3-.5-5-2-7', '#6b3a14', 2.4), p('M21.5 10c0-5 4-7.5 9-7.5 0 5-4 7.5-9 7.5Z', '#9fe08a')],
  },
  pixelpoppy: {
    ground: '#1b2f38',
    art: [r(16, 4, 8, 8, '#ff7ad9'), r(8, 12, 8, 8, '#ff7ad9'), r(24, 12, 8, 8, '#ff7ad9'), r(16, 20, 8, 5, '#ff7ad9'), r(16, 12, 8, 8, '#ffd15c'), r(18.5, 25, 3, 12, '#4fc25a'), r(21.5, 29, 7, 3, '#4fc25a')],
  },
  'Former Accountant': {
    ground: '#ffd9a0',
    art: [
      <g key="calculator" transform="rotate(-12 20 20)">
        {[r(9, 3.5, 22, 33, '#33463a', 3.5), r(12, 7, 16, 7, '#b8f0a8', 1), t('BYE', 20, 13, 7, '#1d3a14'), ...[18, 23.5, 29].flatMap((y) => [12, 18, 24].map((x) => r(x, y, 4, 3.8, '#e6ede2', 1)))]}
      </g>,
    ],
  },
  Mira: {
    ground: '#ff9f80',
    art: [p('M20 9C15 5 9 5 3 6.5v25C9 30 15 30 20 34c5-4 11-4 17-2.5v-25C31 5 25 5 20 9Z', '#fff'), l('M20 9.5V33', '#c98a7a', 1.8), l('M7 12.5c3-.6 6-.3 9 1.2M7 18c3-.6 6-.3 9 1.2M7 23.5c3-.6 6-.3 9 1.2', '#b5c4c8', 1.8), t('!!', 28.5, 25, 15, '#e8641b')],
  },
  'KEV (BIG FAN)': {
    ground: '#ffe066',
    art: [
      c(20, 16, 14, INK),
      c(20, 16, 11.6, '#fff8d0'),
      ...[0, 120, 240].map((a) => p(`M20 16C13.5 14 13 7 19 5.5c4 2 4 7 1 10.5Z`, '#2a7fd0', `rotate(${a} 20 16)`)).map((x, i) => <g key={i}>{x}</g>),
      c(20, 16, 2.4, INK),
      r(18.3, 29, 3.4, 5, INK),
      r(11.5, 33.5, 17, 3.5, INK, 1.7),
    ],
  },
  'a viewer': {
    ground: '#14201f',
    art: [c(8, 11, 2.9, '#ffd15c'), r(13.5, 8.3, 12, 5.4, '#ffd15c', 2.7), c(31.5, 11, 2.9, '#ffd15c'), c(8, 20, 2.9, '#ffd15c'), c(8, 29, 2.9, '#ffd15c'), r(13.5, 26.3, 12, 5.4, '#ffd15c', 2.7)],
  },
  'Nadia from chat': {
    ground: '#5fb89a',
    art: [p('M4 11C14 5 26 5 36 11L20 38Z', '#ffce5a'), l('M5 10.5c10-5 20-5 30 0', '#c9782e', 5), c(14.5, 17, 3.2, '#e0703a'), c(25, 18, 3.2, '#e0703a'), c(19.5, 27, 3.2, '#e0703a')],
  },
  'The Counter': { ground: '#c9d3d4', art: [l('M9 7v26M16 7v26M23 7v26M30 7v26', '#2c3e46', 3.4), l('M4 29 35 11', '#2c3e46', 3.4)] },
  'Leo, age 11': {
    ground: '#fffdf4',
    art: [
      l('M5 27.5h3M17 27.5h7M33 27.5h2.5c.5-5-1.5-7-6-7L25 13.5H14L10 20.5c-4 0-5.5 2-5 7', '#2a7fd0', 2.6),
      l('M9 28a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0M24.5 28a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0', INK, 2.4),
      c(32, 7, 3.8, '#ffb52e'),
      l('M25.5 7h-1.5M27 2.5l-1-1M27.5 12l-1 1M37.5 12.5l1 1', '#ffb52e', 2),
      l('M3 35c5-2 8 1 12-.5s8 1.5 12 0 6 .5 9-.5', '#4fbf5a', 2.6),
    ],
  },
  AntiClanker99: {
    ground: '#3a2230',
    art: [l('M20 12V7', '#9fb0b5', 2.2), c(20, 6, 2.4, '#9fb0b5'), r(8.5, 11.5, 23, 18, '#9fb0b5', 3.5), r(13, 16.5, 5, 5, INK, 1), r(22, 16.5, 5, 5, INK, 1), r(13.5, 24.5, 13, 2.4, INK), l('M5 5l30 30', '#ff8f3f', 4.2)],
  },
  'Disappointed Viewer': {
    ground: '#8fa3a8',
    art: [c(20, 20, 15.5, '#ffe066'), l('M10.5 16.5h6.5M23 16.5h6.5', INK, 2.8), l('M13 29c4-4.5 10-4.5 14 0', INK, 2.8)],
  },
  'A Real Developer': { ground: '#14201f', art: [c(20, 13, 5, '#4fe0a4'), p('M15 23h10v4c0 5-2.5 9-8 10.5l-1.5-3C18.5 33.5 20 32 20 30h-5Z', '#4fe0a4')] },
  'AI Growth Summit': {
    ground: '#ffd0b0',
    art: [p('M2 36 14 15l7 10 6-9 11 20Z', '#6a559f'), p('M14 15l-4 7 4-1.5 4 1.5Z', '#fff'), l('M6 23 15 9l7 7L32 4.5', '#ff7a1f', 3.4), p('M25.5 3H36v10.5Z', '#ff7a1f')],
  },
  'VibeButton Inc.': { ground: '#bcd2ff', art: [r(4, 23, 32, 12, '#33507a', 4), p('M8.5 23c0-15 23-15 23 0Z', '#ff7ad9'), l('M14 17c1-2.5 3-3.5 5-4', '#ffd0f2', 2.4)] },
  // ---------- traps. The one that copies a real sender has its stamp, nearly ----------
  'Opus Rewards Center': {
    ground: '#ffe14f',
    art: [l('M20 13C9 12 9 3 15 3c4 0 5 6 5 10 0-4 1-10 5-10 6 0 6 9-5 10', '#d9348c', 3), r(6, 18, 28, 19, '#ff5fb0', 2), r(4, 12.5, 32, 7, '#ff8fd0', 2), r(17, 12.5, 6, 24.5, '#fff')],
  },
  'Roblox Account Team': { ground: '#b5c9d6', art: [p('M20 3 35 7.5V19c0 10-7 16-15 18.5C12 35 5 29 5 19V7.5Z', '#33507a'), r(17.9, 11, 4.2, 12, '#fff', 2), c(20, 28.5, 2.7, '#fff')] },
  'Discount Token Broker': { ground: '#3a5a30', art: [p('M3 19 19 3h14a4 4 0 0 1 4 4v14L21 37Z', '#ffe066'), c(30.5, 9.5, 2.9, '#3a5a30'), t('%', 19.5, 26, 16, INK, 'rotate(45 19.5 21)')] },
  'Claude Billing Team': { ground: '#9cc6cf', art: receipt('S', 'rotate(5 20 20)') },
  'GPU Giveaway Official': {
    ground: '#24503a',
    art: [r(2.5, 14, 35, 17, '#6a7d86', 2.5), c(12.5, 22.5, 6.5, '#0b1418'), c(27.5, 22.5, 6.5, '#0b1418'), c(12.5, 22.5, 2, '#6fd3ff'), c(27.5, 22.5, 2, '#6fd3ff'), r(6, 31, 17, 3.5, '#ffc93f'), p('M31 1.5l1.8 4.7 4.7 1.8-4.7 1.8L31 14.5l-1.8-4.7L24.5 8l4.7-1.8Z', '#ffe066')],
  },
  'Clanker Removal Services': {
    ground: '#f0b888',
    art: [l('M27 13c0-6 5-5 5-10', '#9fb0b5', 3.4), l('M14 12V6.5', '#9fb0b5', 2.2), c(14, 5.5, 2.4, '#ffd15c'), r(11, 9, 14, 8, '#9fb0b5', 2), c(15.5, 12.5, 1.5, INK), c(20.5, 12.5, 1.5, INK), p('M8.5 18h23l-2 19h-19Z', '#51605f'), r(6, 15.5, 28, 4.5, '#3a4a4a', 2), l('M15 24l.8 9M20 24v9M25 24l-.8 9', '#8fa3a8', 1.9)],
  },
}

/** A stamp's edge, 48 by 48: six bites out of every side. */
const EDGE = (() => {
  const bites = (go: string): string => Array.from({ length: 6 }, () => `${go}`).join('')
  return `M0 0${bites('h1.8a2.2 2.2 0 0 0 4.4 0h1.8')}${bites('v1.8a2.2 2.2 0 0 0 0 4.4v1.8')}${bites('h-1.8a2.2 2.2 0 0 0-4.4 0h-1.8')}${bites('v-1.8a2.2 2.2 0 0 0 0-4.4v-1.8')}Z`
})()

type Sender = Pick<MailDef, 'from' | 'guest'>
const guestOf = (d: Sender) => (d.guest ? ROSTER.find((g) => g.id === d.guest)! : null)

/** The colour a letter is known by. */
export const groundOf = (d: Sender): string => guestOf(d)?.color ?? SIGNS[d.from.name]?.ground ?? '#51605f'

/** Whoever writes to him outside the mail he sees: Claude has answered her (content/allowed.ts). */
export const MOM: Sender = { from: { name: 'Mom', address: '' } }

/** Who writes. A guest's is their portrait, and it looks at you. */
export function Stamp({ d, live = false }: { d: Sender; live?: boolean }) {
  const guest = guestOf(d)
  const sign = SIGNS[d.from.name]
  return (
    <span className={`sm-stamp${guest ? ' guest' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <path d={EDGE} fill="#fdfbf3" />
        <g transform="translate(5 5) scale(.95)">
          <rect width="40" height="40" fill={groundOf(d)} />
          {!guest && (sign ? sign.art.map((part, i) => <Fragment key={i}>{part}</Fragment>) : t(initialOf(d), 20, 30, 28, '#fff'))}
        </g>
      </svg>
      {guest && <Vtuber who={guest.id} cut label={guest.id} mood="happy" at={live ? undefined : 0.5} />}
    </span>
  )
}
