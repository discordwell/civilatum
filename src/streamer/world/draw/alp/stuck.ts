// What sticks to his cheese on the alp: crumbs along the cut, for good; a blade of grass or two, seldom a petal, and grit from wherever he has rolled, which come off again after some turns, and what is long at the next bump. Each is a
// small thing of its own on the wheel, in the wheel's own frame (a round it from the cut, z across); what is long sticks by one end, curls up with the other, and throws a shadow on the cheese.
import { unit, type V3 } from '../../../deadwatch/ending/mesh'
import { T } from '../../../roll/tuning'
import type { State, Wheel } from '../../types'
import { bitten, brink } from '../bites'
import type { GL, Pass } from '../gpu'
import { AIR } from '../light'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { SHADED } from './coat'
import { POCKETS, type Face } from './pockets'

const HALF = 0.485
/** How many of each there can be. */
const MANY = { crumb: 120, grit: 70, blade: 22, petal: 12 } as const
type Kind = keyof typeof MANY
const KINDS = Object.keys(MANY) as Kind[]
const ALL = KINDS.reduce((n, k) => n + MANY[k], 0)
/** From here on in the list they are blades and petals. */
export const LONG = MANY.crumb + MANY.grit
/** Metres rolled on a lawn until most of what can stick there does, and until most of it has gone somewhere else; and how many of its turns something takes to come off, or on. */
const SOON = { on: 0.16, off: 0.05 } as const
/** Where his cheese is smaller than so many points the largest crumb is twelve wide, and most of them three: 128 triangles each had been 25,000 on every picture (2027-01-01). */
const PLAIN = 600
/** Blades and petals at once, and how many of those are petals: with more of them it was a print on the cheese and nothing that sticks to it (an art director, 2027-01-01). */
const MOST = { long: 3, petal: 1 } as const
/** A landing or a knock so hard has all of them off (ride/moments.ts, `power`). */
const SHAKEN = 0.12

