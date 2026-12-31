import type { Beam, Eye, Frame, Sink, State, V3, World } from '../../types'

// A line: along things that stand there already, and the wheel must not touch the ground. What a place hands in.

/** A box: he is on the piece while the foot of his cheese is in one. */
export interface Room { f: Frame; half: V3 }
export interface Piece {
  rooms?: readonly Room[]
  /** The tops of what somebody carries about: these of his bodies (Actor.body), all of them without `of`. */
  who?: string
  of?: (body: number) => boolean
  /** What carries him on it and is somewhere else each time: his best run is kept as he was on that, and rolls on it the next time too. */
  carries?: (s: State) => Frame | null
  /** Rails: between so many metres of each. */
  rail?: { id: string; from?: number; to?: number }
  /** The strip of red rind that shows where it goes on: along these points, on what lies there or moves. It unrolls when he is on the piece before; the
   * first one's lies there always. `out`: how far the end of it has rolled out over to what comes, 0 to 1 (`comes`). */
  rind?: (s: State, w: World, out: number) => readonly V3[] | null
  /** Where what it lies on is not flat: puts a point of the strip onto that. Null: it is flat now. */
  over?: (s: State) => ((p: V3) => V3) | null
  /** So wide, in metres; a wire has a thin one. */
  wide?: number
  /** W alone goes along it, no faster than this. Whoever steers goes where he likes. */
  leads?: number
  /** It goes on to something that drives up: whether that is there now. Until it is, `rest` metres of the strip lie rolled up at its end, and whoever is led along it comes to stand before them. */
  comes?: (s: State) => boolean
  rest?: number
  /** Hands off he turns to this point, so that W alone goes on. */
  on?: (s: State, w: World) => V3 | null
  /** Whoever comes off it can begin again on it, and not only on the one before the last: there is a way up to it, and none near to those before. */
  again?: true
  /** Where one sees him from on it. */
  eye?: (s: State, own: Eye, shape: number) => Eye | null
  /** And it stays there, though somebody drives through between the two for a moment: his own eye would see less. */
  steady?: true
}

/** Who plays here, the first one first: noise/line.ts. */
export type LineVoice = 'exit' | 'trail'
export interface LineDef {
  id: string
  voice: LineVoice
  pieces: readonly Piece[]
  /** Its middle, and how far from there he can be and it still waits for him. */
  at: V3
  reach: number
  /** Where those are who live here: on the last piece he turns to them and bows. And where whoever looks at him then stands: he turns there afterwards, and cheers. */
  crowd: V3
  faces: V3
  /** Where on the last piece he stands then, if that matters. */
  mark?: V3
  /** Everybody here turns to him: each tick from the last chord on, `t` ticks after it. */
  won?: (s: State, w: World, t: number) => void
  /** What is different here once somebody has done it: `t` seconds since then. */
  after?: (sink: Sink, s: State, t: number) => void
  /** On its last piece: where a strip of cardboard hangs with how long it took him, x to the right as one reads and z towards whoever does. */
  time?: Frame
  /** And the light that throws. */
  shines?: () => readonly Beam[]
  /** What is to be seen while it plays, besides the strips. */
  draw?: (sink: Sink, s: State, me: LineMe) => void
  /** Whatever pushes him on it and is not of the still world: a gust across a wire. */
  step?: (s: State, w: World, me: LineMe) => void
  /** The same while the plug is pulled: whatever helps him on the way back up. */
  back?: (s: State) => void
}

export interface LineMe {
  /** The piece he is on, counted from 0; -1 none. */
  on: number
  /** How many bars there are of it, and the tick at which the last one came; 0 it sleeps. */
  got: number
  came: number
  /** The tick at which the plug was pulled, 0 while it plays. */
  off: number
  /** The tick of its last chord, 0 before that. */
  won: number
  /** He has not let go of W since. */
  keeps?: boolean
  /** When this run began, how often the wheel has been on the ground in it, and how many runs there have been. */
  since: number
  downs: number
  tries: number
  /** Ticks he has stood with his hands off. */
  idle: number
  /** He has left it, or the ground has him, for so many ticks. */
  away: number
  /** Ticks he has sat on something beside it, close over the ground. */
  sat: number
  /** For so many ticks he has been on the first piece. */
  first: number
  /** How far the strip of each piece has rolled out (`Piece.comes`), 0 to 1. And while the one he is on has not: where its roll lies, which way it would roll, and half its height. */
  out: number[]
  roll: { at: V3; yaw: number; r: number } | null
  /** This run, five times a second (track.ts), and the best one, packed. */
  now: number[]
  best: string
  /** The most bars he ever had. */
  most: number
  /** How long the last whole one took, in ticks, and the best; and the tick at which it was done for the first time, which is for good. 0 never. */
  last: number
  took: number
  done: number
}
