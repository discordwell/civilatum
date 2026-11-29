// You, walking around (user, 2026-11-28: "You're like an actual avatar and you walk around your apartment."):
// a made-up person in a bathrobe over a dress shirt and tie, pyjama bottoms, slippers and a lanyard, drawn
// side-on in the flat style of the hallway's neighbours. One skeleton of pivot groups; a pose sets their base
// angles (POSES below), and CSS moves them: the run from the solved gait (gait.ts), the rest from Avatar.css.
import { memo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ARM, CLIMB, CLIMB_DEFAULT_CYCLE, FIG_H, LEG, STAIR, avatarCycleSec, climbCycleSec, climbLegAt, gaitCss, solveArm, solveLeg } from './gait'
import type { StairWay } from './gait'
import './Avatar.css'

export type AvatarPose = 'idle' | 'walk' | 'sit' | 'knock' | 'eat' | 'phone' | 'stairs'
export const AVATAR_POSES: readonly AvatarPose[] = ['idle', 'walk', 'sit', 'knock', 'eat', 'phone', 'stairs']

/** How tall the avatar stands (feet to hair, px) in each place: a door is a little taller than you. */
export const AVATAR_SIZE = { room: 360, hallway: 230, street: 184 } as const

// The drawing's box in avatar units, with the feet at (0, 0) and x the way the avatar faces.
const VB_W = 200
const VB_TOP = 252
const VB_BOTTOM = 8
const VB_H = VB_TOP + VB_BOTTOM

/** The box an avatar `size` px tall takes, and where its feet are inside it. */
export function avatarBox(size: number): { width: number; height: number; footX: number; footY: number } {
  const k = size / FIG_H
  return { width: VB_W * k, height: VB_H * k, footX: (VB_W / 2) * k, footY: VB_TOP * k }
}

/** Where a seated avatar's seat is (under the robe), against its feet anchor, in px: put the chair's seat there. */
export function avatarSeat(size: number): { dx: number; dy: number } {
  const k = size / FIG_H
  return { dx: 0, dy: (LEG.hipY + SIT_DROP + 9.6) * k }
}

const INK = '#1e1622'
/** The avatar's colours: a teal terry robe, a work-red tie, lanyard green, lilac pyjamas, brown slippers. */
export const YOU = {
  skin: '#dba27c',
  skinDark: '#bd8460',
  hair: '#4a3426',
  robe: '#3d8a87',
  robeDark: '#2c6866',
  robeFar: '#2a5f5e',
  robeLight: '#9fd3c9',
  shirt: '#eef1f6',
  tie: '#b3261e',
  strap: '#2fae72',
  pj: '#8c7fbf',
  pjFar: '#6d619f',
  pjStripe: '#b4aade',
  slipper: '#7a4a2e',
  slipperFar: '#5e3822',
  fluff: '#f3e7d0',
} as const

// ---------- poses ----------

interface Joints {
  /** The hip's drop from standing, avatar units (down is positive). */
  hip: number
  lean: number
  head: number
  armN: number
  foreN: number
  armF: number
  foreF: number
  thighN: number
  kneeN: number
  footN: number
  thighF: number
  kneeF: number
  footF: number
  hem: number
  hemSkew: number
  hemScale: number
  badge: number
  tie: number
  belt: number
}

const SIT_DROP = 30

/** A standing leg with the ankle at `x` and the hip dropped by `drop`: thigh, knee, and a flat foot. */
function stand(x: number, drop = 1): { thigh: number; knee: number; foot: number } {
  const { thigh, knee } = solveLeg({ x, y: -LEG.ankle }, LEG.hipY + drop)
  return { thigh, knee, foot: -(thigh + knee) }
}

/** An arm reaching for (x, y) from the shoulder, in the torso's frame. */
function reach(x: number, y: number): { arm: number; fore: number } {
  const { upper, fore } = solveArm(x, y)
  return { arm: upper, fore }
}

