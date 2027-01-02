// What every pass needs from WebGL2: programs that compile side by side, pictures to draw into, and corners packed small.
import { dice, FLOATS } from '../../deadwatch/ending/mesh'
import { isGrown, readCorner } from '../alp/grown'

export type GL = WebGL2RenderingContext

export interface Pass {
  use(): void
  /** Has it made, if nobody has yet (`holds`). */
  ask(): void
  /** Whether it is compiled: asked without waiting for it. */
  ready(): boolean
  at(name: string): WebGLUniformLocation | null
  /** Tells it a whole number, a slot of a picture mostly. It remembers what it has been told: most of what every program was told in every picture was what it knew. */
  int(name: string, v: number): void
  dispose(): void
}

/** Every program of a canvas that is not thrown away yet: what the card has against it, and whether it is compiled. */
const made = new WeakMap<GL, Map<WebGLProgram, { trouble(): string | null; ready(): boolean }>>()
const firsts = new WeakMap<GL, number>()
/** How many of them have drawn. */
export const drawnWith = (gl: GL): number => firsts.get(gl) ?? 0
/** What the card has against any of them, and whose pictures lie in one slot: nothing, if all is well. Waits until they are compiled. */
export const troubles = (gl: GL): string[] => [...made.get(gl)?.values() ?? []].flatMap(({ trouble }) => trouble() ?? [])

/** Said by work that is done bit by bit, when there is nothing for it to do now but to wait: whoever steps through it comes back with the next picture. */
export const LATER = 'later'
/** Takes steps of it until so late, or until it has to wait. True: it is done. */
export function steps(work: Iterator<unknown>, until: number): boolean {
  while (performance.now() < until) {
    const step = work.next()
    if (step.done) return true
    if (step.value === LATER) return false
  }
  return false
}
/** So many seconds at the most one waits for a card that does not say when it is done. */
const PATIENCE = 40
/**
 * Until the card has compiled everything it has been asked for. Whoever draws with a program before that stands still, and the whole page with it: where every shader is new to the machine, as it is for everybody who
 * comes for the first time, the alp had held its breath for six seconds, and the stream for twelve, while the show after Publish was got ready (2027-01-01).
 */
export function* compiled(gl: GL): Generator<typeof LATER> {
  const from = performance.now()
  while ([...made.get(gl)?.values() ?? []].some((p) => !p.ready()) && performance.now() - from < PATIENCE * 1000) yield LATER
}

