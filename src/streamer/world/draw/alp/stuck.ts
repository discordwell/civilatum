// What sticks to his cheese on the alp: crumbs along the cut, for good; blades of grass, petals and grit from wherever he has rolled, which come off again after some turns. Each is a small thing of its own on the
// wheel, in the wheel's own frame (curd.ts: a round it from the cut, z across).
import { unit, type V3 } from '../../../deadwatch/ending/mesh'
import { T } from '../../../roll/tuning'
import type { State } from '../../types'
import { bitten, brink } from '../bites'
import { HOLES } from '../curd'
import type { GL, Pass } from '../gpu'
import { AIR } from '../light'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { SHADED } from './coat'

const HALF = 0.485
/** How many of each there can be. */
const MANY = { crumb: 120, grit: 70, blade: 22, petal: 12 } as const
type Kind = keyof typeof MANY
const KINDS = Object.keys(MANY) as Kind[]
const ALL = KINDS.reduce((n, k) => n + MANY[k], 0)
/** Metres rolled on a lawn until most of what can stick there does, and until most of it has gone somewhere else; and how many of its turns something takes to come off, or on. */
const SOON = { on: 0.16, off: 0.05 } as const

export const STUCK_VERTEX = `
${AIR}
layout(location=0) in vec3 at;    // a point of the small thing: a lump of about 1, or along a blade, across it, and nothing
layout(location=1) in vec4 where; // round the wheel, across it, how far from its middle, and what it is: 0 crumb, 1 grit, 2 blade, 3 petal
layout(location=2) in vec4 own;   // how large, how it lies, two numbers of its own
layout(location=3) in float here;
uniform mat4 vp, wheel;
out vec3 P,N,L;
flat out vec4 it;
void main(){
  float kind=where.w, a=where.x, r=where.z, c=cos(own.y), s=sin(own.y);
  vec3 out_=vec3(sin(a),-cos(a),0.), along=vec3(cos(a),sin(a),0.), across=vec3(0.,0.,1.), q, n;
  if(r<0.){
    // On one of its flat sides.
    r=-r;
    float side=sign(where.y);
    vec3 o=out_*r;
    vec3 u=out_*c+along*s, v=-out_*s+along*c, up=across*side;
    if(kind<1.5){ q=o+up*(abs(where.y)-.004)+(u*at.x+v*at.y+up*at.z*.7)*own.x; n=u*at.x+v*at.y+up*at.z; }
    else{ float l=at.x, w=at.y; q=o+up*(abs(where.y)+.004+.05*l*l*own.z+.012*(1.-w*w))+(u*l+v*w*mix(.085,.6,step(2.5,kind)))*own.x; n=normalize(up-u*l*.2-v*w*.5); }
  }else if(kind<1.5){
    q=out_*r+across*where.y+(along*(at.x*c-at.y*s)+across*(at.x*s+at.y*c)+out_*at.z*.75)*own.x;
    n=along*(at.x*c-at.y*s)+across*(at.x*s+at.y*c)+out_*at.z;
  }else{
    // It lies along the round of it, and its ends stand off.
    float l=at.x, w=at.y*mix(.075,.62,step(2.5,kind)), x=(l*c-w*s)*own.x, z=(l*s+w*c)*own.x, b=a+x/r;
    float high=.005+(.06+.2*own.z)*l*l*l*l*own.x+.05*(1.-at.y*at.y)*own.x*step(2.5,kind);
    vec3 o=vec3(sin(b),-cos(b),0.);
    q=o*(r+high)+across*(where.y+z);
    n=normalize(o-vec3(cos(b),sin(b),0.)*l*l*l*.6*own.z*c-across*(at.y*.6+l*l*l*.6*own.z*s));
  }
  q=mix(out_*abs(where.z)+across*where.y,q,here);
  L=at;
  it=vec4(kind,own.zw,here);
  P=(wheel*vec4(q,1.)).xyz;
  N=mat3(wheel)*n;
  gl_Position=vp*vec4(P,1.);
}`
export const STUCK_FRAGMENT = `
${AIR}
${COMMON}
${SHADED}
in vec3 P,N,L;
flat in vec4 it;
out vec4 color;
void main(){
  if(it.w<=.01) discard;
  float kind=it.x;
  vec3 V=normalize(eye-P), n=N/max(length(N),1e-6);
  if(kind>1.5){
    if(dot(n,V)<0.) n=-n;
    // Pointed at both ends, or as round as a petal, with a notch.
    float l=L.x*.5+.5, wide=kind<2.5?smoothstep(0.,.12,l)*(1.-pow(l,3.)*.92):sqrt(max(0.,1.-pow(abs(l-.6)/.62,2.2)))-.16*(1.-smoothstep(.0,.12,abs(L.y)))*smoothstep(.85,1.,l);
    if(abs(L.y)>wide) discard;
  }
  float sun=sunbeam(P,n), soft=.4;
  vec4 r=about(P,n);
  vec3 c;
  if(kind<.5){ c=mix(vec3(.7,.47,.17),vec3(.8,.65,.36),it.y); soft=.8; }
  else if(kind<1.5) c=mix(vec3(.1,.06,.03),vec3(.3,.2,.11),it.y);
  else if(kind<2.5){ c=mix(vec3(.055,.12,.018),vec3(.2,.21,.045),it.y*it.y); c=mix(c,c*1.5,(1.-smoothstep(.02,.16,abs(L.y)))); }
  else{
    c=it.z<.5?vec3(.66,.64,.6):it.z<.8?vec3(.66,.4,.03):vec3(.29,.2,.5);
    // Drawn out into fine lines from where it grew, and a little bruised.
    c*=.84+.16*sin(L.y*21.+sin(L.x*3.))*(1.-smoothstep(.2,1.,L.x))-.2*(1.-smoothstep(-1.,-.4,L.x));
  }
  // They lie on his cheese, and it throws its own colour at them.
  vec3 lit=painted(c,n,sun,r,soft)+c*(shaded(n,sun)*.62+(glow*.1+shade*.12)*vec3(1.,.66,.24));
  float back=max(-dot(n,key),0.);
  // What is thin lets the sun through.
  if(kind>1.5) lit+=c*glow*vec3(1.1,1.15,.55)*back*sunbeam(P+key*.12,key)*.8;
  vec3 h=halfway(-V);
  lit+=glow*sun*pow(max(dot(n,h),0.),kind<1.5?18.:40.)*(kind>1.5&&kind<2.5?.12:.04);
  color=vec4(packed(lit+lamped(c,P,n)+lamplight(c,P,n)),0.);
}`