const IDLE_N = stand(4)
const IDLE_F = stand(-5)
const REST: Joints = {
  hip: 1,
  lean: 2,
  head: 0,
  armN: 4,
  foreN: -14,
  armF: -3,
  foreF: -10,
  thighN: IDLE_N.thigh,
  kneeN: IDLE_N.knee,
  footN: IDLE_N.foot,
  thighF: IDLE_F.thigh,
  kneeF: IDLE_F.knee,
  footF: IDLE_F.foot,
  hem: 0,
  hemSkew: 0,
  hemScale: 1,
  badge: 0,
  tie: 0,
  belt: 6,
}

const KNOCK = reach(46, -38)
const EAT = reach(24, -46)
const PHONE = reach(30, -8)

/**
 * The near hand on the stair rail: STAIR.rail over the nosings, 40 units ahead of the feet, worked back into the
 * leaned torso's frame from the shoulder (-3, -86). The hand rides the rail as the scene moves you up the flight.
 */
function railReach(way: StairWay): { arm: number; fore: number } {
  const lean = (CLIMB.lean * Math.PI) / 180
  const shoulder = { x: -3 * Math.cos(lean) + 86 * Math.sin(lean), y: CLIMB.hipY - 3 * Math.sin(lean) - 86 * Math.cos(lean) }
  const hx = 40
  const hy = -way * (STAIR.rise / STAIR.run) * hx - STAIR.rise / 2 - STAIR.rail
  const dx = hx - shoulder.x
  const dy = hy - shoulder.y
  return reach(dx * Math.cos(lean) + dy * Math.sin(lean), -dx * Math.sin(lean) + dy * Math.cos(lean))
}

/** On the stairs, standing still: the frame of the climb with one foot a step above the other, a hand on the rail. */
function onStairs(way: StairWay): Joints {
  const n = climbLegAt(0.31, way)
  const f = climbLegAt(0.81, way)
  const rail = railReach(way)
  return {
    ...REST,
    hip: CLIMB.hipY - LEG.hipY,
    lean: CLIMB.lean,
    head: way > 0 ? 6 : 12,
    armN: rail.arm,
    foreN: rail.fore,
    armF: 4,
    foreF: -40,
    ...legs(n, f),
    hem: 2,
    belt: 10,
  }
}

/** Base angles for each pose; the walk's are only the frame a reduced-motion player sees. */
const POSES: Record<AvatarPose, Joints> = {
  idle: REST,
  walk: { ...REST, hip: 6, lean: 13, head: -6, armN: 30, foreN: -86, armF: -40, foreF: -100, ...legs(stand(16, 6), stand(-16, 6)), hem: 9, belt: 14, badge: -12, tie: -8 },
  sit: {
    ...REST,
    hip: SIT_DROP,
    lean: 7,
    head: 4,
    ...reachBoth(reach(44, 30), reach(40, 34)),
    thighN: -86,
    kneeN: 86,
    footN: 0,
    thighF: -82,
    kneeF: 84,
    footF: -2,
    badge: -6,
    belt: -40,
  },
  knock: { ...REST, lean: 1, armN: KNOCK.arm, foreN: KNOCK.fore, armF: 2, foreF: -18 },
  eat: { ...REST, lean: -1, head: -4, armN: EAT.arm, foreN: EAT.fore, armF: -6, foreF: -60 },
  phone: { ...REST, lean: 5, head: 16, armN: PHONE.arm, foreN: PHONE.fore, armF: -10, foreF: -70 },
  stairs: onStairs(1),
}
const STAIRS_DOWN = onStairs(-1)

function legs(n: { thigh: number; knee: number; foot: number }, f: { thigh: number; knee: number; foot: number }) {
  return { thighN: n.thigh, kneeN: n.knee, footN: n.foot, thighF: f.thigh, kneeF: f.knee, footF: f.foot }
}

function reachBoth(n: { arm: number; fore: number }, f: { arm: number; fore: number }) {
  return { armN: n.arm, foreN: n.fore, armF: f.arm, foreF: f.fore }
}

const r = (deg: number): CSSProperties => ({ ['--r' as string]: `${Math.round(deg * 10) / 10}deg` })

// ---------- the run's keyframes ----------

// Sampled from the gait model once, into one <style> in the document head (replaced, not duplicated, on reload).
if (typeof document !== 'undefined') {
  const id = 'av-gait'
  const el = document.getElementById(id) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id }))
  el.textContent = gaitCss()
}