/** Whether a program of this card is made for a certain picture: for another number of samples, or other colours, it compiles once more, with the next drawing. */
export function isFirm(gl: GL): boolean {
  const asks = gl.getExtension('WEBGL_debug_renderer_info')
  return /metal|vulkan|apple/i.test(String(gl.getParameter(asks ? asks.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
}

/** A card that can do more than the plainest picture, whatever happens: Apple's for its computers (pace.ts, `able`). Chrome says which one it is. */
export function isAble(gl: GL): boolean {
  const asks = gl.getExtension('WEBGL_debug_renderer_info')
  return /apple m\d/i.test(String(gl.getParameter(asks ? asks.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
}

/** Whether there is no card, and the machine paints by itself: every picture takes a second or more. */
export function isSoft(gl: GL): boolean {
  const asks = gl.getExtension('WEBGL_debug_renderer_info')
  return /llvmpipe|swiftshader|software/i.test(String(gl.getParameter(asks ? asks.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
}

/** What a card has compiled and for how many milliseconds it heard nobody meanwhile, for whoever measures it; the programs it was asked for, and those that have drawn for the first time, or in another way than before, since it was last asked. */
const learned = new WeakMap<GL, { asked: string[]; names: string[]; all: [programs: string, ms: number][] }>()
export function learns(gl: GL): { asked: string[]; names: string[]; all: [programs: string, ms: number][] } {
  if (!learned.has(gl)) learned.set(gl, { asked: [], names: [], all: [] })
  return learned.get(gl)!
}
/** A card that has done with it so soon, in milliseconds, had nothing to compile. */
const QUICK = 45
/**
 * How much a card is given at a time. It compiles one program after the other, and whatever it says about being done (`ready`) the last of it only when something is drawn with it: up to a second for each, and for so long
 * it hears nobody, and the whole page stands still. Whoever draws with a new one while others are still on their way stands behind all of those, too. So the alp's mountains, clouds and first picture had been seven seconds
 * in one piece, and with the show after Publish they came right as he pressed (2027-01-01). Therefore all programs are asked for first, and our own work is done meanwhile (`together`); when it has them it gets one
 * thing to draw, and the next when it has done with that; and more each time as long as it is quick with them, as where it had them all from another day.
 */
function pacing(gl: GL) {
  let many = 1, fresh = 1, given: WebGLSync | null = null, at = 0, took = 0, least = Infinity
  return {
    /** So many things it knows how to draw; and so many programs it has never drawn with. */
    get many() { return many },
    get fresh() { return fresh },
    /** Something else comes now: that it was quick with the last one says nothing about it. The small pictures it had painted for itself had been, and then it got all the programs of the world at once. */
    begins(): void { many = fresh = 1 },
    /** That was all for now. */
    gives(): void {
      if (given) gl.deleteSync(given)
      else at = performance.now()
      given = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    },
    /** It is still at it. Or it was for so long that the rest of the page has its turn first: `share` of that time. */
    rests(share: number): boolean {
      const now = performance.now()
      if (given) {
        if (!gl.isContextLost() && now - at < 10_000 && gl.getSyncParameter(given, gl.SYNC_STATUS) !== gl.SIGNALED) return true
        gl.deleteSync(given)
        given = null
        ;[took, at] = [now - at, now]
        least = Math.min(least, took)
        // On a slow machine even one that compiled nothing takes its time.
        const { names, all } = learns(gl), quick = took < Math.max(QUICK, least * 1.6)
        if (names.length) {
          all.push([names.splice(0).join(' '), Math.round(took)])
          fresh = quick ? fresh + 2 : 1
        } else many = quick ? many * 2 : 1
      }
      return took >= QUICK && now - at < took * share
    },
  }
}
const paces = new WeakMap<GL, ReturnType<typeof pacing>>()
/** One for everybody who gives the same card something. */
function paceOf(gl: GL): ReturnType<typeof pacing> {
  if (!paces.has(gl)) paces.set(gl, pacing(gl))
  return paces.get(gl)!
}

/**
 * What the card paints for itself before the first picture (the relief of all stuffs, the mountains, the clouds), piece by piece. `share`: what of the time it took the page has to itself. Without one somebody needs it
 * in this very picture, and whoever does not let go of the page never hears that the card has done. `aside`: it is our own work, in which the card paints something now and then, and it goes on meanwhile.
 */
export function* piecemeal<T>(gl: GL, work: Generator<unknown, T, void>, share?: () => number, aside = false): Generator<unknown, T, void> {
  if (!share) return yield* work
  const pace = paceOf(gl), { names } = learns(gl)
  for (let n = 1; ; n++) {
    // Asked also by whoever does not wait, so that nobody thinks it took until somebody asked.
    while (pace.rests(aside ? 0 : share()) && !aside) yield LATER
    if (!aside) yield* inTurn(gl)
    const x = work.next()
    if (names.length || (!aside && n >= pace.many)) {
      pace.gives()
      n = 0
    }
    if (x.done) return x.value
    yield x.value
  }
}
/** Several works side by side: while one of them waits for the card the others go on. */
export function* together(gl: GL, ...works: Iterator<unknown, unknown, void>[]): Generator<unknown, void, void> {
  while (works.length) {
    let waits = true
    for (const work of [...works]) {
      const x = work.next()
      // Nobody writes into what another one has left bound.
      gl.bindVertexArray(null)
      if (x.done) works.splice(works.indexOf(work), 1)
      else if (x.value !== LATER) yield x.value
      waits &&= !x.done && x.value === LATER
    }
    if (waits) yield LATER
  }
}

/**
 * What a card has made ready, and what it may make ready in this picture. It compiles a program when it draws with it, and once more for every other kind of drawing: into another kind of picture, with other blending, another mask, or
 * with what goes thin sample by sample. All of that stands still meanwhile, up to a second for the long ones. So whoever draws is asked at the drawing itself and not when he puts a program on: counted there, a program that had nothing
 * to draw was taken for one the card knew, and came later with four others in one picture, and of what stands before him like glass nobody had counted the two further kinds (1.8 s, 2027-01-02).
 */
interface Ready {
  /** The program that is on. */
  on: { name: string; weighs: number; had: Set<string> } | null
  /** How much may still draw for the first time in this picture; whether something has; and whether something would have and was not drawn. */
  left: number
  some: boolean
  missed: boolean
  /** Nobody sees this picture before it is whole: then nothing of it comes onto the page. */
  dark: boolean
  /** It is drawn for nobody, so that the card makes ready whatever there is (`forNobody`). */
  nobody: boolean
  /** Something has drawn for the first time in the last picture that one sees; or since, beside it; and somebody waits for his turn to (`inTurn`). After the last two nothing does in the next one. */
  news: boolean
  aside: boolean
  asks: boolean
  /** One sees pictures by now. */
  seen: boolean
  /** Whether the card has drawn like this with the program that is on. */
  knows(): boolean
  /** The card has forgotten everything: one draws as at the very beginning. */
  anew(): void
}
const readies = new WeakMap<GL, Ready>()
/** Of what kind the pictures are that one draws into: for a card all of one kind are the same. What has none is painted once and then kept, a tile, the light on the clouds: nobody would notice that it is missing, and so it is
 * always done. */
const framed = new WeakMap<WebGLFramebuffer, string>()
/** A frame for whoever lays something over the light without writing down how deep it is: in every picture the colour of that one is hung into it. */
export function laidOver(gl: GL, kind = 'packed'): WebGLFramebuffer {
  const frame = gl.createFramebuffer()!
  framed.set(frame, kind)
  return frame
}
let strangers = 0
const KEPT = 'kept'
const DRAWS = ['drawArrays', 'drawArraysInstanced', 'drawElements', 'drawElementsInstanced'] as const, MANY = ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL'] as const
/** A long program counts for several: the first ten are nothing but shadows, and after them it had got five long ones at once. */
const weighs = (frag: string): number => 1 + Math.floor(frag.length / 25_000)
function readyOf(gl: GL): Ready {
  const was = readies.get(gl)
  if (was) return was
  const me: Ready = { on: null, left: Infinity, some: false, missed: false, dark: false, nobody: false, news: false, aside: false, asks: false, seen: false, knows: () => !!me.on?.had.has(kindNow()), anew() { [me.on, frame, blends, thin, func, mask, kind] = [null, null, false, false, '', 'all', null] } }
  readies.set(gl, me)
  // How one draws just now.
  let frame: WebGLFramebuffer | null = null, blends = false, thin = false, func = '', mask = 'all', kind: string | null = null
  const kindNow = (): string => {
    if (kind) return kind
    if (frame && !framed.has(frame)) framed.set(frame, `${KEPT} ${++strangers}`)
    return (kind = `${frame ? framed.get(frame) : 'page'} ${blends ? func : ''} ${mask} ${thin}`)
  }
  /** Whether this drawing is done. */
  const may = (): boolean => {
    const { on } = me
    if (!on || (me.dark && me.missed && !frame)) return !on
    const how = kindNow()
    if (on.had.has(how)) return true
    // (Nor is the last step held back, which brings the picture onto the page.)
    if (me.some && me.left < on.weighs && frame && !how.startsWith(KEPT)) {
      me.missed = true
      return false
    }
    on.had.add(how)
    me.left -= on.weighs
    me.some = true
    if (me.left < Infinity && !me.nobody) me.news = true
    else me.aside = true
    learns(gl).names.push(on.name)
    firsts.set(gl, drawnWith(gl) + 1)
    return true
  }
  type Call = (...how: never[]) => void
  const on = gl as unknown as Record<string, Call>, hears = (name: string, f: Call): void => { const own = on[name]!; on[name] = ((...how: never[]) => { f(...how); own.apply(gl, how) }) as Call }
  hears('bindFramebuffer', (to: number, it: WebGLFramebuffer | null) => { if (to !== gl.READ_FRAMEBUFFER) [frame, kind] = [it, null] })
  const turns = (what: number, to: boolean): void => { if (what === gl.BLEND) [blends, kind] = [to, null]; else if (what === gl.SAMPLE_ALPHA_TO_COVERAGE) [thin, kind] = [to, null] }
  hears('enable', (what: number) => turns(what, true))
  hears('disable', (what: number) => turns(what, false))
  for (const name of ['blendFunc', 'blendFuncSeparate']) hears(name, (...how: number[]) => { [func, kind] = [how.join(), null] })
  hears('colorMask', (...all: boolean[]) => { [mask, kind] = [all.every(Boolean) ? 'all' : all.map(Number).join(''), null] })
  for (const name of DRAWS) { const draw = on[name]!; on[name] = (...how) => { if (may()) draw.apply(gl, how) } }
  // And those that draw many at once. (The same object for everybody who asks for it.)
  const many = gl.getExtension('WEBGL_multi_draw') as unknown as Record<string, Call> | null
  if (many) for (const name of MANY) { const draw = many[name]!; Object.defineProperty(many, name, { configurable: true, value: (...how: never[]) => { if (may()) draw.apply(many, how) } }) }
  return me
}
/** The pictures of a world while the card does not know all of it yet. */
export function firstPictures(gl: GL) {
  const pace = paceOf(gl), ready = readyOf(gl)
  /** So much may draw for the first time in it; the rest of what is new is not there yet. */
  function part<T>(much: number, dark: boolean, draws: () => T, nobody = false): { shot: T; missed: boolean } {
    Object.assign(ready, { left: much, some: !nobody && !dark && (ready.aside || ready.asks), missed: false, dark, nobody } satisfies Partial<Ready>)
    if (!nobody) ready.news = ready.aside = ready.asks = false
    ready.seen ||= !nobody && !dark
    try {
      const shot = draws()
      return { shot, missed: ready.missed }
    } finally {
      if (ready.some || dark) pace.gives()
      Object.assign(ready, { left: Infinity, some: false, missed: false, dark: false, nobody: false } satisfies Partial<Ready>)
    }
  }
  return {
    rests: pace.rests,
    begins: pace.begins,
    anew: ready.anew,
    /** One more of the first ones, of which nobody sees anything before one is whole: as much is new in each as the card is quick with. Null: it was not. */
    draw<T>(draws: () => T): T | null {
      const { shot, missed } = part(pace.fresh, true, draws)
      return missed ? null : shot
    },
    /** One that goes on, and something new joins it: one thing. Six programs of the meadow in one picture were a second in which he stood still. `missed`: not all of it was there. */
    joins: <T>(draws: () => T): { shot: T; missed: boolean } => part(1, false, draws),
    /** One that nobody sees, beside those: one new thing too. Whoever has a program draws in it, also if he has nothing to show just now. False: there is more to come. */
    tries: (draws: () => void): boolean => !part(1, false, draws, true).missed,
  }
}
/** Before something is painted that is kept (a tile, a map), by whoever works between the pictures: once something has drawn for the first time in this one it waits for the next, and there it has the turn. (Whoever goes through such
 * work in one go has nobody to wait for: after so many questions, some milliseconds, it goes on.) */
export function* inTurn(gl: GL): Generator<typeof LATER> {
  const ready = readyOf(gl)
  for (let n = 0; ready.seen && (ready.news || ready.aside) && n < 20_000; n++) {
    ready.asks = true
    yield LATER
  }
}
/** Whether this picture is for nobody: then everybody draws who has a program, so that the card has it ready before one sees him; and who has nothing to show draws `token`. */
export const forNobody = (gl: GL): boolean => !!readies.get(gl)?.nobody
/** Whether the card has drawn in this way before with the program that is on. It would stand still for it, and there may be another way to the same picture. */
export const known = (gl: GL): boolean => readyOf(gl).knows()
/** One triangle of a net that is there, with the program that is on. */
export function token(gl: GL, vao: WebGLVertexArrayObject | null | undefined): void {
  if (!vao) return
  gl.bindVertexArray(vao)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

const held = new WeakSet<GL>()
/** From here on (`on`) a program is made when somebody asks for it or draws with it, and not at once: of sixty the cellar of the alp needs fifteen, and whoever waits for its first picture had waited for all of them (11.7 s,
 * 2027-01-01). Which ones come first says kit.ts `indoors`. */
export const holds = (gl: GL, on: boolean): void => void (on ? held.add(gl) : held.delete(gl))
/** Nobody asks how the compiling went before the program is first used: asked for together, they compile together. */
export function pass(gl: GL, vert: string, frag: string, defines: readonly string[] = [], /** What its first half says of each corner, to be written down (transform feedback). */ writes: readonly string[] = []): Pass {
  let it: Pass | null = null
  const made = (): Pass => (it ??= makes(gl, vert, frag, defines, writes))
  if (!held.has(gl)) return made()
  return {
    use: () => made().use(), ask: () => void made(), ready: () => !!it?.ready(), at: (name) => made().at(name), int: (name, v) => made().int(name, v),
    dispose: () => it?.dispose(),
  }
}
function makes(gl: GL, vert: string, frag: string, defines: readonly string[], writes: readonly string[]): Pass {
  const id = gl.createProgram()!
  const head = `#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nprecision highp sampler2DArray;\n${
    defines.map((d) => `#define ${d}\n`).join('')}`
  const parts = ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const).map(([type, src]) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, `${head}${type === gl.FRAGMENT_SHADER ? '#define FRAGMENT\n' : ''}${src}`)
    gl.compileShader(sh)
    gl.attachShader(id, sh)
    return sh
  })
  if (writes.length) gl.transformFeedbackVaryings(id, writes, gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(id)
  const seen = new Map<string, WebGLUniformLocation | null>(), told = new Map<string, number>()
  const at = (name: string): WebGLUniformLocation | null => {
    if (!seen.has(name)) seen.set(name, gl.getUniformLocation(id, name))
    return seen.get(name)!
  }
  let known = false
  const ready_ = readyOf(gl)
  // For whom it is, and how long its two halves are: nothing else tells them apart.
  const name = [...defines.filter((d) => !/^AS_.* 0$/.test(d)), `${vert.length}/${frag.length}`].join('+').replaceAll(' ', '=')
  learns(gl).asked.push(name)
  const own: NonNullable<Ready['on']> = { name, weighs: weighs(frag), had: new Set() }
  const asks = gl.getExtension('KHR_parallel_shader_compile')
  const trouble = (): string | null => (gl.getProgramParameter(id, gl.LINK_STATUS) || gl.isContextLost() ? null
    : `the painter (${defines.at(-1)}): ${[...parts.map((p) => gl.getShaderInfoLog(p)), gl.getProgramInfoLog(id)].join(' ').replace(/\s+/g, ' ')}`)
  /** Two of its pictures in one slot: nothing complains of that, and one of them is read as the other. On the alp the turf had taken the tiles of stone and timber for the map of what grows where (2027-01-01). Asked of whoever has drawn. */
  const shared = (): string | null => {
    const kinds: number[] = [gl.SAMPLER_2D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_3D], lies = new Map<number, string>()
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(id, i)!
      // What nobody has laid anywhere (a forest, where there is none) only seems to be in the first slot.
      if (!kinds.includes(type) || !told.has(name)) continue
      const slot = gl.getUniform(id, at(name)!) as number, other = lies.get(slot)
      if (other) return `the painter (${defines.at(-1)}): ${other} and ${name} are both in slot ${slot}`
      lies.set(slot, name)
    }
    return null
  }
  const ready = (): boolean => known || !asks || gl.isContextLost() || !!gl.getProgramParameter(id, asks.COMPLETION_STATUS_KHR)
  if (!made.has(gl)) made.set(gl, new Map())
  made.get(gl)!.set(id, { trouble: () => trouble() ?? (known ? shared() : null), ready })
  return {
    ask() {},
    use() {
      if (!known) {
        known = true
        const wrong = trouble()
        if (wrong) throw new Error(wrong)
        for (const p of parts) gl.deleteShader(p)
        const block = gl.getUniformBlockIndex(id, 'Air')
        if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(id, block, 0)
        const cuts = gl.getUniformBlockIndex(id, 'Cuts')
        if (cuts !== gl.INVALID_INDEX) gl.uniformBlockBinding(id, cuts, 1)
        const alp = gl.getUniformBlockIndex(id, 'Alp')
        if (alp !== gl.INVALID_INDEX) gl.uniformBlockBinding(id, alp, 2)
      }
      gl.useProgram(id)
      ready_.on = own
    },
    ready,
    at,
    int(name, v) {
      if (told.get(name) === v) return
      told.set(name, v)
      gl.uniform1i(at(name), v)
    },
    dispose() {
      made.get(gl)?.delete(id)
      gl.deleteProgram(id)
    },
  }
}

/** For work done bit by bit: says, asked often enough, when it has been at it for three milliseconds and ought to yield. */
export function breath(): () => boolean {
  let since = performance.now()
  return () => {
    const now = performance.now()
    if (now - since < 3) return false
    since = now
    return true
  }
}

/** Three corners that cover the whole picture. */
export const FULL = `
layout(location=0) in float nth;
out vec2 uv;
void main(){
  int i=int(nth+.5);
  vec2 q=vec2((i<<1)&2,i&2);
  uv=q;
  gl_Position=vec4(q*2.-1.,0.,1.);
}`

const none = new WeakMap<GL, WebGLVertexArrayObject | null>()
/** Before something is drawn that is made of three corners, or of four, and knows by their number, 0 to 3, where they lie: `nth`, attribute 0. */
export const whole = (gl: GL): void => gl.bindVertexArray(none.get(gl) ?? null)
/** Old OpenGL, and Firefox on it, draws nothing from numbers alone (gl_VertexID): it makes up a list of corners for every picture. Once for each life of a canvas. */
export function readyWhole(gl: GL): void {
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 2, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  none.set(gl, vao)
}

export interface Target {
  frame: WebGLFramebuffer | null
  color: WebGLTexture | null
  depth: WebGLTexture | null
  w: number
  h: number
  /** Draw into it from here on; `settle` when done, before anybody reads it. */
  begin(w: number, h: number, samples?: number): void
  settle(): void
  /** Becomes what that one of the same kind is, and is drawn into from here on. */
  take(from: Target): void
  dispose(): void
}

/**
 * What a picture is kept in. `picture`: light, packed (shade.ts `packed`), with its depth, both to be read afterwards; with `samples` its edges are smooth.
 * `colour`: finished colours; `packed`: light, packed, without a depth. `ways`: two numbers for each point, of any size. `light`: light as it is, without an end above. `soft`: the same with a fourth number, and `high` with a depth and all its smaller copies.
 * A shadow is a depth one compares with. `under`: a copy of the depth of a `picture`, and nothing else.
 */
type Kept = 'under' | 'picture' | 'packed' | 'ways' | 'colour' | 'light' | 'soft' | 'high' | 'shadow' | 'depth'
const DEEP: readonly Kept[] = ['under', 'picture', 'high', 'shadow', 'depth']
/** Whether the card can draw into numbers beyond 1. Without it there is no glow and no soft shade, and all else is the same. */
export const floats = (gl: GL): boolean => !!gl.getExtension('EXT_color_buffer_float')

export function target(gl: GL, what: Kept): Target {
  const plain = gl.createFramebuffer()!
  framed.set(plain, what === 'depth' ? 'shadow' : what)
  const blind = what === 'shadow' || what === 'depth' || what === 'under'
  const color = blind ? null : gl.createTexture()
  const depth = DEEP.includes(what) ? gl.createTexture() : null
  const [inner, outer, type] = ({
    picture: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV], colour: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    packed: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV], ways: [gl.RG16F, gl.RG, gl.HALF_FLOAT],
    light: [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT], soft: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], high: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
  } as Record<Kept, [number, number, number]>)[what] ?? [0, 0, 0]
  // He is marked in the picture's depth (paint.ts), so there it has room for a mark.
  const marked = what === 'picture' || what === 'under'
  let many: { fb: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer } | null = null
  let had = 0
  const drop = () => {
    if (!many) return
    gl.deleteFramebuffer(many.fb)
    gl.deleteRenderbuffer(many.color)
    gl.deleteRenderbuffer(many.depth)
    many = null
  }
  const me: Target = {
    frame: plain, color, depth, w: 0, h: 0,
    begin(w, h, samples = 0) {
      const t = gl.TEXTURE_2D
      const fresh = me.w !== w || me.h !== h
      if (fresh) {
        me.w = w
        me.h = h
        gl.bindFramebuffer(gl.FRAMEBUFFER, plain)
        for (const tex of [depth, color]) if (tex) {
          openTexture(gl, tex)
          gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          const filter = tex === color || what === 'shadow' ? gl.LINEAR : gl.NEAREST
          gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, what === 'high' && tex === color ? gl.LINEAR_MIPMAP_LINEAR : filter)
          gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
          if (tex === depth) {
            if (marked) gl.texImage2D(t, 0, gl.DEPTH24_STENCIL8, w, h, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null)
            else gl.texImage2D(t, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, marked ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT, t, tex, 0)
            if (what === 'shadow') gl.texParameteri(t, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
          } else {
            // With all its smaller copies from the start, and of this size for good.
            if (what === 'high') gl.texStorage2D(t, Math.floor(Math.log2(Math.max(w, h))) + 1, inner, w, h)
            else gl.texImage2D(t, 0, inner, w, h, 0, outer, type, null)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, tex, 0)
          }
        }
        if (blind) {
          gl.drawBuffers([gl.NONE])
          gl.readBuffer(gl.NONE)
        }
      }
      if (samples !== had || (fresh && samples)) {
        drop()
        had = samples
        if (samples) {
          many = { fb: gl.createFramebuffer()!, color: gl.createRenderbuffer()!, depth: gl.createRenderbuffer()! }
          framed.set(many.fb, `${what} ${samples}`)
          gl.bindFramebuffer(gl.FRAMEBUFFER, many.fb)
          for (const [rb, format, spot] of [[many.color, inner, gl.COLOR_ATTACHMENT0], [many.depth, marked ? gl.DEPTH24_STENCIL8 : gl.DEPTH_COMPONENT24, marked ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT]] as const) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h)
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, rb)
          }
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, many ? many.fb : plain)
      gl.viewport(0, 0, w, h)
    },
    settle() {
      if (!many) return
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.fb)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain)
      const { w, h } = me
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | (depth ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.fb)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, marked ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT])
    },
    take(from) {
      me.begin(from.w, from.h)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.frame)
      gl.blitFramebuffer(0, 0, from.w, from.h, 0, 0, from.w, from.h, (color ? gl.COLOR_BUFFER_BIT : 0) | (depth ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, plain)
    },
    dispose() {
      drop()
      gl.deleteFramebuffer(plain)
      gl.deleteTexture(color)
      gl.deleteTexture(depth)
    },
  }
  return me
}

