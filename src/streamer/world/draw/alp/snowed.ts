// Snow on his cheese (hero/snowed.ts says what lies where), and the lumps that have come off it and lie about (fx/alp/sheds.ts): packed in lobes, dented by whatever it has rolled over, with a soft lip that lies over the cheese.
//
// It is one net, bent into its shape on the card in the wheel's own frame: so its grain and its dents go round with it. Until 2027-01-01 it was a smooth tube with a layer painted blue every foot of it, and from every side a
// plastic tyre with ribbons on it (two art directors); its grain had stood still while it turned.
import { dice } from '../../../deadwatch/ending/mesh'
import { T } from '../../../roll/tuning'
import { groundIn } from '../../hero/rolls'
import { OF, ROUND, snowOn, type Coat } from '../../hero/snowed'
import { leanOf } from '../../ride/body'
import { thrownOf } from '../../fx/alp'
import { G, LUMP } from '../../fx/alp/thrown'
import type { State } from '../../types'
import { GOES, type Begin } from '../goes'
import { bindTexture, grid, openTexture, pass, type GL, type Pass } from '../gpu'
import { AIR } from '../light'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { NOTHING } from '../surface'
import { SHADED } from './coat'
import { CELLS, EMBOSSED, GRAINS } from './high'

/** What is drawn: the coat, the arch over the gap as one sees it from inside, the dark under its lip, the lumps. */
const WHAT = { coat: 0, arch: 1, under: 2, lump: 3 } as const
const f = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`)

export const SNOWED_VERTEX = `
${AIR}
layout(location=0) in vec3 at;    // of the coat: round the wheel 0 to 1, and from the edge on his left (-1) over the middle of the tread (0) to the one on his right; of a lump: a direction
layout(location=1) in vec4 from;  // a lump: where it came off, and in which tick
layout(location=2) in vec4 fast;  // how fast, and how many seconds until it is down
layout(location=3) in vec4 own;   // how large, its own number, how many seconds there is any of it, how flat it is
uniform mat4 vp, wheel;
uniform vec4 floor_;   // the ground in the wheel's numbers: how high a point is over it
uniform float now;     // the tick
uniform int what_;
uniform sampler2D coat;
out vec3 P,N,Q,M;
out vec4 H;            // metres from its edge, how thick it is, how wet, how deep in a hollow
#ifdef GOES
uniform mat4 wheel0;
uniform float then;
out vec3 now_,then_;
#endif
float num(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
/** Hills in space, -1 to 1. */
float hills(vec3 p){
  vec3 i=floor(p), u=p-i;
  u=u*u*(3.-2.*u);
  return 2.*mix(mix(mix(num(i),num(i+vec3(1.,0.,0.)),u.x),mix(num(i+vec3(0.,1.,0.)),num(i+vec3(1.,1.,0.)),u.x),u.y),mix(mix(num(i+vec3(0.,0.,1.)),num(i+vec3(1.,0.,1.)),u.x),mix(num(i+vec3(0.,1.,1.)),num(i+vec3(1.,1.,1.)),u.x),u.y),u.z)-1.;
}
vec4 laid(float a){ return texture(coat,vec2(a/6.2831853+${f(0.5 / ROUND)},.5)); }
/** None there, and none beside it: a corner that hangs together with one that is there must not be thrown out of the picture, or a pane of snow stands in the air between the two. */
bool none(float a){ return max(max(laid(a).x,max(laid(a+${f(2 * Math.PI / ROUND)}).x,laid(a-${f(2 * Math.PI / ROUND)}).x)),max(laid(a+${f(4 * Math.PI / ROUND)}).x,laid(a-${f(4 * Math.PI / ROUND)}).x))<.004; }
/** His cheese, which it lies on: how far out its side stands, and how far its tread; the wax round the edge stands a little over both. */
float sideAt(float r){ return mix(.487,.516,smoothstep(.85,.9,r)); }
float treadAt(float z){ return mix(.997,1.013,smoothstep(.31,.345,z)); }
// Across it one goes along his side, over its own shoulder, and along half of the tread: so many metres each.
float shoulder(float t){ return .14+.85*t; }
float begins(float e,float t){ return e>0.?.5-e:.5+shoulder(t)*min(-e*12.5,1.)+max(-e-.08,0.)*1.19; }
/** A point of the coat, which way out is there, and how far from its edge it is. */
float sunk=0.; // how deep in one of its hollows the last point asked for lies, 0 to 1
vec3 coatAt(float a,float v,vec4 s,out vec3 out_,out float d){
  float t=s.x, k=v<0.?-1.:1., over=shoulder(t), from_=begins(v<0.?s.y:s.z,t), at_=mix(from_,1.+over,pow(1.-abs(v),1.5));
  d=at_-from_;
  // Its edge is as round as it is thick.
  float side=.05+.15*min(t,.4)+.24*smoothstep(.3,1.2,t), wide=.03+.5*min(t,.3), m=1.-min(d/wide,1.), lip=sqrt(max(1.-m*m,0.));
  vec2 b, o;
  if(at_<.5){ b=vec2(.5+at_,sideAt(.5+at_)); o=vec2(0.,side); }
  else if(at_<.5+over){ float w=(at_-.5)/over*1.5708; b=vec2(1.,.505); float k_=mix(.62,.9,smoothstep(.25,1.,t)); o=vec2(t*pow(sin(w),k_),side*pow(max(cos(w),0.),k_)); }
  else{ float z=.5-(at_-.5-over); b=vec2(treadAt(z),z); o=vec2(t,0.); }
  vec2 n=o/max(length(o),1e-4), q=b+o*lip;
  vec3 r_=vec3(sin(a),-cos(a),0.), p=r_*q.x+vec3(0.,0.,k*q.y);
  out_=r_*n.x+vec3(0.,0.,k*n.y);
  // Packed in lobes, and dented.
  float much=min(.11,.34*min(length(o),t))*lip;
  float large=hills(p*1.25+2.)+.5*hills(p*2.6+7.);
  p+=out_*.16*smoothstep(.25,1.,t)*lip*large;
  // (Where it has thinned out to nothing it goes under what it lies on.)
  p-=out_*.03*(1.-smoothstep(.0,.03,t));
  float small=.7*hills(p*1.9+5.)+.45*hills(p*4.3)+.2*hills(p*9.1);
  p+=out_*much*small;
  sunk=clamp(-.75*large*smoothstep(.25,1.,t)-.6*small,0.,1.);
  return p;
}
/** From inside the gap: what hangs over it. */
vec3 archAt(vec2 g,out float t){
  float a=g.x*${f(T.wedge + 0.03)}, z=g.y;
  vec4 s=laid(a);
  t=s.x;
  float r=1.-mix(s.y,s.z,z*.5+.5)-(1.-z*z)*(.07+.06*hills(vec3(a*3.,z*2.1,1.7)));
  return vec3(sin(a),-cos(a),0.)*max(r,.3)+vec3(0.,0.,z*.5);
}
vec3 lumpAt(vec3 d){
  float o=own.y*91.;
  vec3 q=d*(1.+.34*hills(d*1.4+o)+.2*hills(d*3.1-o)+.09*hills(d*7.3+o));
  // It has broken out of something: here and there it has a flat side.
  for(int i=0;i<2;i++){ vec3 w=normalize(vec3(num(vec3(o,float(i),1.)),num(vec3(o,float(i),2.)),num(vec3(o,float(i),3.)))-.5+1e-3); q-=w*max(dot(q,w)-.6,0.)*.65; }
  return q*vec3(1.2,own.w,1.);
}
mat3 turned_(vec3 w,float a){ float c=cos(a), s=sin(a), k=1.-c; return mat3(c+w.x*w.x*k,w.x*w.y*k+w.z*s,w.x*w.z*k-w.y*s,w.x*w.y*k-w.z*s,c+w.y*w.y*k,w.y*w.z*k+w.x*s,w.x*w.z*k+w.y*s,w.y*w.z*k-w.x*s,c+w.z*w.z*k); }
/** Where a lump is at such a tick, and how it lies. It flies, falls, slides on a little, and is flatter and less as it thaws. */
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
  N=M=vec3(0.,1.,0.);
  if(what_==${WHAT.lump}){
    mat3 lies;
    float size;
    vec3 p=flown(now,lies,size), d=normalize(at), u=normalize(cross(d,vec3(.31,.9,.17))), w=cross(d,u), q=lumpAt(d);
    M=cross(lumpAt(normalize(d+u*.12))-q,lumpAt(normalize(d+w*.12))-q);
    if(dot(M,d)<0.) M=-M;
    M=normalize(M+1e-6);
    N=lies*M;
    Q=q*own.x+own.y*37.;
    P=p+lies*q*size;
    H=vec4(9.,own.x,1.-clamp((own.z-max(now-from.w,0.)/60.)/5.,0.,1.),0.);
    gl_Position=now<from.w||size<.01?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
#ifdef GOES
    mat3 lay0;
    float size0;
    vec3 p0=flown(then,lay0,size0), was_=p0+lay0*q*size0;
    now_=P-eye; then_=was_-eye;
#endif
    return;
  }
  float a=at.x*6.2831853, d=0., t;
  vec3 q, out_;
  if(what_==${WHAT.arch}){
    vec2 g=at.xy, e=vec2(g.x<0.?.05:-.05,g.y<0.?.05:-.05);
    float no_;
    q=archAt(g,t);
    M=cross(archAt(g+vec2(e.x,0.),no_)-q,archAt(g+vec2(0.,e.y),no_)-q);
    out_=vec3(-q.xy,0.);
    d=.1+(1.-abs(g.y))*.3;
    H=vec4(d,t,laid(g.x*.6).w,0.);
  }else{
    vec4 s=laid(a);
    t=s.x;
    if(what_==${WHAT.under}){
      // A strip on the cheese, from under the lip a hand's breadth inwards.
      float k=at.y<0.?-1.:1., x=abs(at.y), from_=begins(k<0.?s.y:s.z,t)+.02-.17*x, over=shoulder(t);
      vec2 b=from_<.5?vec2(.5+from_,sideAt(.5+from_)+.004):from_<.5+over?vec2(1.016,.5):vec2(treadAt(1.-(from_-over))+.004,1.-(from_-over));
      q=vec3(sin(a)*b.x,-cos(a)*b.x,k*b.y);
      H=vec4(x,t,s.w,0.);
      out_=vec3(0.,0.,k);
    }else{
      vec3 no_;
      float nod_, v=at.y, e=abs(v)>.06?-.03*sign(v):.03;
      q=coatAt(a,v,s,out_,d);
      float sunk_=sunk;
      M=cross(coatAt(a+.03,v,laid(a+.03),no_,nod_)-q,coatAt(a,v+e,s,no_,nod_)-q);
      H=vec4(d,t,s.w,sunk_);
    }
  }
  if(dot(M,out_)<0.) M=-M;
  M/=max(length(M),1e-7);
  Q=q;
  P=(wheel*vec4(q,1.)).xyz;
  // Where it stands on the ground it is pressed flat.
  float high=dot(floor_.xyz,q)+floor_.w, least=.05;
  if(what_==${WHAT.coat}&&high<least) P+=normalize(floor_.xyz*inverse(mat3(wheel)))*(least*exp(max(high,-1.)/least-1.)-high);
  N=mat3(wheel)*M;
  gl_Position=t<.004&&none(what_==${WHAT.arch}?at.x*${f(T.wedge + 0.03)}:a)?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
#ifdef GOES
  now_=P-eye; then_=(wheel0*vec4(q,1.)).xyz-eye;
#endif
}`

export const SNOWED_FRAGMENT = `
${AIR}
${COMMON}
${SHADED}
${CELLS}
${EMBOSSED}
${GRAINS}
in vec3 P,N,Q,M;
in vec4 H;
uniform mat4 wheel;
uniform int what_;
out vec4 color;
void main(){
  vec3 way=P-eye, m=M/max(length(M),1e-6), flat_=N/max(length(N),1e-6);
  float far=length(way);
  way/=max(far,.001);
  if(what_==${WHAT.under}){
    if(abs(atan(Q.x,-Q.y))<${f(T.wedge)}) discard;
    float k=1.-H.x;
    color=vec4(vec3(1.-.62*k*k*smoothstep(0.,.07,H.y)),1.);
    return;
  }
  bool lump=what_==${WHAT.lump};
  if(!lump&&H.y<.008) discard;
  vec3 p=Q+3.7;
  float close_=1.-smoothstep(9.,26.,far), near_=1.-smoothstep(30.,70.,far);
  vec3 wide=allRound(p/2.9,m), mid=allRound(p/.97,m), small=mix(allRound(p/.41,m),allRound(p.zxy/.29+.4,m.zxy),.5);
  // Dents as large as a thumb, crumbs here and there, and grain beside grain.
  cellsAt(p*2.3+.3*waves_(p*.7),p*6.7+1.1*waves_(p*3.1),p*26.,close_>0.?3:near_>0.?2:1,8);
  vec4 cup=cells_[0], crumb=cells_[1], grain=cells_[2];
  vec3 who=whose_[0], lump_=whose_[1], turn=whose_[2], mm=m;
  float dent=smoothstep(-.05,.3,cup.w)*smoothstep(.3,.8,who.x), low_=(1.-smoothstep(.05,.6,length(cup.xyz)))*dent, some=smoothstep(.55,.95,lump_.x);
  mm+=(cup.xyz-m*dot(cup.xyz,m))*1.15*dent*near_;
  mm-=(crumb.xyz-m*dot(crumb.xyz,m))*.9*some*(1.-smoothstep(.3,.55,length(crumb.xyz)))*near_;
  vec3 lean=.9*(turn-.5)-.7*grain.xyz;
  mm+=(lean-m*dot(lean,m))*.34*close_;
  mm=normalize(mm);
  // (A lump has turned since it was part of the wheel: what its grain does to its light is taken over as it is.)
  vec3 n=lump?normalize(flat_+(mm-m)*.8):normalize(mat3(wheel)*mm);
  float rough=.055*(wide.g-.5)+.07*(mid.r-.5)+near_*.05*(small.r-.5);
  n=embossed(n,P,rough*(lump?.5:1.));
  // White on its crests; in its hollows it has more of the sky, and of itself.
  float deep_=clamp(1.15*H.w+.6*low_+1.9*(.5-mid.r)*near_+1.1*(.47-small.r)*near_,0.,1.);
  vec3 c=vec3(.72,.715,.705)*mix(vec3(1.1,1.085,1.06),vec3(.6,.68,.82),deep_);
  c*=1.+near_*some*.1*(.3-length(crumb.xyz))+close_*(.17*(turn.y-.5)-.1*dot(grain.xyz,grain.xyz));
  // It has rolled over a path: earth, and here and there a needle; a blade of grass seldom.
  float round_=length(crumb.xyz), dirty=smoothstep(.5,.7,wide.g*.6+mid.r*.4);
  c=mix(c,vec3(.2,.145,.1)*(.6+.8*lump_.y),near_*.8*step(lump_.z,.006+.07*dirty)*(1.-smoothstep(.1,.22,round_+.12*(small.g-.5))));
  vec3 x=-cup.xyz-(who-.5)*.3, line_=normalize(cross(m,who-.5)+vec3(1e-4));
  x-=m*dot(x,m);
  float along=dot(x,line_), off=length(x-line_*along), blade=step(.975,who.z), hair=mix(.013,.034*(1.-abs(along)/.6),blade);
  c=mix(c,mix(vec3(.13,.07,.035),vec3(.2,.24,.07),blade),near_*(1.-smoothstep(hair*.7,hair+.01,off))*step(abs(along),mix(.26,.55,blade))*(step(who.z,.06)+blade));
  // Where it thaws it is grey and wet, first at its edge, and one sees a little through it.
  float soak=clamp(H.z*(.3+1.1*(1.-smoothstep(.02,.2,H.x))+1.2*(mid.g-.45)),0.,1.);
  c=mix(c,c*vec3(.6,.66,.7),soak);
  float sun=sunbeam(P,flat_), l=dot(n,key);
  vec4 r=about(P,flat_);
  // (Under its own lip, and in the gap.)
  float in_=lump?1.:mix(.58,1.,smoothstep(0.,.1,H.x));
  if(what_==${WHAT.arch}) in_*=.72;
  vec3 lit=painted(c,n,sun,r,.25);
  // The light goes a little way into it and comes out blue; and where the sun is not there is only the sky.
  lit+=c*glow*vec3(.75,.85,1.08)*.08;
  lit=mix(lit,lit*vec3(.77,.94,1.18),1.-sun*smoothstep(-.05,.3,l));
  lit+=c*shaded(n,sun)*.3*lent(r);
  lit*=in_*(1.-.16*low_)*(1.-.3*H.w);
  // Against the sun its thin edge is alight.
  float into=max(dot(way,key),0.);
  lit+=c*glow*vec3(.85,.95,1.)*sunbeam(P+key*.25,key)*pow(into,3.)*exp(-H.x*9.)*.7;
  // Grains glitter towards the sun, and nowhere else.
  into=max(dot(way.xz,key.xz)/max(length(way.xz)*length(key.xz),.001),0.);
  if(close_>0.&&into>.1){
    vec3 h=halfway(way), g=normalize(turn-.5+mm*.35);
    lit+=glow*14.*pow(max(dot(lump?g:normalize(mat3(wheel)*g),h),0.),60.)*(1.-smoothstep(.1,.36,length(grain.xyz)))*smoothstep(.1,.7,into)*sun*close_;
  }
  lit+=glow*sun*soak*pow(max(dot(n,halfway(way)),0.),50.)*.5;
  lit+=lamped(c,P,n)+lamplight(c,P,n);
  // (Only the last finger's breadth: as far in as a hand it was cling film.)
  float there=lump||what_==${WHAT.arch}?1.:1.-soak*(1.-smoothstep(.0,.03+.05*mid.r,H.x))*.65;
  color=vec4(packed(lit)*there,lump?SOLID:there);
}`

/** How finely it is laid out: round the wheel, and from each edge to the middle; the arch; a lump. In shadows, and where he is small, every second of them does. */
const NET = { across: 20, arch: [14, 8], ball: 2 } as const

/** A net of quads, \`w\` by \`h\` points beginning at \`first\`; every \`step\`th of them. */
function quads(first: number, w: number, h: number, step = 1): number[] {
  const out: number[] = []
  for (let j = 0; j + step < h; j += step) for (let i = 0; i + step < w; i += step) {
    const [a, b, c, d] = [first + j * w + i, first + j * w + i + step, first + (j + step) * w + i, first + (j + step) * w + i + step]
    out.push(a, b, c, c, b, d)
  }
  return out
}
function net(): { points: Float32Array; list: Uint16Array; spans: Record<'coat' | 'coarse' | 'arch' | 'under' | 'lump', readonly [from: number, n: number]> } {
  const points: number[] = [], list: number[] = [], spans = {} as ReturnType<typeof net>['spans'], { across, arch: [aw, ah] } = NET
  const adds = (name: keyof typeof spans, them: readonly number[]): void => { spans[name] = [list.length, them.length]; list.push(...them) }
  for (let j = -across; j <= across; j++) for (let i = 0; i <= ROUND; i++) points.push(i / ROUND, j / across, 0)
  adds('coat', quads(0, ROUND + 1, 2 * across + 1))
  adds('coarse', quads(0, ROUND + 1, 2 * across + 1, 2))
  let first = points.length / 3
  for (let j = 0; j <= ah; j++) for (let i = 0; i <= aw; i++) points.push((i / aw) * 2 - 1, (j / ah) * 2 - 1, 0)
  adds('arch', quads(first, aw + 1, ah + 1))
  first = points.length / 3
  const sides: number[] = []
  for (const k of [-1, 1]) {
    const from = points.length / 3
    for (const x of [0.001, 0.35, 1]) for (let i = 0; i <= ROUND; i++) points.push(i / ROUND, k * x, 0)
    sides.push(...quads(from, ROUND + 1, 3))
  }
  adds('under', sides)
  // A ball out of twenty triangles, each cut into four, and again.
  const g = (1 + Math.sqrt(5)) / 2, ball: number[] = []
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((p) => { const l = Math.hypot(...p); return p.map((v) => v / l) })
  first = points.length / 3
  for (const p of corners) points.push(...p)
  const between = new Map<string, number>(), mid = (a: number, b: number): number => {
    const id = a < b ? `${a},${b}` : `${b},${a}`, was = between.get(id)
    if (was !== undefined) return was
    const p = [0, 1, 2].map((k) => points[a * 3 + k]! + points[b * 3 + k]!), l = Math.hypot(...p), n = points.length / 3
    points.push(...p.map((v) => v / l))
    between.set(id, n)
    return n
  }
  const cut = (a: number, b: number, c: number, deep: number): void => {
    if (!deep) return void ball.push(a, b, c)
    const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)]
    for (const [p, q, r] of [[a, x, z], [x, b, y], [z, y, c], [x, y, z]] as const) cut(p, q, r, deep - 1)
  }
  for (const [a, b, c] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const) cut(first + a, first + b, first + c, NET.ball)
  adds('lump', ball)
  return { points: new Float32Array(points), list: new Uint16Array(list), spans }
}

export function snowed(gl: GL) {
  let made: { vao: WebGLVertexArrayObject; lumps: WebGLVertexArrayObject; buffers: WebGLBuffer[]; flown: WebGLBuffer; laid: WebGLTexture; spans: ReturnType<typeof net>['spans'] } | null = null
  const dark = pass(gl, SNOWED_VERTEX, NOTHING), goes = pass(gl, SNOWED_VERTEX, GOES, ['GOES'])
  /** What there is in this picture: the coat, the frame of his cheese, now and in the picture before, the ground in its numbers; how many lumps, and the tick. */
  let coat: Coat | null = null, lumps = 0, tick = 0, last = -1, ground: readonly number[] = [0, 0, 0, 9], known = false
  const wheel = new Float32Array(16), before = new Float32Array(16)
  function make(): NonNullable<typeof made> {
    const { points, list, spans } = net(), buffers = [0, 1, 2].map(() => gl.createBuffer()!), [at, ix, flown] = buffers as [WebGLBuffer, WebGLBuffer, WebGLBuffer]
    const [vao, them] = [0, 1].map((of_) => {
      const v = gl.createVertexArray()!
      gl.bindVertexArray(v)
      gl.bindBuffer(gl.ARRAY_BUFFER, at)
      if (!of_) gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix)
      if (!of_) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW)
      else {
        gl.bindBuffer(gl.ARRAY_BUFFER, flown)
        gl.bufferData(gl.ARRAY_BUFFER, LUMP.each * LUMP.most * 4, gl.DYNAMIC_DRAW)
        for (const i of [0, 1, 2]) {
          gl.enableVertexAttribArray(i + 1)
          gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, LUMP.each * 4, i * 16)
          gl.vertexAttribDivisor(i + 1, 1)
        }
      }
      gl.bindVertexArray(null)
      return v
    }) as [WebGLVertexArrayObject, WebGLVertexArrayObject]
    const laid = grid(gl, 'rgba16f', ROUND, 1, new Float32Array(ROUND * OF), true)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    return { vao, lumps: them, buffers, flown, laid, spans }
  }
  function some(p: Pass, what: keyof typeof WHAT, span: readonly [number, number], cost: Counted): void {
    p.int('what_', WHAT[what])
    const many = what === 'lump' ? lumps : 1
    gl.bindVertexArray(what === 'lump' ? made!.lumps : made!.vao)
    if (what === 'lump') gl.drawElementsInstanced(gl.TRIANGLES, span[1], gl.UNSIGNED_SHORT, span[0] * 2, many)
    else gl.drawElements(gl.TRIANGLES, span[1], gl.UNSIGNED_SHORT, span[0] * 2)
    cost.triangles += (span[1] / 3) * many
    cost.calls++
  }
  /** Tells a program where all of it is. */
  function told(p: Pass): void {
    gl.uniformMatrix4fv(p.at('wheel'), false, wheel)
    gl.uniform4f(p.at('floor_'), ...(ground as [number, number, number, number]))
    gl.uniform1f(p.at('now'), tick)
    bindTexture(gl, 9, made!.laid)
    p.int('coat', 9)
  }
  return {
    dark, goes,
    /** What there is at this tick. \`cheese\`: the frame of his own, as it is drawn. */
    follow(s: State, cheese: Float32Array | null): void {
      coat = cheese && snowOn(s)
      const row = thrownOf(s)?.lumps, flies = !!row && row.till > s.tick
      lumps = flies ? Math.min(row.n, row.most) : 0
      tick = s.tick
      if (!coat && !lumps) return
      made ??= make()
      if (flies) {
        gl.bindBuffer(gl.ARRAY_BUFFER, made.flown)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, row.data)
      }
      if (!coat || !cheese || s.ride.kind !== 'wheel') return
      // (The fourth numbers of a frame are used for other things: skin.ts.)
      for (let i = 0; i < 16; i++) wheel[i] = i % 4 === 3 ? +(i === 15) : cheese[i]!
      const axis = (k: number) => [wheel[k]!, wheel[k + 1]!, wheel[k + 2]!] as const, { at, up, air } = s.ride
      // Leaning it stands on an edge, and that is no flat place to press anything against.
      ground = air || Math.abs(leanOf(s.ride)) > 0.5 ? [0, 0, 0, 9] : groundIn({ o: axis(12), x: axis(0), y: axis(4), z: axis(8) }, at, up)
      openTexture(gl, made.laid)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ROUND, 1, gl.RGBA, gl.FLOAT, coat.data)
    },
    shadow(vp: Float32Array, cost: Counted): void {
      if (!made || (!coat && !lumps)) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      told(dark)
      if (coat) for (const what of ['coarse', 'arch'] as const) some(dark, what === 'coarse' ? 'coat' : what, made.spans[what], cost)
      if (lumps) some(dark, 'lump', made.spans.lump, cost)
      gl.bindVertexArray(null)
    },
    /** On his cheese, which is there already. */
    draw(p: Pass, begin: (p: Pass) => void, cost: Counted): void {
      if (!made || (!coat && !lumps)) return
      begin(p)
      told(p)
      if (lumps) some(p, 'lump', made.spans.lump, cost)
      if (coat) {
        gl.enable(gl.BLEND)
        // First the dark under its lip, over what is there; the number that says what is him stays as it is.
        gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE)
        gl.depthMask(false)
        some(p, 'under', made.spans.under, cost)
        gl.depthMask(true)
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA)
        some(p, 'arch', made.spans.arch, cost)
        some(p, 'coat', made.spans.coat, cost)
        gl.disable(gl.BLEND)
      }
      gl.bindVertexArray(null)
    },
    /** How far all of it has gone since the picture before (goes.ts). */
    went(begin: Begin, cost: Counted): void {
      if (!made || !known || (!coat && !lumps)) return
      begin(goes, [0.06, 0.06])
      told(goes)
      gl.uniformMatrix4fv(goes.at('wheel0'), false, before)
      gl.uniform1f(goes.at('then'), last)
      if (coat) for (const what of ['coarse', 'arch'] as const) some(goes, what === 'coarse' ? 'coat' : what, made.spans[what], cost)
      if (lumps) some(goes, 'lump', made.spans.lump, cost)
      gl.bindVertexArray(null)
    },
    /** This picture is drawn: the next one will ask how it was. */
    remembers(): void {
      before.set(wheel)
      last = tick
      known = !!coat || lumps > 0
    },
    dispose(): void {
      dark.dispose()
      goes.dispose()
      if (!made) return
      for (const b of made.buffers) gl.deleteBuffer(b)
      for (const v of [made.vao, made.lumps]) gl.deleteVertexArray(v)
      gl.deleteTexture(made.laid)
      made = null
    },
  }
}
