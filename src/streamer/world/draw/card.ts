// A graphics card that there is not, for whoever plays in Node and wants to know what a real one would have been asked for (cost.check.ts, cheese/alp/visit.ts). It paints nothing. But it knows what one has to compile: a card makes a
// program ready when it draws with it, and once more for every other kind of picture, blending, mask or coverage it draws with (Metal, and what a browser makes of it, calls that a pipeline), and until it has done that everything stands
// still. So it writes down every drawing that is the first of its kind.

import { spelt } from './spelt'

/** A drawing that was the first of its kind. */
export interface First {
  /** When, in milliseconds. */
  at: number
  /** Which program, by where in the painter it is made and what it was made for. */
  who: string
  /** `program`: nobody has drawn with it yet. `state`: into another kind of picture, with other blending, another mask, or what goes thin sample by sample. `layout`: only its corners lie in another order, and that is cheap. */
  kind: 'program' | 'state' | 'layout'
  what: string
  /** For how long it had the card, in milliseconds. */
  ms: number
}
interface Program { who: string; text: string[]; words: ReadonlySet<string>[]; reads: Map<string, string>; slots: Map<string, number>; ready: number; kinds: Set<string>; layouts: Set<string>; ms: number }

/** How long a card has to do with a program of so many letters, and how long the browser before that, until it says that it is there. Roughly as the owner's Mac (2027-01-02): nobody should take a second for a second here. (`most`: a painter of tiles says twenty things
 * of which each point wants one; written out that is half a million letters, and it is as quick as others.) */
const MAKES = { least: 12, letter: 0.0028, most: 130_000 }, READS = { least: 6, letter: 0.00025 }
/** Constants one counts on from. */
const ROOM = 64