/** Seconds per run cycle when nobody says how fast the avatar moves. */
export const AVATAR_DEFAULT_CYCLE = 0.36

// ---------- the drawing ----------

/** A pivot: `at` places the joint, the inner group turns about it (CSS sets its transform). */
function Pivot({ at, className, style, children }: { at: [number, number]; className: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <g className={className} style={style}>
        {children}
      </g>
    </g>
  )
}

function Leg({ side, j }: { side: 'n' | 'f'; j: Joints }) {
  const far = side === 'f'
  const pj = far ? YOU.pjFar : YOU.pj
  const thigh = far ? j.thighF : j.thighN
  const knee = far ? j.kneeF : j.kneeN
  const foot = far ? j.footF : j.footN
  return (
    <g className={`av-r av-thigh av-thigh-${side}`} style={r(thigh)}>
      <rect x="-8" y="-6" width="16" height="40" rx="8" fill={pj} />
      <Pivot at={[0, LEG.thigh]} className={`av-r av-knee av-knee-${side}`} style={r(knee)}>
        <rect x="-7" y="-5" width="14" height="29" rx="6.5" fill={pj} />
        <path d="M-2.4 -2 V17 M2.6 -2 V17" stroke={far ? YOU.pjFar : YOU.pjStripe} strokeWidth="1.8" opacity={far ? 0 : 0.9} />
        <rect x="-7.6" y="16" width="15.2" height="7" rx="3" fill={far ? '#5a4f88' : '#7467a8'} />
        <rect x="-4.6" y="22" width="9.2" height="6" fill={far ? YOU.skinDark : YOU.skin} />
        <Pivot at={[0, LEG.shin]} className={`av-r av-foot av-foot-${side}`} style={r(foot)}>
          <path d="M-7.5 5 L14 5 C19.5 5 21 0.5 17.5 -1.8 C13.5 -4.4 8 -4.6 3 -4.4 L-5 -4.4 C-8.5 -3.4 -8.8 2 -7.5 5 Z" fill={far ? YOU.slipperFar : YOU.slipper} />
          <rect x="-7.5" y="3.4" width="24" height="2.2" rx="1" fill="#3a2216" />
          <path d="M-7.6 -3.6 C-6 -7.6 4 -7.8 6.6 -3.8 C3 -1.8 -4 -1.6 -7.6 -3.6 Z" fill={far ? '#d9ccb3' : YOU.fluff} />
          <circle cx="15.5" cy="-1.6" r="2.4" fill={far ? '#d9ccb3' : YOU.fluff} />
        </Pivot>
      </Pivot>
    </g>
  )
}

function Arm({ side, j }: { side: 'n' | 'f'; j: Joints }) {
  const far = side === 'f'
  const robe = far ? YOU.robeFar : YOU.robe
  const cuff = far ? YOU.robeDark : YOU.robeLight
  const skin = far ? YOU.skinDark : YOU.skin
  return (
    <Pivot at={[-3, -86]} className={`av-r av-arm av-arm-${side}`} style={r(far ? j.armF : j.armN)}>
      <rect x="-10" y="-7" width="20" height={ARM.upper + 10} rx="9.5" fill={robe} />
      {!far && <Terry dots={ARM_TERRY} />}
      <Pivot at={[0, ARM.upper]} className={`av-r av-fore av-fore-${side}`} style={r(far ? j.foreF : j.foreN)}>
        <circle cx="0" cy={ARM.fore} r="6" fill={skin} />
        <circle cx="4.2" cy={ARM.fore - 2.4} r="2.8" fill={skin} />
        {/* a bathrobe's wide sleeve, its cuff turned back */}
        <path d={`M-9 -2 H9 L12.4 ${ARM.fore - 9} H-12.4 Z`} fill={robe} />
        <path d={`M-13.4 ${ARM.fore - 14} H13.4 L12.6 ${ARM.fore - 5} C6 ${ARM.fore - 3.4} -6 ${ARM.fore - 3.4} -12.6 ${ARM.fore - 5} Z`} fill={cuff} />
        <path d={`M-13 ${ARM.fore - 10} H13`} stroke={far ? YOU.robeFar : YOU.robe} strokeWidth="1.4" opacity="0.7" />
        {side === 'n' && <Held />}
      </Pivot>
    </Pivot>
  )
}