/** What lies in the slots of each canvas, by kind of picture. Nobody binds one past the next two. */
const slots = new WeakMap<GL, Map<number, WebGLTexture | null>>()
const put = (gl: GL, slot: number, tex: WebGLTexture | null, kind: number, open: boolean): void => {
  let lies = slots.get(gl)
  if (!lies) slots.set(gl, (lies = new Map()))
  const key = kind * 32 + slot, there = lies.get(key) === tex
  if (there && !open) return
  gl.activeTexture(gl.TEXTURE0 + slot)
  if (there) return
  gl.bindTexture(kind, tex)
  lies.set(key, tex)
}
/** For whoever draws with it. The programs of a picture share most of theirs: what lies there already is not laid there again. */
export const bindTexture = (gl: GL, slot: number, tex: WebGLTexture | null, kind: number = gl.TEXTURE_2D): void => put(gl, slot, tex, kind, false)
/** For whoever writes into it now. */
export const openTexture = (gl: GL, tex: WebGLTexture | null, kind: number = gl.TEXTURE_2D): void => put(gl, 0, tex, kind, true)

/** Numbers as a picture, one texel for each point of a grid. */
export function grid(gl: GL, format: 'r32f' | 'rgba16f' | 'r8' | 'rg8' | 'rgba8' | 'rgba32f', w: number, h: number, data: Float32Array | Uint8Array, soft = false): WebGLTexture {
  const tex = gl.createTexture()!
  const t = gl.TEXTURE_2D
  const [inner, outer, type] = {
    r32f: [gl.R32F, gl.RED, gl.FLOAT], rgba16f: [gl.RGBA16F, gl.RGBA, gl.FLOAT],
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT],
  }[format]
  openTexture(gl, tex)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(t, 0, inner!, w, h, 0, outer!, type!, data)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  const filter = soft ? gl.LINEAR : gl.NEAREST
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