/** `knew`: it had all of them from another day. `now`: its clock. `aside`: does something that is not to be counted on it, for reading a shader takes us a while, and not the page. `called`: what the lower halves are called of which one knows that, by their text. */
export function card({ knew = false, now = () => performance.now(), aside = (f) => f(), called = new Map(), sees = () => {} }: { knew?: boolean; now?: () => number; aside?: <T>(f: () => T) => T; called?: ReadonlyMap<string, string>; /** Told of each as it is drawn: for whoever asks who it was. */ sees?: (f: First) => void } = {}) {
  const firsts: First[] = [], all: Program[] = [], names = new Map<number, string>()
  /** Until then it is at something, and hears nobody; and until then the browser reads what it has been given. */
  let busy = 0, reads = 0
  let program: Program | null = null, frame: object | null = null, drawer: object | null = null, blend = false, thin = false, func = '', equation = '', mask = '1111'
  const plain = new Map<unknown, string>()
  let layout = plain
  const frames = new WeakMap<object, Map<number, string>>(), formats = new WeakMap<object, string>(), bound = new Map<number, object | null>()
  const layouts = new WeakMap<object, Map<unknown, string>>(), fed = new WeakMap<object, Set<number>>(), turnedOn = new WeakMap<object, Set<number>>(), refused: string[] = []
  /** Which slot is open, what lies in each by its kind, which of them compare (a shadow does), and in which slots somebody has laid how one looks at it, whatever lies there. */
  let slot = 0, feeds: object | null = null, net: object = layouts
  const lies = new Map<string, object | null>(), compares = new WeakSet<object>(), looked = new Set<number>(), setOf = <T>(of: WeakMap<object, Set<T>>, it: object): Set<T> => of.get(it) ?? of.set(it, new Set()).get(it)!
  /** What a browser has against a drawing. It refuses it then, and the card has made nothing ready: whoever had counted on that stood still later on (2027-01-02). */
  const wrong = (p: Program): string | null => {
    for (const i of setOf(turnedOn, net)) if (!setOf(fed, net).has(i)) return `number ${i} of its corners comes from nowhere`
    const by = new Map<number, string>()
    for (const [name, kind] of p.reads) {
      const at = p.slots.get(name) ?? 0, other = by.get(at), it = lies.get(`${at} ${kind === 'sampler2DArray' ? 'TEXTURE_2D_ARRAY' : kind === 'sampler3D' ? 'TEXTURE_3D' : 'TEXTURE_2D'}`)
      if (other && other !== kind) return `${name} is a ${kind} in slot ${at}, and there is a ${other} in it already`
      by.set(at, kind)
      if (it && !looked.has(at) && compares.has(it) !== (kind === 'sampler2DShadow')) return `${name} in slot ${at} is ${compares.has(it) ? 'a shadow, and read as a picture' : 'a picture, and read as a shadow'}`
    }
    return null
  }
  const named = (v: number): string => names.get(v) ?? String(v)
  const attach = (at: number, it: object | null): void => {
    if (!frame) return
    let all = frames.get(frame)
    if (!all) frames.set(frame, (all = new Map()))
    if (it) all.set(at, formats.get(it) ?? '?')
    else all.delete(at)
  }
  const keeps = (kind: number, format: number): void => { const it = bound.get(kind); if (it) formats.set(it, named(format)) }
  const draws = (): void => {
    if (!program) throw new Error('Somebody draws without a program.')
    const no = program.kinds.size > 1 ? null : wrong(program)
    if (no) {
      const says = `${program.who}: ${no}`
      if (!refused.includes(says)) refused.push(says)
      return
    }
    const target = frame ? [...(frames.get(frame) ?? [])].map(([at, f]) => `${named(at).replace('_ATTACHMENT', '')} ${f}`).sort().join(', ') : 'the page'
    const kind = [target, blend ? `blends ${func} ${equation}`.trim() : '', mask === '1111' ? '' : `mask ${mask}`, thin ? 'thin' : ''].filter(Boolean).join(' | ')
    const lies = [...layout].map(([k, v]) => `${String(k)}:${v}`).sort().join()
    const other = !program.kinds.has(kind)
    if (!other && program.layouts.has(lies)) return
    const first = !program.kinds.size, at = now(), ms = other ? program.ms : 2
    firsts.push({ at, who: program.who, kind: first ? 'program' : other ? 'state' : 'layout', what: kind, ms })
    sees(firsts.at(-1)!)
    busy = Math.max(busy, at, program.ready) + ms
    program.kinds.add(kind)
    program.layouts.add(lies)
  }
  /** Who in the painter has asked for it. */
  const asks = (): string => {
    const at = (new Error().stack ?? '').split('\n').map((l) => /\/draw\/((?:[\w-]+\/)*[\w-]+\.ts):(\d+)/.exec(l)).find((m) => m && !/^(card|gpu)\.ts$/.test(m[1]!))
    return at ? `${at[1]!.replace(/\.ts$/, '')}:${at[2]}` : '?'
  }
  const many = Object.create({ multiDrawArraysWEBGL: draws, multiDrawElementsWEBGL: draws, multiDrawElementsInstancedWEBGL: draws, multiDrawArraysInstancedWEBGL: draws }) as object
  const own: Record<string, unknown> = {
    isContextLost: () => false, drawArrays: draws, drawElements: draws, drawArraysInstanced: draws, drawElementsInstanced: draws,
    createProgram(): Program { const p: Program = { who: asks(), text: [], words: [], reads: new Map(), slots: new Map(), ready: Infinity, kinds: new Set(), layouts: new Set(), ms: 0 }; all.push(p); return p },
    deleteProgram: (p: Program) => void all.splice(all.indexOf(p), all.includes(p) ? 1 : 0),
    createShader: () => ({ text: '' }), shaderSource: (s: { text: string }, text: string) => { s.text = text }, attachShader: (p: Program, s: { text: string }) => { p.text.push(s.text) },
    linkProgram(p: Program) {
      const halves = aside(() => p.text.map(spelt)), letters = halves.reduce((n, h) => n + h.long, 0), low = p.text.at(-1)!
      const says = [...low.matchAll(/^#define ([A-Z_]+(?: [1-9]\d*)?)$/gm)].map((m) => m[1]!).filter((d) => !/^AS_|^FRAGMENT$|^ON_ALP$|^SLABS$/.test(d))
      p.who = [[...called].find(([text]) => low.endsWith(text))?.[1] ?? p.who, ...new Set(says)].join(' ')
      p.words = halves.map((h) => h.words)
      p.reads = new Map(halves.flatMap((h) => [...h.reads]))
      p.ms = knew ? 1 : MAKES.least + Math.min(MAKES.most, letters) * MAKES.letter
      p.ready = reads = Math.max(reads, now()) + READS.least + letters * READS.letter
      p.text.length = 0
    },
    useProgram: (p: Program | null) => { program = p },
    bindFramebuffer(kind: number, it: object | null) { if (kind !== it_.READ_FRAMEBUFFER) frame = it },
    bindRenderbuffer: (_: number, it: object | null) => { drawer = it },
    renderbufferStorage: (_: number, format: number) => { if (drawer) formats.set(drawer, named(format)) },
    renderbufferStorageMultisample: (_: number, samples: number, format: number) => { if (drawer) formats.set(drawer, `${named(format)} x${samples}`) },
    activeTexture: (at: number) => { slot = at - it_.TEXTURE0 }, bindTexture(kind: number, it: object | null) { bound.set(kind, it); lies.set(`${slot} ${named(kind)}`, it) },
    texParameteri(kind: number, what: number, to: number) { const it = bound.get(kind); if (it && what === it_.TEXTURE_COMPARE_MODE && to === it_.COMPARE_REF_TO_TEXTURE) compares.add(it) }, bindSampler: (at: number, it: object | null) => void (it ? looked.add(at) : looked.delete(at)),
    bindBuffer(kind: number, it: object | null) { if (kind === it_.ARRAY_BUFFER) feeds = it },
    enableVertexAttribArray: (i: number) => void setOf(turnedOn, net).add(i), disableVertexAttribArray: (i: number) => void setOf(turnedOn, net).delete(i),
    texImage2D: (kind: number, level: number, format: number) => { if (!level) keeps(kind, format) },
    texStorage2D: (kind: number, _: number, format: number) => keeps(kind, format), texStorage3D: (kind: number, _: number, format: number) => keeps(kind, format),
    framebufferTexture2D: (_: number, at: number, _kind: number, it: object | null) => attach(at, it), framebufferTextureLayer: (_: number, at: number, it: object | null) => attach(at, it), framebufferRenderbuffer: (_: number, at: number, _kind: number, it: object | null) => attach(at, it),
    enable(what: number) { if (what === it_.BLEND) blend = true; else if (what === it_.SAMPLE_ALPHA_TO_COVERAGE) thin = true },
    disable(what: number) { if (what === it_.BLEND) blend = false; else if (what === it_.SAMPLE_ALPHA_TO_COVERAGE) thin = false },
    blendFunc: (...how: number[]) => { func = how.map(named).join() }, blendFuncSeparate: (...how: number[]) => { func = how.map(named).join() }, blendEquation: (how: number) => { equation = named(how) },
    colorMask: (...on: boolean[]) => { mask = on.map(Number).join('') },
    bindVertexArray(it: object | null) { layout = it ? (layouts.get(it) ?? layouts.set(it, new Map()).get(it)!) : plain; net = it ?? layouts },
    vertexAttribPointer: (i: number, n: number, kind: number, one: boolean, step: number) => { layout.set(i, `${n} ${named(kind)} ${+one} ${step}`); if (feeds) setOf(fed, net).add(i) }, vertexAttribIPointer: (i: number, n: number, kind: number, step: number) => { layout.set(i, `i${n} ${named(kind)} ${step}`); if (feeds) setOf(fed, net).add(i) },
    vertexAttribDivisor: (i: number, n: number) => { layout.set(`/${i}`, String(n)) },
    fenceSync: () => ({ at: Math.max(busy, now()) }), getSyncParameter: (sync: { at: number }) => (now() >= sync.at ? it_.SIGNALED : 0), clientWaitSync: () => 1,
    // As far as this card sees there is nothing in the way.
    getBufferSubData: (_kind: number, _from: number, to: Float32Array) => void to.fill(1e9),
    getExtension: (name: string) => (name === 'WEBGL_multi_draw' ? many : name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: -1 } : { COMPLETION_STATUS_KHR: -2 }),
    // Whoever asks for a name that the compiler has left out gets nothing: the painter goes by that.
    getUniformLocation: (p: Program, name: string) => (p.words.some((w) => w.has(name.replace(/\[.*/, ''))) ? { p, name } : null),
    uniform1i: (at: { p: Program; name: string } | null, v: number) => { if (at?.p.reads.has(at.name)) at.p.slots.set(at.name, v) },
    getParameter: (what: number) => (what === -1 ? 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max), or so it says' : 16384),
    getProgramParameter: (p: Program, what: number) => what !== -2 || now() >= p.ready,
    getShaderParameter: () => true, getProgramInfoLog: () => '', getShaderInfoLog: () => '', getError: () => 0, getActiveUniform: () => ({ name: 'x', size: 1, type: 1 }),
  }
  /** Whatever it is asked for is there: a number of its own for a name in capitals, something new for whoever makes something, and else nothing. What has been asked once is a plain property from then on. */
  const it_: Record<string, any> = {}
  let next = ROOM
  Object.setPrototypeOf(it_, new Proxy({}, {
    has: () => true,
    get(_, k) {
      if (typeof k !== 'string') return undefined
      if (k in own) return (it_[k] = own[k])
      if (!/^[A-Z][A-Z0-9_]+$/.test(k)) return (it_[k] = /^(create|get)/.test(k) ? () => ({}) : () => {})
      names.set((next += ROOM), k)
      return (it_[k] = next)
    },
  }))
  return {
    gl: it_ as unknown as WebGL2RenderingContext,
    /** Every drawing so far that was the first of its kind. */
    firsts: firsts as readonly First[],
    /** Programs it has been given that nobody has drawn with: the next one who does stands still for that. */
    waiting: (): string[] => all.filter((p) => !p.kinds.size).map((p) => p.who),
    /** What a browser would not have drawn, and why. */
    refused: refused as readonly string[],
    /** Until then it is at what it has been given. */
    get busy() { return busy },
  }
}

/** And a sheet of paper, for what is written on things. */
export const paper = (): object => new Proxy({}, { set: () => true, get: (_, k) => (k === 'canvas' ? { width: 1, height: 1 } : /ImageData$/.test(String(k)) ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : () => ({ addColorStop() {}, width: 10, actualBoundingBoxAscent: 5, actualBoundingBoxDescent: 2 })) })
/** What the painter and the game want of a page, for `Object.assign(globalThis, ...)` before either is read. `idle`: what waits for an idle moment of the browser. */
export const page = (idle: ((d: { didTimeout: boolean; timeRemaining(): number }) => void)[] = []): object => ({
  window: globalThis, location: { search: '?quality=0', href: 'http://x/' }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {} },
  document: { visibilityState: 'visible', addEventListener() {}, createElement: () => ({ getContext: paper, style: {}, width: 1, height: 1 }) },
  OffscreenCanvas: class { width = 1; height = 1; getContext = paper }, Path2D: class { constructor() { return new Proxy(this, { get: () => () => {} }) } },
  requestIdleCallback: (f: (typeof idle)[number]) => idle.push(f),
})
