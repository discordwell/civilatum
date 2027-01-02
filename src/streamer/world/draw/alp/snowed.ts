// Snow on his cheese (hero/snowed.ts says what lies where), the pieces of it that have broken off, and the grains that go with them (fx/alp/sheds.ts): a few broad lobes, dented by whatever he has rolled over, with a soft lip where one hangs over the side.
//
// It is one net, bent into its shape on the card in the wheel's own frame: so its grain and its dents go round with it, and a piece that comes off is the very one that was there and fits into the place it has left.
// Nothing of it is ever thrown away point by point (no `discard`): where there is none its corners lie under the cheese, or are not drawn.
import { dice } from '../../../deadwatch/ending/mesh'
import { T } from '../../../roll/tuning'
import { groundIn } from '../../hero/rolls'
import { LIES, OF, ROUND, snowOn, type Coat } from '../../hero/snowed'
import { thrownOf } from '../../fx/alp'
import { CHUNKS, chunkAt, G, LUMP, type Chunk } from '../../fx/alp/thrown'
import type { State } from '../../types'
import { GOES, type Begin } from '../goes'
import { bindTexture, grid, openTexture, pass, type GL, type Pass } from '../gpu'
import { AIR } from '../light'
import { COMMON } from '../shade'
import type { Counted } from '../still'
import { NOTHING } from '../surface'
import { SHADED } from './coat'
import { CELLS, EMBOSSED, GRAINS, WHITED } from './high'