/** A pebble: an octahedron cut finer twice, and then bitten here and there. */
function lump(): number[] {
  const out: number[] = [], bump = ([x, y, z]: V3): V3 => { const k = 1 + 0.2 * Math.sin(x * 3.4 + 1) * Math.cos(y * 2.9) + 0.14 * Math.sin(z * 4.7 + x * 4) - 0.12 * Math.max(0, y * z); return [x * k, y * k, z * k] }
  const ends: V3[] = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]]
  const cut = (a: V3, b: V3, c: V3, deep: number): void => {
    if (!deep) { for (const p of [a, b, c]) out.push(...bump(p)); return }
    const mid = (p: V3, q: V3): V3 => unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]
    for (const [p, q, r] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as const) cut(p, q, r, deep - 1)
  }
  for (const [i, a] of ends.entries()) for (const top of [1, -1]) { const b = ends[(i + 1) % 4]!; if (top > 0) cut(a, b, [0, 0, top], 2); else cut(b, a, [0, 0, top], 2) }
  return out
}
/** Five steps along, one across: -1 to 1 both. */
function leaf(steps: number): number[] {
  const out: number[] = [], at = (i: number, w: number) => [(i / steps) * 2 - 1, w, 0]
  for (let i = 0; i < steps; i++) for (const [j, w] of [[i, -1], [i + 1, -1], [i, 0], [i, 0], [i + 1, -1], [i + 1, 0], [i, 0], [i + 1, 0], [i, 1], [i, 1], [i + 1, 0], [i + 1, 1]] as const) out.push(...at(j, w))
  return out
}