export const STUCK_VERTEX = `
${AIR}
layout(location=0) in vec3 at;    // a point of the small thing: a lump of about 1, or along a blade, across it, and nothing
layout(location=1) in vec4 where; // round the wheel, across it, how far from its middle, and what it is: 0 crumb, 1 grit, 2 blade, 3 petal
layout(location=2) in vec4 own;   // how large, how it lies, two numbers of its own
layout(location=3) in float here;
uniform mat4 vp, wheel;
uniform float shadow_; // 1: not the thing, but its shadow
out vec3 P,N,L;
flat out vec4 it;
void main(){
  float kind=where.w, a=where.x, r=abs(where.z), c=cos(own.y), s=sin(own.y);
  // On one of its flat sides, or round it.
  bool flat_=where.z<0.;
  vec3 out_=vec3(sin(a),-cos(a),0.), along=vec3(cos(a),sin(a),0.), across=vec3(0.,0.,1.), q, n;
  vec3 up=flat_?across*sign(where.y):out_, u=flat_?out_:along, v=flat_?along:across, o=flat_?out_*r+up*abs(where.y):out_*r+across*where.y;
  if(kind<1.5){
    vec3 e=(u*c+v*s)*at.x+(v*c-u*s)*at.y;
    q=o-up*.003+(e+up*at.z*.72)*own.x; n=e+up*at.z;
  }else{
    // It sticks by a third of it; from there it curls up, the blade until it stands, and along its middle it is folded.
    float l=at.x, petal=step(2.5,kind), wide=mix(.085,.6,petal), rise=max(l+.45,0.), curl=mix(.5+.35*own.z,.26+.3*own.z,petal), high=.005+own.x*(curl*rise*rise*.8+mix(.05,.16,petal)*abs(at.y)*(.3+.7*smoothstep(-1.,0.,l))), bend=.22*(own.w-.5)*l*l;
    // (As long as before: what goes up does not go along.)
    vec2 x=vec2(l-curl*curl*.4*rise*rise*rise,at.y*wide+bend)*own.x;
    vec3 way=u*c+v*s, side=v*c-u*s;
    n=normalize(up-way*rise*curl*1.6-side*sign(at.y)*mix(.75,.3,petal));
    if(shadow_>.5){
      // The sun throws it where it falls; where there is none it is what little sky it takes away.
      vec3 to=key*mat3(wheel);
      to/=max(length(to),1e-5);
      float in_=smoothstep(.0,.2,dot(to,up));
      to=mix(up,to,in_);
      vec3 off=(to-up*dot(to,up))*high/max(dot(to,up),.55);
      x-=vec2(dot(off,way),dot(off,side));
      high=.0025; n=up;
    }
    vec3 on=o+way*x.x+side*x.y;
    // Round the tread it goes with the round of it.
    if(!flat_){ float b=a+dot(on-o,along)/r; vec3 out2=vec3(sin(b),-cos(b),0.); q=out2*(r+high)+across*on.z; }
    else q=on+up*high;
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
uniform float shadow_;
out vec4 color;
void main(){
  if(it.w<=.01) discard;
  float kind=it.x;
  vec3 V=normalize(eye-P), n=N/max(length(N),1e-6);
  if(kind>1.5){
    // Pointed at its tip, or as round as a petal, with a notch.
    float l=L.x*.5+.5, wide=kind<2.5?smoothstep(0.,.1,l)*(1.-pow(l,2.6)*.94):sqrt(max(0.,1.-pow(abs(l-.6)/.62,2.2)))-.16*(1.-smoothstep(.0,.12,abs(L.y)))*smoothstep(.85,1.,l);
    if(shadow_>.5){
      // Sharp where it touches, soft where it stands off.
      float sun=sunbeam(P,n)*smoothstep(0.,.2,dot(n,key)), gap=.25+.9*l, much=1.-smoothstep(wide-gap*.5,wide+gap*.35,abs(L.y));
      color=vec4(vec3(1.-much*mix(.16,.42,sun)*mix(1.,.5,l)*it.w),1.);
      return;
    }
    if(dot(n,V)<0.) n=-n;
    if(abs(L.y)>wide) discard;
  }
  float sun=sunbeam(P,n), soft=.4;
  vec4 r=about(P,n);
  vec3 c;
  if(kind<.5){ c=mix(vec3(.7,.47,.17),vec3(.8,.65,.36),it.y); soft=.8; }
  else if(kind<1.5) c=mix(vec3(.1,.06,.03),vec3(.3,.2,.11),it.y);
  else if(kind<2.5){ c=mix(vec3(.06,.115,.026),vec3(.21,.2,.06),it.y*it.y); c*=(.8+.3*smoothstep(-1.,.6,L.x))*(1.+.5*(1.-smoothstep(.02,.16,abs(L.y)))+.12*sin(L.y*19.)); }
  else{
    c=it.z<.5?vec3(.66,.64,.6):it.z<.8?vec3(.66,.4,.03):vec3(.29,.2,.5);
    // Drawn out into fine lines from where it grew, and a little bruised.
    c*=.84+.16*sin(L.y*21.+sin(L.x*3.))*(1.-smoothstep(.2,1.,L.x))-.2*(1.-smoothstep(-1.,-.4,L.x));
  }
  // They lie on his cheese, and it throws its own colour at them.
  flamesAt(P);
  vec3 lit=painted(c,n,sun,r,soft)+c*(shaded(n,sun)*.62+(glow*.1+shade*.12)*vec3(1.,.66,.24))*lent(r);
  float back=max(-dot(n,key),0.);
  // What is thin lets the sun through.
  if(kind>1.5) lit+=c*glow*vec3(1.1,1.15,.55)*back*sunbeam(P+key*.12,key)*.8;
  vec3 h=halfway(-V);
  lit+=glow*sun*pow(max(dot(n,h),0.),kind<1.5?18.:40.)*(kind>1.5&&kind<2.5?.12:.04);
  color=vec4(packed(lit+lamped(c,P,n)+lamplight(c,P,n)),0.);
}`