/** Bytes to a packed corner: place 12, normal 3, a number of its own for each flat quad 1 (for a leaf how far along it, `tips`), paint 3 and stuff 1, and where on its quad it is 8. */
export const PACKED = 28
/** Steps of a metre that a place on a quad is kept in; quads longer than SHORT / STEP metres have none. */
export const STEP = 256
const SHORT = 32767
/** What the number of a corner says that lies on a leaf (crown.ts), 0 at its foot and 1 at its tip: less than nothing, which no quad's is. And the same for a shader, or -1 for no leaf. */
const leafy = (tip: number): number => -1 - Math.round(tip * 126)
export const TIP = 'float tipOf(float own){ return own<0.?clamp((-own*127.-1.)/126.,0.,1.):-1.; }'

const byte = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0)
/**
 * A Sink's corners in less room. The cheese keeps in its paint where on the cheese one is, from -1 to 1. And every flat quad gets coordinates of its own, for grain, flutes and
 * whatever else has a direction: metres along its longer side and across it, and how long and wide it is. What is no flat quad has a length of 0, and an edge that box() or
 * block() has rounded is less than 0 wide. `tips`: for each corner how far along its leaf it lies, less than nothing for all that is no leaf.
 * `lays`: on the alp that is known already, five numbers a corner (alp/axes.ts), and only there.
 */