/** The holes on one of its faces (curd.ts), as the shader has them. */
const holesOf = (face: string): number[][] => [...HOLES.slice(HOLES.indexOf(`HOLE_${face}[`)).split(');')[0]!.matchAll(/vec3\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\)/g)].map((m) => m.slice(1).map(Number))
/** Whether something so large has cheese under all of it there. */
function lies(a: number, z: number, r: number, large: number): boolean {
  const [x, y] = [Math.sin(a) * r, -Math.cos(a) * r]
  if (Math.abs(z) > 0.48) return holesOf(z > 0 ? 'SIDE' : 'BACK').every(([u, v, w]) => Math.hypot(x - u!, y - v!) > w! + large)
  const round = ((a % 6.2832) + 6.2832) % 6.2832
  return holesOf('TREAD').every(([u, v, w]) => Math.hypot(round - u!, z - v!) > w! + large)
}
/** Where each of them has its place: seldom two beside each other the same way round, and the crumbs where the knife went. */
function places(): Float32Array {
  let seed = 4711
  const rnd = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296, out = new Float32Array(ALL * 8), gap = T.wedge
  let i = 0
  for (const [n, kind] of KINDS.entries()) for (let k = 0; k < MANY[kind]; k++, i++) {
    let [a, z, r, large] = [0, 0, 1, 0]
    if (kind === 'crumb') {
      const end = k % 2, way = end ? -1 : 1, on = k % 5
      large = 0.004 + 0.015 * rnd() ** 4
      for (let tries = 0; tries < 30; tries++) {
      z = (rnd() * 2 - 1) * 0.33
      if (on < 2) { a = way * (gap + bitten(end, z) + 0.004 + 0.16 * rnd() ** 2.4); r = 0.996 }
      else if (on < 4) {
        // Beside the cut, on the flat side: near the edge, and most of them far out.
        const far = 0.18 + 0.68 * Math.sqrt(rnd())
        a = way * (gap + (0.008 + 0.05 * rnd() ** 2) / far); r = -far; z = (rnd() < 0.5 ? -1 : 1) * HALF
      } else { a = way * (gap - 0.004); r = Math.min(brink(end, z) - 0.02, 0.35 + 0.6 * rnd()) }
      // On cheese, and not over a hole.
      if (on < 4 ? lies(a, z, Math.abs(r), large + 0.012) : holesOf('CUT').every(([u, v, w]) => Math.hypot(r - u!, z * (end ? -1 : 1) - v!) > w! + large + 0.01)) break
      }
    } else if (kind === 'grit') { a = gap + 0.1 + rnd() * (2 * Math.PI - 2 * gap - 0.2); z = (rnd() < 0.75 ? (rnd() < 0.5 ? -1 : 1) * (0.36 + 0.09 * rnd()) : (rnd() * 2 - 1) * 0.3); r = Math.abs(z) > 0.34 ? 1.009 : 0.997; large = 0.003 + 0.007 * rnd() ** 2 }
    else {
      large = kind === 'blade' ? 0.07 + 0.12 * rnd() : 0.042 + 0.022 * rnd()
      const flat = rnd() < (kind === 'petal' ? 0.5 : 0.3)
      for (let tries = 0; tries < 40; tries++) {
        a = gap + 0.25 + rnd() * (2 * Math.PI - 2 * gap - 0.5)
        if (flat) { r = 0.4 + 0.42 * rnd(); z = (rnd() < 0.5 ? -1 : 1) * HALF } else { z = (rnd() * 2 - 1) * 0.43; r = Math.abs(z) > 0.33 ? 1.012 : 0.998 }
        if (lies(a, z, r, large * 0.8)) break
      }
      if (flat) r = -r
    }
    out.set([a, z, r, n, large, rnd() * 6.283, rnd(), rnd()], i * 8)
  }
  return out
}

interface Sticks { here: Float32Array; to: Uint8Array; turn: number; tick: number }
const has = new WeakMap<State, Sticks>()