/** What the near hand holds: drawn for every pose, shown by the pose's CSS (a burrito, the phone). */
function Held() {
  return (
    <g transform={`translate(0 ${ARM.fore})`}>
      <g className="av-held av-held-eat">
        <g transform="rotate(-62)">
          <rect x="-7.4" y="-27" width="14.8" height="31" rx="7" fill="#e9c98f" />
          <circle cx="-2.6" cy="-12" r="1.6" fill="#c99a5a" />
          <circle cx="3" cy="-17" r="1.2" fill="#c99a5a" />
          <path d="M-7.4 -26 C-5 -29.6 -2 -25.6 0 -28.6 C2 -25.6 5 -29.6 7.4 -26 L7.4 -23 H-7.4 Z" fill="#6b3f26" />
          <circle cx="-3.4" cy="-25.4" r="1.6" fill="#f4efe3" />
          <circle cx="2.4" cy="-25" r="1.5" fill="#5bbf5a" />
          <path d="M-7.6 -4 H7.6 V2.6 C7.6 6 -7.6 6 -7.6 2.6 Z" fill="#cfd5de" />
          <path d="M-5 -2 l2 3 l2 -3 l2 3 l2 -3" stroke="#9aa3b0" strokeWidth="1.1" fill="none" />
        </g>
      </g>
      <g className="av-held av-held-phone">
        <g transform="rotate(-8)">
          <rect x="-1" y="-20" width="11" height="20" rx="2.4" fill={INK} />
          <rect x="0.6" y="-18.2" width="7.8" height="15" rx="1" fill="#9fd8ff" className="av-screen" />
          <path d="M2 -15 h5 M2 -12 h3.5 M2 -9 h4.6" stroke="#1b2f55" strokeWidth="1" />
        </g>
      </g>
    </g>
  )
}

function Head({ j }: { j: Joints }) {
  return (
    <Pivot at={[5, -100]} className="av-r av-head" style={r(j.head)}>
      <g transform="translate(-1 -31)">
        <ellipse cx="0" cy="0" rx="17.5" ry="20" fill={YOU.skin} />
        {/* the jaw, a day unshaven */}
        <path d="M-6 8 C-1 16 6 20 12.5 18.6 C16 17.6 17.4 14 17 10.6 C14.4 12 12 12.2 10 11.4 C4.6 11.6 -1 9.6 -6 5 Z" fill={YOU.hair} opacity="0.16" />
        {/* hair: the back of the head and a cowlick nobody has fixed since March */}
        <path d="M-17.4 7 C-19.6 -13 -8 -22.4 3 -21.4 C11.6 -20.6 16.6 -15.4 17.6 -8.6 C13 -12.4 7 -12.6 2.4 -10.4 C-2.4 -7.6 -5 -3 -6.4 3.4 C-8.4 9.6 -12 12.2 -14.4 12.8 C-16.4 11 -17.4 9 -17.4 7 Z" fill={YOU.hair} />
        <Pivot at={[-2, -19]} className="av-r av-hair">
          <path d="M-9 4 L-15 -10 L-4.6 -1 L-1.4 -14 L3.6 -1.6 L12.4 -8 L10 3.6 Z" fill={YOU.hair} />
          <path d="M-13 9 L-23.4 7 L-15.2 2.6 Z" fill={YOU.hair} />
        </Pivot>
        <ellipse cx="-3" cy="2" rx="4.6" ry="6.6" fill={YOU.skinDark} />
        <path d="M-3.4 -1.6 q2.4 3.4 0 6.6" stroke={YOU.skin} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* the face, looking where you are going */}
        <path d="M15.2 -6 C18.6 -3 22.8 1.4 21.4 4.2 C20.4 6 17.8 6.2 15.6 5.4 Z" fill={YOU.skin} />
        <path d="M17 5 q1.8 0.4 3.2 -0.8" stroke={YOU.skinDark} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <Pivot at={[10, -2.6]} className="av-blink">
          <circle cx="0" cy="0" r="2.2" fill={INK} />
        </Pivot>
        <path d="M7 1.6 q2.8 1.8 5.6 0.2" stroke={YOU.skinDark} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M5.6 -8.8 q4.2 -2.6 8.6 -0.4" stroke={INK} strokeWidth="2.3" fill="none" strokeLinecap="round" opacity="0.85" />
        <path className="av-mouth" d="M11.8 12.4 q2.2 0.9 4.4 -0.2" stroke={YOU.skinDark} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </Pivot>
  )
}