/** What is drawn: the coat; of a piece that has come off the side that lay on the cheese; the shade under its lip; the wet rind where a piece has gone; the grains; and what has stuck in it. */
const WHAT = { coat: 0, back: 1, under: 2, film: 3, lump: 4, stuck: 5 } as const
/** What he has rolled over and what has stuck in it: round the wheel, where across it (as `at` says), which way it lies, how long it is, and how broad: needles of a spruce, which fall in twos. */
const STUCK = [[2.45, -0.42, 2.3, 0.2, 0.016], [2.45, -0.42, 2.62, 0.18, 0.016], [3.9, 0.36, -0.7, 0.19, 0.016], [3.9, 0.36, -1.05, 0.2, 0.016], [4.75, -0.12, 1.2, 0.21, 0.016], [4.75, -0.12, 0.9, 0.17, 0.016]] as const
const f = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`), ROWS = 1 + CHUNKS

export const SNOWED_VERTEX = `
${AIR}
layout(location=0) in vec3 at;    // of the coat: round the wheel 0 to 1, and from the edge on his left (-1) over the middle of the tread (0) to the one on his right; of a grain: a direction; of what has stuck in it: along it, across it, and which one
layout(location=1) in vec4 from;  // a grain: where it came off, and in which tick
layout(location=2) in vec4 fast;  // how fast, and how many seconds until it is down
layout(location=3) in vec4 own;   // how large, its own number, how many seconds there is any of it, how flat it is
uniform mat4 vp, wheel;
uniform vec4 floor_;   // the ground in the wheel's numbers: how high a point is over it
uniform float now;     // the tick
uniform vec2 ends_;    // between which two places round the wheel all of it lies
uniform vec2 row_;     // in which row of \`coat\` it stands what this is like, and how much of it there still is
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
vec4 laid(float a){ vec4 s=texture(coat,vec2(a/6.2831853+${f(0.5 / ROUND)},row_.x)); s.x*=row_.y; return s; }
/** What ends somewhere round the wheel does not end in a straight line across it: all of it lies so many radians earlier or later there. (It is the net that is bent. Where the end ran through it from corner to corner it had teeth.) */
float torn(float v){ return .045*sin(v*3.9+1.)+.018*sin(v*9.1+2.5); }
/** His cheese, which it lies on, \`x\` metres along it: from its axle over its side to its edge (1.), and on over half of the tread: how far out it is there, and how far to the side; the wax round the edge stands a little over both. And which way is out. */
vec4 rind(float x){
  float r=min(x,1.), z=1.5-max(x,1.);
  return x<1.?vec4(r,mix(.487,.516,smoothstep(.85,.9,r)),0.,1.):vec4(mix(.997,1.013,smoothstep(.31,.345,z)),z,1.,0.);
}
// Across the coat one goes along his side, over its own shoulder, and along half of the tread: so many metres each. \`begins\`: where its edge is.
float shoulder(float t){ return .1+.85*t; }
float begins(float e,float t){ return e>0.?1.-e:1.+shoulder(t)*min(-e*12.5,1.)+max(-e-.08,0.)*1.19; }
float sunk=0.; // how deep in one of its hollows the last point asked for lies, 0 to 1
/** A point of the coat, which way out is there, and how far from its edge it is. \`back\`: of the side that lies on the cheese. */
vec3 coatAt(float a,float v,vec4 s,bool back,out vec3 out_,out float d){
  float t=s.x, k=v<0.?-1.:1., over=shoulder(t), from_=begins(v<0.?s.y:s.z,t), at_=mix(from_,1.5+over,pow(1.-abs(v),1.5));
  d=at_-from_;
  // Its edge is as round as it is thick.
  float there_=smoothstep(0.,.03,t), side=(.03+.2*t)*there_+.001, wide=.04+.8*t, thick_=max(t,.001), m=1.-min(d/wide,1.), lip=sqrt(max(1.-m*m,0.));
  vec2 b, o;
  if(at_<1.){ b=rind(at_).xy; o=vec2(0.,side); }
  else if(at_<1.+over){ float w=(at_-1.)/over*1.5708; b=vec2(1.,.505); o=vec2(thick_*pow(sin(w),.62),side*pow(max(cos(w),0.),.62)); }
  else{ b=rind(at_-over).xy; o=vec2(thick_,0.); }
  vec2 n=o/max(length(o),1e-4), q=b+(back?vec2(0.):o*lip);
  a-=torn(v);
  vec3 r_=vec3(sin(a),-cos(a),0.), p=r_*q.x+vec3(0.,0.,k*q.y);
  out_=r_*n.x+vec3(0.,0.,k*n.y);
  if(back){ out_=-out_; return p; }
  // Packed in lobes as broad as his feet are apart, and here and there the dent of a stone.
  vec2 h=hills(p,mat3(1.9,4.3,2.,5.,1.7,1.,1.,.5,0.),1,2);
  p+=out_*min(.3*length(o),.05)*lip*(h.x+.5*h.y);
  // (Where there is none it lies under the rind.)
  p-=out_*.04*(1.-there_);
  sunk=clamp(-.7*h.x-.5*h.y,0.,1.);
  return p;
}
vec3 lumpAt(vec3 d){
  float o=own.y*91.;
  return d*(1.+hills(d,mat3(1.4,3.1,7.3,o,o*1.7,o*.3,.3,.14,0.),2,2).x)*vec3(1.15,own.w,1.);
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
  bool lump=what_==${WHAT.lump}, under=what_==${WHAT.under}, film=what_==${WHAT.film}, stuck=what_==${WHAT.stuck};
  const vec4 STUCK[${STUCK.length}]=vec4[${STUCK.length}](${STUCK.map((b) => `vec4(${b.slice(0, 4).map(f).join()})`).join()});
  const float BROAD[${STUCK.length}]=float[${STUCK.length}](${STUCK.map((b) => f(b[4])).join()});
  int nth=stuck?int(at.z+.5):0;
  vec4 own_=STUCK[nth];
  float a=stuck?own_.x:clamp(at.x*6.2831853,ends_.x,ends_.y), over_=stuck?own_.y:at.y, d=0., t=1., sunk_=0., size=0.;
  vec4 s=laid(a);
  vec3 q, out_, dir=normalize(lump?at:vec3(1.)), u_=normalize(cross(dir,vec3(.31,.9,.17))), w_=cross(dir,u_), three[3]=vec3[3](vec3(0.),vec3(0.),vec3(0.));
  if(under||film){
    // A strip on the cheese: from under the lip a hand's breadth inwards; or all that a piece has lain on.
    t=s.x;
    float k=at.y<0.?-1.:1., x=abs(at.y), e=k<0.?s.y:s.z;
    a-=torn(under?k:at.y);
    float from_=under?begins(e,t)+.02-.13*x:mix(1.5,1.-e,x);
    // (Where the edge lies on the tread the shoulder has to come off again.)
    vec4 b=rind(under&&from_>1.?max(from_-shoulder(t),1.):from_);
    three[0]=vec3(sin(a)*b.x,-cos(a)*b.x,k*b.y)+vec3(sin(a)*b.z,-cos(a)*b.z,k*b.w)*.005;
    three[1]=three[0]+vec3(1.,0.,0.); three[2]=three[0]+vec3(0.,1.,0.);
    out_=vec3(sin(a)*b.z,-cos(a)*b.z,k*b.w);
    d=x;
  }else{
    // Here, and a little to each of two sides: that is which way it looks.
    int many=min(what_+3,3);
    for(int i=0;i<many;i++){
      vec3 o_;
      float d_=0.;
      if(lump){ three[i]=lumpAt(normalize(dir+(i==1?u_:i==2?w_:vec3(0.))*.12)); o_=dir; }
      else{ float a_=i==1?a+.03:a, v=i==2?over_+(abs(over_)>.06?-.03*sign(over_):.03):over_; three[i]=coatAt(a_,v,i==0?s:laid(a_),what_==${WHAT.back},o_,d_); }
      if(i==0){ out_=o_; d=d_; t=lump?1.:s.x; sunk_=lump?0.:sunk; }
    }
  }
  q=three[0];
  M=under||film?out_:cross(three[1]-q,three[2]-q);
  if(dot(M,out_)<0.) M=-M;
  M/=max(length(M),1e-7);
  if(stuck){
    // One end of it is in the snow up to its middle; the other rises.
    vec3 x=normalize(three[1]-q), to=x*cos(own_.z)+cross(M,x)*sin(own_.z);
    float l=at.x, rise=max(l-.35,0.), broad=BROAD[nth];
    q+=(to*(l-.3)+cross(M,to)*(at.y*broad/own_.w*(1.-pow(l,2.4))+.14*l*l))*own_.w+M*(-.006+.6*own_.w*rise*rise+.3*broad*(1.-abs(at.y)));
    M=normalize(M-to*rise+cross(M,to)*at.y*.5);
    d=l; sunk_=broad;
  }
  if(lump){
    mat3 lies;
    vec3 p=flown(now,lies,size);
    N=lies*M;
    Q=q*own.x+own.y*37.;
    P=p+lies*q*size;
    H=vec4(9.,own.x,1.-clamp((own.z-max(now-from.w,0.)/60.)/5.,0.,1.),0.);
    gl_Position=now<from.w||size<.004?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
#ifdef GOES
    mat3 lay0;
    float size0;
    vec3 p0=flown(then,lay0,size0);
    now_=P-eye; then_=p0+lay0*q*size0-eye;
#endif
    return;
  }
  Q=q;
  P=(wheel*vec4(q,1.)).xyz;
  H=vec4(d,t,s.w,sunk_);
  // Where it stands on the ground it is pressed flat.
  float high=dot(floor_.xyz,q)+floor_.w, least=.03;
  if(what_<=${WHAT.back}&&high<least) P+=normalize(floor_.xyz*inverse(mat3(wheel)))*(least*exp(max(high,-1.)/least-1.)-high);
  N=mat3(wheel)*M;
  gl_Position=stuck&&t<.07?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
#ifdef GOES
  now_=P-eye; then_=(wheel0*vec4(q,1.)).xyz-eye;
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
in vec4 H;
uniform mat4 wheel;
uniform int what_;
uniform float his_;    // it is on him: 1, or lies somewhere
out vec4 color;
void main(){
  vec3 way=P-eye, m=M/max(length(M),1e-6), flat_=N/max(length(N),1e-6);
  float far=length(way);
  way/=max(far,.001);
  flamesAt(P);
  // These two are laid over what is there: how much of that one still sees, and what shines on it.
  if(what_==${WHAT.under}){
    float k=1.-H.x;
    color=vec4(vec3(.0,.008,.03)*k*k,1.-.55*k*k*smoothstep(0.,.06,H.y));
    return;
  }
  if(what_==${WHAT.film}){
    vec3 b=allRound(Q/.83,m);
    // It dries from the middle in, and last where the snow has been thickest.
    float wet=smoothstep(.0,.34,H.z-.62*b.g-.2*(1.-H.x))*(1.-smoothstep(.9,1.,H.x))*(1.-smoothstep(.0,.03,H.y));
    color=vec4(glow*sunbeam(P,flat_)*pow(max(dot(normalize(flat_+.16*(b-.5)),halfway(way)),0.),70.)*wet*.07+shade*wet*.02,1.-.34*wet);
    return;
  }
  bool lump=what_==${WHAT.lump};
  float sun=sunbeam(P,flat_);
  vec4 r=about(P,flat_);
  if(what_==${WHAT.stuck}){
    if(dot(flat_,way)>0.) flat_=-flat_;
    vec3 c=mix(vec3(.13,.062,.032),vec3(.2,.105,.055),H.x);
    color=vec4(packed(painted(c,flat_,sun,r,.5)+c*shaded(flat_,sun)*.5*lent(r)+c*glow*vec3(1.1,1.15,.5)*max(-dot(flat_,key),0.)*sun*.1+lamplight(c,P,flat_)),1.-SOLID);
    return;
  }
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
  vec3 n=lump?normalize(flat_+(mm-m)*.8):normalize(mat3(wheel)*mm);
  // Here it has been pressed smooth, and there it is all crumbs.
  float crumbly=mix(.25,1.5,smoothstep(.4,.62,wide.r*.6+mid.b*.4));
  n=embossed(n,P,(.05*(mid.r-.5)+near_*.036*crumbly*(small.r-.5))*(lump?.5:1.));
  float deep_=clamp(.8*H.w+.5*low_+.6*(.5-mid.r)*near_+.9*(.48-small.r)*near_,0.,1.);
  vec3 c=vec3(.84,.825,.8)*mix(vec3(1.),vec3(.8,.84,.9),deep_);
  c*=1.+near_*some*.08*(.3-length(crumb.xyz))+close_*(.22*(turn.y-.5)-.17*dot(grain.xyz,grain.xyz)+.03);
  // It has rolled over a path: a little earth.
  float dirty=smoothstep(.48,.66,wide.g*.6+mid.r*.4);
  c=mix(c,c*vec3(.8,.73,.64),dirty*.75*smoothstep(.35,.6,small.g));
  c=mix(c,vec3(.24,.18,.13)*(.6+.8*lump_.y),near_*.7*step(lump_.z,.006+.1*dirty)*(1.-smoothstep(.08,.2,length(crumb.xyz)+.12*(small.g-.5))));
  // Where it thaws it is grey and wet, first at its edge, and one sees a little through it.
  float soak=max(.34*smoothstep(.55,.72,mid.b*.6+wide.b*.4),clamp(H.z*(.1+.9*(1.-smoothstep(.01,.16,H.x+.2*(small.g-.5)))+.7*(mid.g-.45)),0.,1.));
  if(what_==${WHAT.back}) soak=max(soak,.55);
  c=mix(c,c*vec3(.62,.68,.72),soak);
  float l=dot(n,key);
  vec3 lit=painted(c,n,sun,r,.55);
  lit=whited(lit,c,sun*smoothstep(-.05,.3,l));
  lit+=c*shaded(n,sun)*.3*lent(r);
  lit*=(lump?1.:mix(.84,1.,smoothstep(0.,.05,H.x)))*(1.-.12*low_)*(1.-.16*H.w);
  // Against the sun its thin edge is alight.
  float into=max(dot(way,key),0.);
  lit+=c*glow*vec3(.95,.97,1.)*sunbeam(P+key*.25,key)*pow(into,3.)*exp(-H.x*9.)*.6;
  // Grains glitter towards the sun, and nowhere else.
  into=max(dot(way.xz,key.xz)/max(length(way.xz)*length(key.xz),.001),0.);
  if(close_>0.&&into>.1){
    vec3 h=halfway(way), g=normalize(turn-.5+mm*.35);
    lit+=glow*14.*pow(max(dot(lump?g:normalize(mat3(wheel)*g),h),0.),60.)*(1.-smoothstep(.1,.36,length(grain.xyz)))*smoothstep(.1,.7,into)*sun*close_;
  }
  lit+=glow*sun*soak*pow(max(dot(n,halfway(way)),0.),50.)*.6;
  lit+=lamped(c,P,n)+lamplight(c,P,n);
  color=vec4(packed(lit),his_>.5&&!lump?1.-SOLID:SOLID);
}`

/** How finely it is laid out: from each edge to the middle; a grain. In shadows, and where he is small, every second corner does. */
const NET = { across: 16, ball: 2 } as const
/** From which place round the wheel to which: over the gap there is no net. (Even, for there is one with every second of them.) */
const FROM = 2 * Math.floor(T.wedge / ((4 * Math.PI) / ROUND)), TO = ROUND - FROM

/** A net of quads, `w` points round the wheel by `h` across it, a row of these after the other, beginning at `first`; every `step`th of them. One strip across the wheel after the other, so that some places of it are a piece of the list. */
function quads(first: number, w: number, h: number, step = 1): number[] {
  const out: number[] = []
  for (let i = FROM; i < TO; i += step) for (let j = 0; j + step < h; j += step) {
    const [a, b, c, d] = [first + j * w + i, first + j * w + i + step, first + (j + step) * w + i, first + (j + step) * w + i + step]
    out.push(a, b, c, c, b, d)
  }
  return out
}
type Span = readonly [from: number, n: number]
function net(): { points: Float32Array; list: Uint16Array; spans: Record<'coat' | 'coarse' | 'under' | 'film' | 'stuck' | 'lump', Span> } {
  const points: number[] = [], list: number[] = [], spans = {} as ReturnType<typeof net>['spans'], { across } = NET
  const adds = (name: keyof typeof spans, them: readonly number[]): void => { spans[name] = [list.length, them.length]; list.push(...them) }
  /** So many rows across the wheel, at such places. */
  const round = (rows: readonly number[]): number => { const first = points.length / 3; for (const v of rows) for (let i = 0; i <= ROUND; i++) points.push(i / ROUND, v, 0); return first }
  const coat = round(Array.from({ length: 2 * across + 1 }, (_, j) => j / across - 1))
  adds('coat', quads(coat, ROUND + 1, 2 * across + 1))
  adds('coarse', quads(coat, ROUND + 1, 2 * across + 1, 2))
  adds('under', [-1, 1].flatMap((k) => quads(round([0.001, 0.35, 1].map((x) => k * x)), ROUND + 1, 3)))
  adds('film', quads(round([-1, -0.8, -0.55, -0.01, 0.01, 0.55, 0.8, 1]), ROUND + 1, 8, 2))
  const stuck: number[] = []
  for (const k of STUCK.keys()) {
    const from = points.length / 3
    for (const y of [-1, 0, 1]) for (let i = 0; i <= 6; i++) points.push(i / 6, y, k)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = from + j * 7 + i; stuck.push(a, a + 1, a + 7, a + 7, a + 1, a + 8) }
  }
  adds('stuck', stuck)
  // A ball out of twenty triangles, each cut into four, and again.
  const g = (1 + Math.sqrt(5)) / 2, ball: number[] = []
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((p) => { const l = Math.hypot(...p); return p.map((v) => v / l) })
  const first = points.length / 3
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

interface Lies { chunk: Chunk; frame: Float32Array; left: number; row: number }

export function snowed(gl: GL) {
  let made: { vao: WebGLVertexArrayObject; lumps: WebGLVertexArrayObject; buffers: WebGLBuffer[]; flown: WebGLBuffer; laid: WebGLTexture; spans: ReturnType<typeof net>['spans'] } | null = null
  const dark = pass(gl, SNOWED_VERTEX, NOTHING), goes = pass(gl, SNOWED_VERTEX, GOES, ['GOES'])
  /** What there is in this picture: the coat, and whether there is wet rind; the frame of his cheese, now and in the picture before, the ground in its numbers; the pieces that have come off, each in a row of its own; how many grains, and the tick. */
  let coat: Coat | null = null, wet = false, chunks: readonly Lies[] = [], lumps = 0, tick = 0, last = -1, ground: readonly number[] = [0, 0, 0, 9], known = false
  const wheel = new Float32Array(16), before = new Float32Array(16)
  /** In which row of the picture of them a piece has been written, and where it was in the picture before. */
  const rows: (Chunk | null)[] = Array.from({ length: CHUNKS }, () => null), were = new Map<Chunk, Float32Array>()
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
    const laid = grid(gl, 'rgba16f', ROUND, ROWS, new Float32Array(ROUND * OF * ROWS), true)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    rows.fill(null)
    return { vao, lumps: them, buffers, flown, laid, spans }
  }
  function some(p: Pass, what: keyof typeof WHAT, [from, n]: Span, cost: Counted): void {
    p.int('what_', WHAT[what])
    const many = what === 'lump' ? lumps : 1
    gl.bindVertexArray(what === 'lump' ? made!.lumps : made!.vao)
    if (what === 'lump') gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2, many)
    else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2)
    cost.triangles += (n / 3) * many
    cost.calls++
  }
  /** Tells a program where all of it is. */
  function told(p: Pass): void {
    gl.uniform1f(p.at('now'), tick)
    bindTexture(gl, 9, made!.laid)
    p.int('coat', 9)
    onWheel(p)
  }
  const onWheel = (p: Pass): void => sits(p, wheel, ground, 0, 1, 1)
  /** In which frame it is and over which ground, which row of the picture says what it is like, how much of it there is; whether it is something of his; and from where to where round the wheel it goes. */
  function sits(p: Pass, frame: Float32Array, over: readonly number[], row: number, much: number, his: number, ends: readonly [number, number] = LIES): void {
    gl.uniformMatrix4fv(p.at('wheel'), false, frame)
    gl.uniform4f(p.at('floor_'), ...(over as [number, number, number, number]))
    gl.uniform2f(p.at('row_'), (row + 0.5) / ROWS, much)
    gl.uniform1f(p.at('his_'), his)
    gl.uniform2f(p.at('ends_'), ...ends)
  }
  /** What has come off: both sides of it, for it has one where it lay on the cheese. */
  function pieces(p: Pass, cost: Counted, from: 'coat' | 'coarse', each?: (c: Chunk, frame: Float32Array) => void): void {
    const step = from === 'coarse' ? 2 : 1, strip = (made!.spans[from][1] * step) / (TO - FROM), each_ = (2 * Math.PI) / ROUND
    for (const { chunk, frame, row, left } of chunks) {
      // From the place before its first one to the one after its last.
      const [a, b] = [Math.floor((chunk.from / each_ - 1 - FROM) / step), Math.ceil((chunk.to / each_ + 1 - FROM) / step)].map((v) => Math.max(0, Math.min((TO - FROM) / step, v))) as [number, number], span: Span = [made!.spans[from][0] + a * strip, (b - a) * strip]
      sits(p, frame, [0, 0, 0, 9], row, left, 0, [chunk.from - each_, chunk.to + each_])
      each?.(chunk, frame)
      for (const what of ['coat', 'back'] as const) some(p, what, span, cost)
    }
  }
  const there = (): boolean => !!made && (!!coat || !!lumps || !!chunks.length)
  return {
    dark, goes,
    /** What there is at this tick. `cheese`: the frame of his own, as it is drawn. */
    follow(s: State, cheese: Float32Array | null): void {
      coat = cheese && snowOn(s)
      const thrown = thrownOf(s), row = thrown?.lumps, flies = !!row && row.till > s.tick
      lumps = flies ? Math.min(row.n, row.most) : 0
      tick = s.tick
      const lie = (thrown?.chunks ?? []).flatMap((chunk) => { const at = chunkAt(chunk, tick); return at ? [{ chunk, ...at }] : [] })
      if (!coat && !lumps && !lie.length) return void (chunks = [])
      made ??= make()
      if (flies) {
        gl.bindBuffer(gl.ARRAY_BUFFER, made.flown)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, row.data)
      }
      for (const [i, c] of rows.entries()) if (c && !lie.some((l) => l.chunk === c)) { rows[i] = null; were.delete(c) }
      if (coat || lie.length) openTexture(gl, made.laid)
      const write = (row: number, data: Float32Array): void => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, ROUND, 1, gl.RGBA, gl.FLOAT, data)
      chunks = lie.map((l) => {
        let i = rows.indexOf(l.chunk)
        if (i < 0) { i = rows.indexOf(null); rows[i] = l.chunk; write(1 + i, l.chunk.row) }
        return { ...l, row: 1 + i }
      })
      if (!coat || !cheese || s.ride.kind !== 'wheel') return
      wet = coat.damp.some((d, i) => d > 0 && !coat!.on[i])
      // (The fourth numbers of a frame are used for other things: skin.ts.)
      for (let i = 0; i < 16; i++) wheel[i] = i % 4 === 3 ? +(i === 15) : cheese[i]!
      const axis = (k: number) => [wheel[k]!, wheel[k + 1]!, wheel[k + 2]!] as const, { at, up, air } = s.ride
      ground = air ? [0, 0, 0, 9] : groundIn({ o: axis(12), x: axis(0), y: axis(4), z: axis(8) }, at, up)
      write(0, coat.data)
    },
    shadow(vp: Float32Array, cost: Counted): void {
      if (!there()) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      told(dark)
      if (coat?.snow) some(dark, 'coat', made!.spans.coarse, cost)
      if (lumps) some(dark, 'lump', made!.spans.lump, cost)
      pieces(dark, cost, 'coarse')
      gl.bindVertexArray(null)
    },
    /** On his cheese, which is there already. */
    draw(p: Pass, begin: (p: Pass) => void, cost: Counted & { level: number }): void {
      if (!there()) return
      begin(p)
      told(p)
      if (lumps) some(p, 'lump', made!.spans.lump, cost)
      if (coat) {
        // First what is laid over the cheese, the shade under a lip and the wet: so much of what is there, and a little light more; the number that says what is him stays as it is.
        gl.enable(gl.BLEND)
        gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE)
        gl.depthMask(false)
        if (wet) some(p, 'film', made!.spans.film, cost)
        if (coat.snow) some(p, 'under', made!.spans.under, cost)
        gl.depthMask(true)
        gl.disable(gl.BLEND)
        if (coat.snow) {
          some(p, 'coat', cost.level > 1 ? made!.spans.coarse : made!.spans.coat, cost)
          some(p, 'stuck', made!.spans.stuck, cost)
        }
      }
      pieces(p, cost, cost.level > 0 ? 'coarse' : 'coat')
      gl.bindVertexArray(null)
    },
    /** How far all of it has gone since the picture before (goes.ts). */
    went(begin: Begin, cost: Counted): void {
      if (!known || !there()) return
      begin(goes, [0.06, 0.06])
      told(goes)
      gl.uniformMatrix4fv(goes.at('wheel0'), false, before)
      gl.uniform1f(goes.at('then'), last)
      if (coat?.snow) some(goes, 'coat', made!.spans.coarse, cost)
      if (lumps) some(goes, 'lump', made!.spans.lump, cost)
      // (One that has just come off was on the wheel in the picture before.)
      pieces(goes, cost, 'coarse', (c) => gl.uniformMatrix4fv(goes.at('wheel0'), false, were.get(c) ?? before))
      gl.bindVertexArray(null)
    },
    /** This picture is drawn: the next one will ask how it was. */
    remembers(): void {
      before.set(wheel)
      for (const { chunk, frame } of chunks) were.set(chunk, frame)
      last = tick
      known = !!coat || lumps > 0 || chunks.length > 0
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