/** A pebble: an octahedron cut finer so many times, and then bitten here and there. */
function lump(times: number): number[] {
  const out: number[] = [], bump = ([x, y, z]: V3): V3 => { const k = 1 + 0.2 * Math.sin(x * 3.4 + 1) * Math.cos(y * 2.9) + 0.14 * Math.sin(z * 4.7 + x * 4) - 0.12 * Math.max(0, y * z); return [x * k, y * k, z * k] }
  const ends: V3[] = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]]
  const cut = (a: V3, b: V3, c: V3, deep: number): void => {
    if (!deep) { for (const p of [a, b, c]) out.push(...bump(p)); return }
    const mid = (p: V3, q: V3): V3 => unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]
    for (const [p, q, r] of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as const) cut(p, q, r, deep - 1)
  }
  for (const [i, a] of ends.entries()) for (const top of [1, -1]) { const b = ends[(i + 1) % 4]!; if (top > 0) cut(a, b, [0, 0, top], times); else cut(b, a, [0, 0, top], times) }
  return out
}
/** Five steps along, one across: -1 to 1 both. */
function leaf(steps: number): number[] {
  const out: number[] = [], at = (i: number, w: number) => [(i / steps) * 2 - 1, w, 0]
  for (let i = 0; i < steps; i++) for (const [j, w] of [[i, -1], [i + 1, -1], [i, 0], [i, 0], [i + 1, -1], [i + 1, 0], [i, 0], [i + 1, 0], [i, 1], [i, 1], [i + 1, 0], [i + 1, 1]] as const) out.push(...at(j, w))
  return out
}