function Torso({ j }: { j: Joints }) {
  return (
    <g>
      {/* sitting, the robe falls over your lap instead */}
      <g className="av-lap" transform={`rotate(${-j.lean})`}>
        <path d="M-18.6 -38 L22 -38 C24 -26 27.4 -14.6 33 -11 C37.6 -8.4 39 -1 37.6 5 L36.4 11.4 L27.6 12.4 C26.8 9.6 24 8.6 20 8.6 L-21 9.6 C-22.4 -6 -21.6 -24 -18.6 -38 Z" fill={YOU.robe} />
        <path d="M27.6 12.4 L36.4 11.4 L37.2 7 L28.2 8 Z" fill={YOU.robeLight} />
        <path d="M-6 -2 C6 -4 18 -6 30 -8 M10 2 C18 0 26 -1 34 -4" stroke={YOU.robeDark} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7" />
        <rect x="8" y="-14" width="14" height="13" rx="2.4" fill={YOU.robeDark} transform="rotate(-8 15 -8)" />
      </g>
      {/* the skirt of the robe, from the belt to just above the knee, with a soft terry hem */}
      <Pivot at={[0, -38]} className="av-hem" style={{ ...r(j.hem), ['--k' as string]: `${j.hemSkew}deg`, ['--s' as string]: j.hemScale }}>
        <path d="M-18.6 -2 C-20.6 18 -23 40 -25.4 58 L26 58 C25 40 23.4 18 21.6 -2 Z" fill={YOU.robe} />
        <Terry dots={SKIRT_TERRY} />
        <path d="M2 4 C3 24 3.6 38 4.4 52" stroke={YOU.robeDark} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M-12 8 C-13 26 -14 38 -15.2 50" stroke={YOU.robeDark} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
        <path d={`M-25.6 52.6 L26 52.6 L26.2 58 ${'q-3.2 3.8 -6.4 0 '.repeat(8)}Z`} fill={YOU.robeLight} />
        {/* the robe's front band, carried down from the shawl collar */}
        <path d="M17.4 -2 L22 -2 C23.4 18 25 38 26 52.6 L21 52.6 C20.2 36 19 18 17.4 -2 Z" fill={YOU.robeLight} />
        {/* a pocket with a pen in it, which is how you know it is a work robe */}
        <rect x="3" y="14" width="14" height="15" rx="2.4" fill={YOU.robeDark} />
        <rect x="3" y="14" width="14" height="4" rx="2" fill={YOU.robeLight} />
        <rect x="6" y="8" width="2.6" height="9" rx="1" fill="#1b2f55" />
      </Pivot>
      <rect x="-1" y="-110" width="13" height="16" rx="5" fill={YOU.skinDark} />
      {/* where the robe falls open: the work shirt over a desk belly, its collar, and the tie */}
      <path d="M2 -108 C10 -105 17 -98 20 -88 C23 -78 28.4 -68 28.6 -56 C28.8 -48 27 -42 24.6 -36 L6 -36 Z" fill={YOU.shirt} />
      <path d="M18 -96 C21.4 -86 25.6 -76 27.4 -64" stroke="#cfd6e2" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M3 -108.6 L14.8 -102.2 L8.4 -96.6 Z" fill="#ffffff" />
      <path d="M3 -108.6 L14.8 -102.2 L8.4 -96.6" stroke="#cfd6e2" strokeWidth="1" fill="none" strokeLinejoin="round" />
      <Pivot at={[11.2, -100.4]} className="av-r av-tie" style={r(j.tie)}>
        <path d="M-3.2 -1.6 L3.6 -1.2 L2.8 5 L-2.4 5 Z" fill="#8f1c16" />
        <path d="M-2.4 5 L3.6 5 L17.4 49.6 L15 56 L9.6 51.4 Z" fill={YOU.tie} />
        <path d="M0.6 13.4 L6.4 12 M3.6 23.4 L9.4 22 M6.6 33.4 L12.4 32 M9.6 43.4 L15.2 42" stroke="#ffd166" strokeWidth="1.4" opacity="0.75" />
      </Pivot>
      {/* the robe, from the back round to its front edge */}
      <path d="M-4 -104 C3 -100 8 -94 10.4 -86 C12.4 -76 14 -64 17.6 -52 C19 -46 20.4 -41 22 -36 L-19 -36 C-20.6 -52 -20.4 -70 -18.4 -85 C-16.4 -98 -11 -104 -4 -104 Z" fill={YOU.robe} />
      <path d="M-18.4 -85 C-20 -70 -20.2 -52 -19 -37 L-13.6 -37 C-14.6 -52 -14.6 -70 -13 -85 Z" fill={YOU.robeDark} opacity="0.55" />
      <Terry dots={BODY_TERRY} />
      {/* the belt and its knot */}
      <rect x="-19" y="-42" width="42.4" height="8" rx="3.4" fill={YOU.robeDark} />
      <Pivot at={[20.6, -37.6]} className="av-r av-belt" style={r(j.belt)}>
        <rect x="-3" y="0" width="6" height="21" rx="2.8" fill={YOU.robeDark} />
        <rect x="1.4" y="-1" width="6" height="17" rx="2.8" fill={YOU.robeDark} transform="rotate(-16 4 0)" />
        <rect x="-3.6" y="17" width="7" height="4" rx="2" fill={YOU.robeLight} />
      </Pivot>
      <ellipse cx="21" cy="-38" rx="4.8" ry="4.4" fill={YOU.robeDark} />
      {/* the badge, which swings (its strap goes round the neck over the collar, in Lapel) */}
      <Pivot at={[8.6, -98]} className="av-r av-badge" style={r(j.badge)}>
        <path d="M0 0 L3.4 30" stroke={YOU.strap} strokeWidth="2.6" />
        <rect x="2" y="28.4" width="3" height="3.4" fill="#9aa0a8" />
        <g transform="rotate(-6 3.6 37)">
          <rect x="-2.4" y="31" width="12" height="15" rx="1.6" fill="#eef0f5" stroke="#6f7a8c" strokeWidth="0.8" />
          <rect x="-2.4" y="31" width="12" height="3.8" rx="1.4" fill="#1b2f55" />
          <rect x="-0.6" y="36.4" width="4.4" height="5" fill="#9fb4d8" />
          <path d="M4.8 37.4 h3.4 M4.8 40 h2.6 M-0.6 43.4 h8.6" stroke="#9aa0a8" strokeWidth="1" />
        </g>
      </Pivot>
    </g>
  )
}