export function stuck(gl: GL) {
  let made: { vao: WebGLVertexArrayObject; how: WebGLBuffer; firsts: readonly { from: number; n: number; first: number; many: number }[]; at: Float32Array; buffers: WebGLBuffer[] } | null = null
  function make(): NonNullable<typeof made> {
    const [pebble, long, round] = [lump(), leaf(6), leaf(4)], at = places(), vao = gl.createVertexArray()!, buffers = [0, 1, 2].map(() => gl.createBuffer()!)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]!)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...pebble, ...long, ...round]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[1]!)
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[2]!)
    gl.bufferData(gl.ARRAY_BUFFER, ALL * 4, gl.DYNAMIC_DRAW)
    for (const i of [1, 2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(null)
    const p = pebble.length / 3, l = long.length / 3, o = round.length / 3
    let first = 0
    const firsts = KINDS.map((k) => {
      const many = MANY[k], it = { ...(k === 'blade' ? { from: p, n: l } : k === 'petal' ? { from: p + l, n: o } : { from: 0, n: p }), first, many }
      first += many
      return it
    })
    return { vao, how: buffers[2]!, firsts, at, buffers }
  }
  return {
    /** What is on it at this tick: what has come round to the ground has taken something along, or lost it. */
    follow(s: State): void {
      const { ride } = s
      if (ride.kind !== 'wheel') return
      made ??= make()
      const { at } = made
      let it = has.get(s)
      if (!it || s.tick < it.tick) {
        has.set(s, (it = { here: new Float32Array(ALL), to: new Uint8Array(ALL), turn: ride.turn, tick: s.tick }))
        it.here.fill(1, 0, MANY.crumb)
        it.to.fill(1, 0, MANY.crumb)
        // Nobody begins with a wheel that has been polished.
        for (let i = MANY.crumb; i < ALL; i += i < MANY.crumb + MANY.grit ? 2 : 5) it.here[i] = it.to[i] = 1
      }
      const gone = Math.max(-6.28, Math.min(6.28, ride.turn - it.turn)), past = s.tick - it.tick
      it.tick = s.tick
      if (gone && !ride.air) for (let i = MANY.crumb; i < ALL; i++) {
        // Has it been at the bottom since the last picture? The cut is down there at every whole turn.
        const from = Math.floor((it.turn - at[i * 8]!) / 6.2832), now = Math.floor((ride.turn - at[i * 8]!) / 6.2832)
        if (from === now) continue
        const luck = Math.abs(Math.sin((i * 12.9898 + now * 78.233)) * 43758.5453) % 1, kind = at[i * 8 + 3]!
        const takes = kind === 1 ? ride.floor === 'dirt' || ride.floor === 'sand' : ride.floor === 'grass'
        if (it.to[i]) it.to[i] = +(luck > SOON.off * (takes ? 1 : 2.5))
        else if (takes) it.to[i] = +(luck < SOON.on * (kind === 3 ? 0.35 : 1))
      }
      it.turn = ride.turn
      for (let i = MANY.crumb; i < ALL; i++) { const to = it.to[i]!, was = it.here[i]!; if (to !== was) it.here[i] = past > 20 ? to : was + Math.max(-past / 8, Math.min(past / 8, to - was)) }
      gl.bindBuffer(gl.ARRAY_BUFFER, made.how)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, it.here)
    },
    /** `wheel`: the frame of his cheese in this picture. */
    draw(p: Pass, wheel: Float32Array, cost: Counted): void {
      if (!made) return
      const m = new Float32Array(16)
      // The fourth numbers of a frame are used for other things (skin.ts).
      for (let i = 0; i < 16; i++) m[i] = i % 4 === 3 ? +(i === 15) : wheel[i]!
      gl.uniformMatrix4fv(p.at('wheel'), false, m)
      gl.bindVertexArray(made.vao)
      for (const { from, n, first, many } of made.firsts) {
        gl.bindBuffer(gl.ARRAY_BUFFER, made.buffers[1]!)
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, first * 32)
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, first * 32 + 16)
        gl.bindBuffer(gl.ARRAY_BUFFER, made.how)
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 4, first * 4)
        gl.drawArraysInstanced(gl.TRIANGLES, from, n, many)
        cost.triangles += (n / 3) * many
        cost.calls++
      }
      gl.bindVertexArray(null)
    },
    dispose(): void {
      if (!made) return
      for (const b of made.buffers) gl.deleteBuffer(b)
      gl.deleteVertexArray(made.vao)
      made = null
    },
  }
}
