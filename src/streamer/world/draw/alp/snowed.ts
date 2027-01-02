// The flakes of snow that have broken off his cheese, and the crumbs that go with them (fx/alp/sheds.ts): where each began is written down once, and where it is from then on the card works out by itself. What of it is still on the wheel is painted on the wax (`crustAt`, wax.ts).
import { thrownOf } from '../../fx/alp'
import { G, LUMP } from '../../fx/alp/thrown'
import type { State } from '../../types'
import { GOES, type Begin } from '../goes'
import { forNobody, pass, token, type GL, type Pass } from '../gpu'
import { AIR } from '../light'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { NOTHING } from '../surface'
import { SHADED } from './coat'
import { CELLS, EMBOSSED, GRAINS, WHITED } from './high'

const f = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`)

export const SNOWED_VERTEX = `
${AIR}
layout(location=0) in vec3 at;    // a direction
layout(location=1) in vec4 from;  // where it came off, and in which tick
layout(location=2) in vec4 fast;  // how fast, and how many seconds until it is down
layout(location=3) in vec4 own;   // how large, its own number, how many seconds there is any of it, how flat it is
uniform mat4 vp;
uniform float now;     // the tick
out vec3 P,N,Q,M;
out float wet_;
#ifdef GOES
uniform float then;
out vec3 now_,then_;
#endif
float num(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
/** Hills in space, each from -1 to 1: of such sizes, and so much of each. Two sums: of those up to \`first\`, and of the rest. In a loop whose end no compiler knows, here and below: written out, every corner had them eighty times, in three programs. */
vec2 hills(vec3 p,mat3 how,int first,int many){
  vec2 sum=vec2(0.);
  for(int k=0;k<many;k++){
    vec3 q=p*how[0][k]+how[1][k], i=floor(q), u=q-i;
    u=u*u*(3.-2.*u);
    float h=0.;
    for(int c=0;c<8;c++){ vec3 o=vec3(c&1,(c>>1)&1,c>>2), w=mix(1.-u,u,o); h+=num(i+o)*w.x*w.y*w.z; }
    sum[k<first?0:1]+=(2.*h-1.)*how[2][k];
  }
  return sum;
}
vec3 lumpAt(vec3 d){
  float o=own.y*91.;
  return d*(1.+hills(d,mat3(1.3,2.9,6.7,o,o*1.7,o*.3,.42,.3,.13),3,3).x)*vec3(1.15,own.w,.72+.5*fract(own.y*7.3));
}
mat3 turned_(vec3 w,float a){ float c=cos(a), s=sin(a), k=1.-c; return mat3(c+w.x*w.x*k,w.x*w.y*k+w.z*s,w.x*w.z*k-w.y*s,w.x*w.y*k-w.z*s,c+w.y*w.y*k,w.y*w.z*k+w.x*s,w.x*w.z*k+w.y*s,w.y*w.z*k-w.x*s,c+w.z*w.z*k); }
/** Where a grain is at such a tick, and how it lies. It flies, falls, slides on a little, and is flatter and less as it thaws. */
vec3 flown(float tick,out mat3 lies,out float size){
  float t=max(tick-from.w,0.)/60., s=min(t,fast.w), down=max(t-fast.w,0.), left=clamp((own.z-t)/4.,0.,1.);
  vec3 p=from.xyz+fast.xyz*s-vec3(0.,${f(G / 2)}*s*s,0.);
  p.xz+=fast.xz*.16*(1.-exp(-5.*down));
  size=own.x*pow(left,.4);
  vec3 w=normalize(vec3(fast.z,.35*(own.y-.5),-fast.x)+1e-3);
  float a=own.y*6.283+(2.+5.*own.y)*s;
  lies=turned_(w,a);
  p.y+=size*(.5*min(down*12.,1.)-.12*(1.-left));
  return p;
}
void main(){
  // Here, and a little to each of two sides: that is which way it looks.
  vec3 dir=normalize(at), u_=normalize(cross(dir,vec3(.31,.9,.17))), w_=cross(dir,u_), three[3]=vec3[3](vec3(0.),vec3(0.),vec3(0.));
  for(int i=0;i<3;i++) three[i]=lumpAt(normalize(dir+(i==1?u_:i==2?w_:vec3(0.))*.12));
  vec3 q=three[0];
  M=cross(three[1]-q,three[2]-q);
  if(dot(M,dir)<0.) M=-M;
  M/=max(length(M),1e-7);
  mat3 lies;
  float size;
  vec3 p=flown(now,lies,size);
  N=lies*M;
  Q=q*own.x+own.y*37.;
  P=p+lies*q*size;
  wet_=1.-clamp((own.z-max(now-from.w,0.)/60.)/5.,0.,1.);
  gl_Position=now<from.w||size<.004?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
#ifdef GOES
  mat3 lay0;
  float size0;
  vec3 p0=flown(then,lay0,size0);
  now_=P-eye; then_=p0+lay0*q*size0-eye;
#endif
}`

export const SNOWED_FRAGMENT = `
${AIR}
${COMMON}
${SHADED}
${CELLS}
${WHITED}
${EMBOSSED}
${GRAINS}
in vec3 P,N,Q,M;
in float wet_;
out vec4 color;
void main(){
  vec3 way=P-eye, m=M/max(length(M),1e-6), flat_=N/max(length(N),1e-6);
  float far=length(way);
  way/=max(far,.001);
  flamesAt(P);
  float sun=sunbeam(P,flat_);
  vec4 r=about(P,flat_);
  vec3 p=Q+3.7;
  float close_=1.-smoothstep(9.,26.,far), near_=1.-smoothstep(30.,70.,far);
  vec3 wide=allRound(p/2.9,m), mid=allRound(p/.97,m), small=mix(allRound(p/.41,m),allRound(p.zxy/.29+.4,m.zxy),.5);
  // Crumbs here and there, and grain beside grain.
  cellsAt(p*2.3+.12*waves_(p*.7),p*6.7+1.1*waves_(p*3.1),p*26.,close_>0.?3:near_>0.?2:1,8);
  vec4 cup=cells_[0], crumb=cells_[1], grain=cells_[2];
  vec3 who=whose_[0], lump_=whose_[1], turn=whose_[2], mm=m;
  float dent=smoothstep(-.05,.3,cup.w)*smoothstep(.45,.9,who.x), low_=(1.-smoothstep(.05,.6,length(cup.xyz)))*dent, some=smoothstep(.55,.95,lump_.x);
  mm+=(cup.xyz-m*dot(cup.xyz,m))*.6*dent*near_;
  mm-=(crumb.xyz-m*dot(crumb.xyz,m))*.8*some*(1.-smoothstep(.3,.55,length(crumb.xyz)))*near_;
  vec3 lean=.9*(turn-.5)-.7*grain.xyz;
  mm+=(lean-m*dot(lean,m))*.38*close_*mix(.5,1.2,smoothstep(.4,.62,wide.r*.6+mid.b*.4));
  mm=normalize(mm);
  // (A grain has turned since it was part of the wheel: what it does to its light is taken over as it is.)
  vec3 n=normalize(flat_+(mm-m)*.8);
  // Here it has been pressed smooth, and there it is all crumbs.
  float crumbly=mix(.25,1.5,smoothstep(.4,.62,wide.r*.6+mid.b*.4));
  n=embossed(n,P,(.05*(mid.r-.5)+near_*.036*crumbly*(small.r-.5))*.5);
  float deep_=clamp(.5*low_+.6*(.5-mid.r)*near_+.9*(.48-small.r)*near_,0.,1.);
  vec3 c=vec3(.84,.825,.8)*mix(vec3(1.),vec3(.8,.84,.9),deep_);
  c*=1.+near_*some*.08*(.3-length(crumb.xyz))+close_*(.22*(turn.y-.5)-.17*dot(grain.xyz,grain.xyz)+.03);
  // It has rolled over a path: a little earth.
  float dirty=smoothstep(.48,.66,wide.g*.6+mid.r*.4);
  c=mix(c,c*vec3(.8,.73,.64),dirty*.75*smoothstep(.35,.6,small.g));
  c=mix(c,vec3(.24,.18,.13)*(.6+.8*lump_.y),near_*.7*step(lump_.z,.006+.1*dirty)*(1.-smoothstep(.08,.2,length(crumb.xyz)+.12*(small.g-.5))));
  // Where it thaws it is grey and wet, first at its edge, and one sees a little through it.
  float soak=max(.34*smoothstep(.55,.72,mid.b*.6+wide.b*.4),clamp(wet_*(.1+.9*.7*(mid.g-.45)),0.,1.));
  c=mix(c,c*vec3(.62,.68,.72),soak);
  float l=dot(n,key);
  vec3 lit=painted(c,n,sun,r,.55);
  lit=whited(lit,c,sun*smoothstep(-.05,.3,l));
  lit+=c*shaded(n,sun)*.3*lent(r);
  lit*=1.-.12*low_;
  // Grains glitter towards the sun, and nowhere else.
  float into=max(dot(way.xz,key.xz)/max(length(way.xz)*length(key.xz),.001),0.);
  if(close_>0.&&into>.1){
    vec3 h=halfway(way), g=normalize(turn-.5+mm*.35);
    lit+=glow*14.*pow(max(dot(g,h),0.),60.)*(1.-smoothstep(.1,.36,length(grain.xyz)))*smoothstep(.1,.7,into)*sun*close_;
  }
  lit+=glow*sun*soak*pow(max(dot(n,halfway(way)),0.),50.)*.6;
  lit+=lamped(c,P,n)+lamplight(c,P,n);
  color=vec4(packed(lit),SOLID);
}`

/** A ball out of twenty triangles, each cut into four; near by each of those into four again. The coarse one after the fine one. */
function balls(): { points: Float32Array; list: Uint16Array; spans: readonly (readonly [from: number, n: number])[] } {
  const g = (1 + Math.sqrt(5)) / 2, list: number[] = [], spans: (readonly [number, number])[] = []
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((p) => { const l = Math.hypot(...p); return p.map((v) => v / l) })
  const points = corners.flat(), between = new Map<string, number>(), mid = (a: number, b: number): number => {
    const id = a < b ? `${a},${b}` : `${b},${a}`, was = between.get(id)
    if (was !== undefined) return was
    const p = [0, 1, 2].map((k) => points[a * 3 + k]! + points[b * 3 + k]!), l = Math.hypot(...p), n = points.length / 3
    points.push(...p.map((v) => v / l))
    between.set(id, n)
    return n
  }
  const cut = (a: number, b: number, c: number, deep: number): void => {
    if (!deep) return void list.push(a, b, c)
    const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)]
    for (const [p, q, r] of [[a, x, z], [x, b, y], [z, y, c], [x, y, z]] as const) cut(p, q, r, deep - 1)
  }
  for (const deep of [2, 1]) {
    const from = list.length
    for (const [a, b, c] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const) cut(a, b, c, deep)
    spans.push([from, list.length - from])
  }
  return { points: new Float32Array(points), list: new Uint16Array(list), spans }
}

export function snowed(gl: GL) {
  let made: { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; flown: WebGLBuffer; spans: ReturnType<typeof balls>['spans'] } | null = null
  const dark = pass(gl, SNOWED_VERTEX, NOTHING), goes = pass(gl, SNOWED_VERTEX, GOES, ['GOES'])
  /** How many there are in this picture, and the tick; the tick of the one before. */
  let many = 0, tick = 0, last = -1, known = false
  function make(): NonNullable<typeof made> {
    const { points, list, spans } = balls(), vao = gl.createVertexArray()!, buffers = [0, 1, 2].map(() => gl.createBuffer()!), [at, ix, flown] = buffers as [WebGLBuffer, WebGLBuffer, WebGLBuffer]
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, at)
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, flown)
    gl.bufferData(gl.ARRAY_BUFFER, LUMP.each * LUMP.most * 4, gl.DYNAMIC_DRAW)
    for (const i of [0, 1, 2]) {
      gl.enableVertexAttribArray(i + 1)
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, LUMP.each * 4, i * 16)
      gl.vertexAttribDivisor(i + 1, 1)
    }
    gl.bindVertexArray(null)
    return { vao, buffers, flown, spans }
  }
  function some(p: Pass, which: 0 | 1, cost: Counted): void {
    made ??= make()
    const [from, n] = made.spans[which]!
    gl.uniform1f(p.at('now'), tick)
    // (In a picture for nobody there is a triangle of it.)
    if (!many) return token(gl, made.vao)
    gl.bindVertexArray(made.vao)
    gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2, many)
    gl.bindVertexArray(null)
    cost.triangles += (n / 3) * many
    cost.calls++
  }
  return {
    dark, goes,
    /** What there is at this tick. */
    follow(s: State): void {
      const row = thrownOf(s)?.lumps
      many = row && row.till > s.tick ? Math.min(row.n, row.most) : 0
      tick = s.tick
      if (!many) return
      made ??= make()
      gl.bindBuffer(gl.ARRAY_BUFFER, made.flown)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, row!.data)
    },
    shadow(vp: Float32Array, cost: Counted): void {
      if (!many && !forNobody(gl)) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      some(dark, 1, cost)
    },
    draw(p: Pass, begin: (p: Pass) => void, cost: Counted & { level: number }): void {
      if (!many && !forNobody(gl)) return
      begin(p)
      some(p, cost.level ? 1 : 0, cost)
    },
    /** How far all of it has gone since the picture before (goes.ts). */
    went(begin: Begin, cost: Counted): void {
      if ((!known || !many) && !forNobody(gl)) return
      begin(goes, [0.06, 0.06])
      gl.uniform1f(goes.at('then'), last)
      some(goes, 1, cost)
    },
    /** This picture is drawn: the next one will ask how it was. */
    remembers(): void { [last, known] = [tick, many > 0] },
    dispose(): void {
      dark.dispose()
      goes.dispose()
      if (!made) return
      for (const b of made.buffers) gl.deleteBuffer(b)
      gl.deleteVertexArray(made.vao)
      made = null
    },
  }
}