/**
 * The shawl collar: a broad terry roll from the nape, over the shoulder and down the chest to the belt, lighter than
 * the robe. Drawn over the near arm, as a collar lies over the sleeve's top, with the lanyard's strap over it.
 */
function Lapel() {
  return (
    <g>
      <path d="M-18.4 -94 C-20 -108 -11 -116 -1 -112 C6 -109 10.4 -101 11.6 -91 C13 -80 14.6 -68 18 -56 C19.6 -50 21 -45 22.6 -41 L14.8 -41 C12.8 -47 11.4 -53 10 -60 C7.8 -71 6.6 -82 5 -90 C3.6 -97 0 -102.4 -5 -103.4 C-10 -104.4 -13 -101 -13.4 -95.6 Z" fill={YOU.robeLight} />
      <path d="M-14.6 -96 C-14 -102.6 -10 -106 -4.6 -105 C1 -104 4.6 -98.6 6.2 -90 C7.8 -81 9 -70 11.4 -59 C12.6 -53 13.8 -47 15.4 -42" stroke={YOU.robe} strokeWidth="1.6" fill="none" opacity="0.55" strokeLinecap="round" />
      <Terry dots={LAPEL_TERRY} light />
      <path d="M-6 -106.4 C-1 -103 3.6 -99.6 8.6 -98" stroke={YOU.strap} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  )
}