export function pack(data: Float32Array, floats: number, tips?: Float32Array, lays?: Int16Array): Uint8Array {
  const corners = floats / FLOATS
  const out = new ArrayBuffer(corners * PACKED)
  const f = new Float32Array(out), b = new Int8Array(out), u = new Uint8Array(out), h = new Int16Array(out)
  const paint = [0, 0, 0], lies = [0, 0, 0, 0]
  for (let i = 0, p = 0, q = 0; i < corners; i++, p += FLOATS, q += PACKED) {
    const w = q >> 2, leaf = tips !== undefined && tips[i]! >= 0
    f[w] = data[p]!
    f[w + 1] = data[p + 1]!
    f[w + 2] = data[p + 2]!
    b[q + 12] = Math.round(data[p + 3]! * 127)
    b[q + 13] = Math.round(data[p + 4]! * 127)
    b[q + 14] = Math.round(data[p + 5]! * 127)
    if (leaf) b[q + 15] = leafy(tips[i]!)
    const stuff = data[p + 9]!, c0 = data[p + 6]!, c1 = data[p + 7]!, c2 = data[p + 8]!
    if (stuff === 2) {
      u[q + 16] = byte((c0 + 1) / 2)
      u[q + 17] = byte((c1 + 1) / 2)
      u[q + 18] = byte((c2 + 1) / 2)
    } else {
      u[q + 16] = byte(c0)
      u[q + 17] = byte(c1)
      u[q + 18] = byte(c2)
    }
    u[q + 19] = stuff
    if (isGrown(data, p)) {
      readCorner(data, p, paint, lies)
      for (let k = 0; k < 3; k++) u[q + 16 + k] = byte(paint[k]!)
      h.set(lies, (q + 20) >> 1)
    } else if (lays && !leaf) {
      // (What has grown keeps in the same four numbers where on its leaf it lies.)
      const k = i * 5, m = (q + 20) >> 1
      h[m] = lays[k]!
      h[m + 1] = lays[k + 1]!
      h[m + 2] = lays[k + 2]!
      h[m + 3] = lays[k + 3]!
      b[q + 15] = lays[k + 4]!
    }
  }
  if (lays) return u
  // Quads come as a b c a c d (Sink.quad), with one normal.
  const same = (p: number, q: number, from: number, to: number): boolean => {
    for (let k = from; k < to; k++) if (data[p + k] !== data[q + k]) return false
    return true
  }
  const [us, vs] = [new Float64Array(6), new Float64Array(6)]
  for (let i = 0; i + 5 < corners;) {
    if ((tips && tips[i]! >= 0) || isGrown(data, i * FLOATS)) {
      i += 3
      continue
    }
    const p = i * FLOATS, at = (k: number) => p + k * FLOATS
    let flat = same(p, at(3), 0, 3) && same(at(2), at(4), 0, 3)
    // The edge that box() has rounded looks one way on this side and another on that.
    const rim = flat && same(p, at(1), 3, 6) && same(at(2), at(5), 3, 6)
    for (let k = 1; flat && k < 6; k++) flat = same(p, at(k), 3, 6)
    if (!flat && !rim) {
      i += 3
      continue
    }
    const side = (k: number, a: number) => data[at(k) + a]! - data[p + a]!
    const [b0, b1, b2, d0, d1, d2] = [side(1, 0), side(1, 1), side(1, 2), side(5, 0), side(5, 1), side(5, 2)]
    const [lb, ld] = [Math.hypot(b0, b1, b2), Math.hypot(d0, d1, d2)]
    const long = Math.max(lb, ld)
    const [x, y, z] = lb >= ld ? [b0 / (long || 1), b1 / (long || 1), b2 / (long || 1)] : [d0 / long, d1 / long, d2 / long]
    let [s, t, r] = lb >= ld ? [d0, d1, d2] : [b0, b1, b2]
    const along = s * x + t * y + r * z
    ;[s, t, r] = [s - along * x, t - along * y, r - along * z]
    const l = Math.hypot(s, t, r)
    if (long > 1e-4 && l > 1e-4 && long < SHORT / STEP) {
      let [u0, u1, v0, v1] = [Infinity, -Infinity, Infinity, -Infinity]
      for (let k = 0; k < 6; k++) {
        const a = (us[k] = side(k, 0) * x + side(k, 1) * y + side(k, 2) * z), c = (vs[k] = (side(k, 0) * s + side(k, 1) * t + side(k, 2) * r) / l)
        if (a < u0) u0 = a
        if (a > u1) u1 = a
        if (c < v0) v0 = c
        if (c > v1) v1 = c
      }
      const own = dice(data[p]! * 1.7 + data[p + 1]! * 3.1 + data[p + 2]! * 5.3 + data[p + 3]! * 7.7 + data[p + 4]! * 11.9) * 127
      if (u1 - u0 < SHORT / STEP) for (let k = 0; k < 6; k++) {
        const q = (i + k) * PACKED, w = (q + 20) >> 1
        b[q + 15] = own
        h[w] = (us[k]! - u0) * STEP + 0.5
        h[w + 1] = (vs[k]! - v0) * STEP + 0.5
        h[w + 2] = Math.max(1, (u1 - u0) * STEP + 0.5)
        h[w + 3] = Math.max(1, (v1 - v0) * STEP + 0.5) * (flat ? 1 : -1)
      }
    }
    i += 6
  }
  return u
}