const clear = (face: Face, x: number, y: number, large: number): boolean => POCKETS[face].every(([u, v, w]) => Math.hypot(x - u, y - v) > w + large)
/** Whether something so large has cheese under all of it there. */
function lies(a: number, z: number, r: number, large: number): boolean {
  const [x, y] = [Math.sin(a) * r, -Math.cos(a) * r]
  if (Math.abs(z) > 0.48) return clear(z > 0 ? 'SIDE' : 'BACK', x, y, large)
  const round = ((a % 6.2832) + 6.2832) % 6.2832
  return clear('TREAD', round, z, large)
}
/** Where each of them has its place: seldom two beside each other the same way round, and the crumbs where the knife went. */
export function places(): Float32Array {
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
      if (on < 4 ? lies(a, z, Math.abs(r), large + 0.012) : clear(end ? 'CUT_B' : 'CUT_A', r, z, large + 0.01)) break
      }
    } else if (kind === 'grit') { a = gap + 0.1 + rnd() * (2 * Math.PI - 2 * gap - 0.2); z = (rnd() < 0.75 ? (rnd() < 0.5 ? -1 : 1) * (0.36 + 0.09 * rnd()) : (rnd() * 2 - 1) * 0.3); r = Math.abs(z) > 0.34 ? 1.009 : 0.997; large = 0.003 + 0.007 * rnd() ** 2 }
    else {
      large = kind === 'blade' ? 0.07 + 0.12 * rnd() : 0.042 + 0.022 * rnd()
      // (Most on the tread and over the red edge, where the grass has been: one on a flat side is easily taken for a green line in the cheese.)
      const flat = rnd() < (kind === 'petal' ? 0.5 : 0.12)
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

/** Whether one more blade or petal is one too many. */
const full = (to: Uint8Array, kind: number): boolean => {
  const petals = to.subarray(ALL - MANY.petal).reduce((n, on) => n + on, 0)
  return to.subarray(LONG).reduce((n, on) => n + on, 0) >= MOST.long || (kind === 3 && petals >= MOST.petal)
}
/** How much of each is there in this picture, and whether it sticks. */
export interface Sticks { here: Float32Array; to: Uint8Array; turn: number; tick: number }
/** Nobody begins with a wheel that has been polished: there is grit on it. But nothing green before he has been in the grass: two blades had lain on it in the cellar, and two art directors saw a green line in the cheese (2027-01-01). */
function begins(tick: number, turn: number): Sticks {
  const to = new Uint8Array(ALL).fill(1, 0, MANY.crumb)
  for (let i = MANY.crumb; i < LONG; i += 2) to[i] = 1
  return { here: Float32Array.from(to), to, turn, tick }
}
/** What is on it at this tick: what has come round to the ground has taken something along, or lost it. `at`: where each has its place (`places`). */
export function sticks(s: Pick<State, 'tick' | 'moments'>, ride: Pick<Wheel, 'turn' | 'air' | 'floor'>, at: Float32Array, was?: Sticks): Sticks {
  if (!was || s.tick < was.tick) return begins(s.tick, ride.turn)
  const it = was, gone = Math.max(-6.28, Math.min(6.28, ride.turn - it.turn)), past = s.tick - it.tick
  // (Of many ticks in one picture it is asked before they have rolled on: what he picks up after the bump stays.)
  if (s.moments.some((m) => m.tick > it.tick && (m.kind === 'land' || m.kind === 'bump') && m.power > SHAKEN)) it.to.fill(0, LONG)
  it.tick = s.tick
  if (gone && !ride.air) for (let i = MANY.crumb; i < ALL; i++) {
    // Has it been at the bottom since the last picture? The cut is down there at every whole turn.
    const from = Math.floor((it.turn - at[i * 8]!) / 6.2832), now = Math.floor((ride.turn - at[i * 8]!) / 6.2832)
    if (from === now) continue
    const luck = Math.abs(Math.sin((i * 12.9898 + now * 78.233)) * 43758.5453) % 1, kind = at[i * 8 + 3]!
    const takes = kind === 1 ? ride.floor === 'dirt' || ride.floor === 'sand' : ride.floor === 'grass'
    if (it.to[i]) it.to[i] = +(luck > SOON.off * (takes ? 1 : 2.5))
    else if (takes && !(i >= LONG && full(it.to, kind))) it.to[i] = +(luck < SOON.on * (kind === 3 ? 0.35 : 1))
  }
  it.turn = ride.turn
  for (let i = MANY.crumb; i < ALL; i++) { const to = it.to[i]!, now = it.here[i]!; if (to !== now) it.here[i] = past > 20 ? to : now + Math.max(-past / 8, Math.min(past / 8, to - now)) }
  return it
}
const has = new WeakMap<State, Sticks>()

export function stuck(gl: GL) {
  let made: { vao: WebGLVertexArrayObject; how: WebGLBuffer; firsts: readonly { from: number; n: number; first: number; many: number }[]; /** A pebble that is no larger than a few points. */ plain: { from: number; n: number }; at: Float32Array; buffers: WebGLBuffer[] } | null = null
  function make(): NonNullable<typeof made> {
    const [pebble, plain, long, round] = [lump(2), lump(1), leaf(6), leaf(4)], at = places(), vao = gl.createVertexArray()!, buffers = [0, 1, 2].map(() => gl.createBuffer()!)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]!)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...pebble, ...long, ...round, ...plain]), gl.STATIC_DRAW)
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
    return { vao, how: buffers[2]!, firsts, plain: { from: p + l + o, n: plain.length / 3 }, at, buffers }
  }
  return {
    follow(s: State): void {
      if (s.ride.kind !== 'wheel') return
      made ??= make()
      const it = sticks(s, s.ride, made.at, has.get(s))
      has.set(s, it)
      gl.bindBuffer(gl.ARRAY_BUFFER, made.how)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, it.here)
    },
    /** `wheel`: the frame of his cheese in this picture; `px`: how large that is. */
    draw(p: Pass, wheel: Float32Array, px: number, cost: Counted): void {
      if (!made) return
      const m = new Float32Array(16)
      // The fourth numbers of a frame are used for other things (skin.ts).
      for (let i = 0; i < 16; i++) m[i] = i % 4 === 3 ? +(i === 15) : wheel[i]!
      gl.uniformMatrix4fv(p.at('wheel'), false, m)
      gl.bindVertexArray(made.vao)
      const { buffers, how, plain } = made, firsts = px < PLAIN ? made.firsts.map((f) => (f.from ? f : { ...f, ...plain })) : made.firsts, some = ({ from, n, first, many }: (typeof firsts)[number]): void => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[1]!)
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, first * 32)
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, first * 32 + 16)
        gl.bindBuffer(gl.ARRAY_BUFFER, how)
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 4, first * 4)
        gl.drawArraysInstanced(gl.TRIANGLES, from, n, many)
        cost.triangles += (n / 3) * many
        cost.calls++
      }
      // First the shadows of what stands off, over what is there; the number that says what is him stays as it is.
      gl.uniform1f(p.at('shadow_'), 1)
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE)
      gl.depthMask(false)
      for (const f of firsts) if (f.first >= LONG) some(f)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.uniform1f(p.at('shadow_'), 0)
      for (const f of firsts) some(f)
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