// Terry: little loops of darker thread, so the robe reads as towelling and not as a coat.
const SKIRT_TERRY: readonly (readonly [number, number])[] = [
  [-14, 6], [-6, 12], [10, 6], [-18, 20], [-9, 26], [0, 34], [12, 34], [-20, 36], [-12, 42], [-3, 44], [8, 42], [16, 40], [-22, 48], [-6, 50], [13, 49],
]
const BODY_TERRY: readonly (readonly [number, number])[] = [
  [-15, -92], [-10, -84], [-16, -76], [-8, -70], [-14, -62], [-6, -56], [-15, -48], [-8, -44], [2, -50], [6, -62],
]
const LAPEL_TERRY: readonly (readonly [number, number])[] = [
  [-15, -102], [-8, -109], [1, -108], [7, -98], [9, -86], [11.6, -74], [14, -62], [17.6, -50],
]
const ARM_TERRY: readonly (readonly [number, number])[] = [
  [-4, 2], [4, 8], [-5, 15], [3, 21], [-3, 28], [5, 32],
]

function Terry({ dots, light = false }: { dots: readonly (readonly [number, number])[]; light?: boolean }) {
  return (
    <g fill={light ? '#5f9c97' : YOU.robeDark} opacity={light ? 0.55 : 0.5}>
      {dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="1.1" />
      ))}
    </g>
  )
}

interface AvatarProps {
  pose: AvatarPose
  /** 1 faces right, -1 faces left. */
  facing: 1 | -1
  /** Feet to the top of the hair, px. AVATAR_SIZE has the size for each place. */
  size: number
  /** In an SVG: where the feet touch the ground. Left out, the avatar is a plain box (see avatarBox). */
  x?: number
  y?: number
  /**
   * How fast the scene moves the avatar, in the same px as `size`; sets the step so the feet do not slide. On the
   * stairs it is the speed across, and the scene moves the feet anchor along the flight's line (STAIRWELL_ART.up).
   */
  pxPerSec?: number
  /** On the stairs: climbing (the default) or going down. */
  climb?: 'up' | 'down'
  className?: string
}

function AvatarImpl({ pose, facing, size, x, y, pxPerSec, climb = 'up', className }: AvatarProps) {
  const box = avatarBox(size)
  const stairs = pose === 'stairs'
  const down = stairs && climb === 'down'
  const j = down ? STAIRS_DOWN : POSES[pose]
  const cycle = stairs ? (pxPerSec ? climbCycleSec(size, pxPerSec) : CLIMB_DEFAULT_CYCLE) : pxPerSec ? avatarCycleSec(size, pxPerSec) : AVATAR_DEFAULT_CYCLE
  const place = x !== undefined && y !== undefined ? { x: x - box.footX, y: y - box.footY } : {}
  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      width={box.width}
      height={box.height}
      {...place}
      overflow="visible"
      className={`av av-pose-${pose}${down ? ' av-down' : ''}${className ? ` ${className}` : ''}`}
      style={{ ['--av-cycle' as string]: `${Math.round(cycle * 1000) / 1000}s` }}
      aria-hidden="true"
    >
      <g transform={`translate(${VB_W / 2} ${VB_TOP}) scale(${facing} 1)`}>
        <Pivot at={[0, 0]} className="av-shadow">
          <ellipse cx={pose === 'sit' ? 18 : 2} cy="1" rx="30" ry="5" fill="#000" opacity="0.22" />
        </Pivot>
        <g transform={`translate(0 ${LEG.hipY})`}>
          <g className="av-hip" style={{ ['--y' as string]: `${j.hip}px` }}>
            <g className="av-r av-lean av-lean-back" style={r(j.lean)}>
              <Arm side="f" j={j} />
            </g>
            <Leg side="f" j={j} />
            <Leg side="n" j={j} />
            <g className="av-r av-lean" style={r(j.lean)}>
              <Torso j={j} />
              <Head j={j} />
              <Arm side="n" j={j} />
              <Lapel />
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}

/** The player character. Presentational: the scene decides where it stands, which way it faces and what it does. */
export const Avatar = memo(AvatarImpl)