/** Where `welded` works, if it is not more than so many numbers: a thousand pieces are made so, one after the other. */
const DESK = 1 << 18
let desk: Uint32Array | null = null, found: Int32Array | null = null
/**
 * Triangles with every corner once: `data` (`each` bytes a corner) without those that are the same in every number, and for each corner of a triangle which one it is. Nothing looks different for it; but a stone had each of its
 * corners worked out six times, in every picture and in every shadow of it, and lay six times on the card.
 * What comes back is no larger than that: of the alp hundreds of them wait for one another, and with room for every corner that was there they were 250 MB more at once (2027-01-01).
 */
export function welded(data: Uint8Array, each: number): { data: Uint8Array; ix: Uint32Array } {
  const per = each >> 2, n = data.length / each, u = new Uint32Array(data.buffer, data.byteOffset, n * per), out = n * per <= DESK ? (desk ??= new Uint32Array(DESK)) : new Uint32Array(n * per), ix = new Uint32Array(n)
  const size = 1 << Math.ceil(Math.log2(Math.max(16, n * 1.5))), slots = size <= DESK ? (found ??= new Int32Array(DESK)).subarray(0, size).fill(-1) : new Int32Array(size).fill(-1)
  let many = 0
  for (let i = 0, p = 0; i < n; i++, p += per) {
    let h = 0
    for (let k = 0; k < per; k++) {
      h = Math.imul(h ^ u[p + k]!, 0x9e3779b1)
      h ^= h >>> 15
    }
    for (let slot = h & (size - 1); ; slot = (slot + 1) & (size - 1)) {
      const had = slots[slot]!
      if (had < 0) {
        slots[slot] = many
        for (let k = 0; k < per; k++) out[many * per + k] = u[p + k]!
        ix[i] = many++
        break
      }
      let k = 0
      while (k < per && out[had * per + k] === u[p + k]) k++
      if (k < per) continue
      ix[i] = had
      break
    }
  }
  return { data: new Uint8Array(out.slice(0, many * per).buffer), ix }
}
/** The packed corners of the bound buffer as attributes 0 to 2, and 5. */
export function corners(gl: GL): void {
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PACKED, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.BYTE, true, PACKED, 12)
  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, PACKED, 16)
  gl.enableVertexAttribArray(5)
  gl.vertexAttribPointer(5, 4, gl.SHORT, false, PACKED, 20)
}
