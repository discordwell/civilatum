// Grass that stands up: small fans of blades round the eye, on whatever is grass. Nobody keeps a list of them: each comes
// from its place on the map alone, so it is always the same one there.
import { floorNo } from '../solid/floors'
import type { Land, V3 } from '../types'
import { COVER_DEEP } from './cover'
import type { View } from './eye'
import type { GL, Pass } from './gpu'
import { AIR, MOST_PLACES } from './light'
import { HEM_PLACE } from './hem'
import { BLOTS } from './marks'
import { FINER } from './paintwork'
import type { Counted } from './still'
import { COMMON } from './shade'
import { TREAD } from './tread'
import { WIND } from './wind'

/**
 * They stand in rings round the eye, each wider apart and broader in the blade than the one before, so that none is thinner than a pixel and nowhere it ends with an edge.
 * `apart`: metres from one to the next; `from`, `to`: metres from the eye between which a ring grows; `blades` of each, `bent` in how many pieces; `broad` and `tall` times the
 * usual; `least`: the quality from which on it is there.
 */
interface Ring { apart: number; from: number; to: number; blades: number; bent: 1 | 2; broad: number; tall: number; least: number }
const RINGS: readonly Ring[] = [
  { apart: 0.235, from: 0, to: 11, blades: 5, bent: 2, broad: 1, tall: 1, least: 2 },
  { apart: 0.42, from: 9.5, to: 30, blades: 5, bent: 1, broad: 1.9, tall: 1.05, least: 2 },
  { apart: 0.95, from: 26, to: 68, blades: 5, bent: 1, broad: 4.2, tall: 1.15, least: 2 },
  { apart: 0.36, from: 0, to: 14, blades: 5, bent: 1, broad: 1.7, tall: 1.05, least: 0 },
  { apart: 0.75, from: 12, to: 36, blades: 5, bent: 1, broad: 3.4, tall: 1.1, least: 0 },
]
const FLOWERS: Ring = { apart: 1, from: 0, to: 38, blades: 1, bent: 1, broad: 1, tall: 1, least: 1 }
/** Metres before the eye round which the ground is asked whether anything grows there, and how far. */
const REACH = 26

/** What the gentle wind does to a lawn: waves of it run over the land. How far it lays a blade over, and which way. */
export const BREEZE = `
vec2 breeze(vec2 p){
  float a=textureLod(marks,vec3(p/47.-time*vec2(.021,.013)*keyWind.w,${BLOTS}.),0.).r, b=textureLod(marks,vec3(p/19.-time*vec2(.047,.03)*keyWind.w,${BLOTS}.),0.).r;
  return vec2(.84,.54)*(.12+.95*smoothstep(.45,.85,a*.62+b*.45))*keyWind.w;
}`

export const TUFT_VERTEX = `
${AIR}
#ifdef HEM
${HEM_PLACE}
#else
layout(location=0) in vec4 blade; // from side to side, up, which one, and for a flower which part of it
uniform vec2 corner;
uniform int across;
#endif
uniform mat4 vp;
uniform vec4 ring;    // metres apart, from, to
uniform vec2 shape;   // how broad and how tall
uniform highp sampler2D heights;
uniform sampler2D floors, bed, places;
uniform highp sampler2D cover;
uniform vec4 covered; // its middle, half a side, the lowest height it knows
out vec3 P;
out vec4 C;
out vec3 N;
${COMMON}
${WIND}
${BREEZE}
${TREAD}
#ifdef HEM
/** One of those that lie along an edge (hem.ts): a piece that has broken off, or a few blades that lean over it. */
void edging(){
  // The edge does not run where the paint has it, but as nothing grows along a ruler (soil.ts).
  vec2 rough=lies.xy/${FINER}.*lay.y-lay.x;
  vec2 bent=(vec2(textureLod(marks,vec3(rough/17.,${BLOTS}.),0.).r,textureLod(marks,vec3(rough/71.,${BLOTS}.),0.).b)-.5)*1.1;
  vec2 g=(lies.xy-bent)/${FINER}., at=g*lay.y-lay.x;
  float d=length(at-whence(eye).xz), r=lies.w, size=1.-smoothstep(20.,30.,d);
  if(size<=0.||texelFetch(places,ivec2(floor(g)),0).g>.5||before(vec3(at.x,0.,at.y))<0.) return;
  int whose=int(texelFetch(places,ivec2(floor(g+.5)),0).r*255.+.5);
  if(whose<${MOST_PLACES}) size*=smoothstep(0.,1.6,finished(vec3(at.x,0.,at.y),spots[whose]));
  vec4 b=textureLod(bed,(g+.5)/lay.z,0.);
  vec3 up=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  if(size<.02||up.y<.75) return;
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,min(i+ivec2(1,0),m),0).r,u.x),
    mix(texelFetch(heights,min(i+ivec2(0,1),m),0).r,texelFetch(heights,min(i+ivec2(1,1),m),0).r,u.x),u.y)+swell(at);
  if(cutMany.x>.5&&cutaway(whither(vec3(at.x,y,at.y)),true)) return;
  vec2 from=at-foot.xz;
  float near_=(1.-smoothstep(.65,1.25,length(from)/lay.w))*foot.w, turn=r*39.;
  if(blades){
    // Towards what they hang over, each a little its own way.
    float k=fract(r*7.3+shape_.z*.37), a=lies.z+3.1416+(k-.5)*2.6, tall=(.2+.3*fract(r*5.1+shape_.z*.61))*size, h=shape_.y;
    vec2 to=vec2(cos(a),sin(a)), side=vec2(-to.y,to.x), sway=breeze(at)+windHere(at)*.16;
    vec2 over=(to*(.35+.75*fract(k*9.7))+sway*.6)*tall*h*h+side*shape_.x*(.011+.006*r)*(1.+d*.05)*(1.-h*h*.7);
    over+=from/max(length(from),.2)*near_*tall*h;
    P=vec3(at.x+(fract(turn)-.5)*.16+over.x,y-.02+tall*h*(1.-.35*h)*(1.-.8*near_),at.y+(fract(turn*1.7)-.5)*.16+over.y);
    N=normalize(up+vec3(to.x,0.,to.y)*.5*h+vec3(side.x,0.,side.y)*shape_.x*.35);
    vec3 dry=vec3(1.,.87,.57)*(.86+.3*k), c=dye.g>dye.r*1.02?mix(lawn(dye.rgb,.5),dry,step(.72,k)):dry;
    C=vec4(c*mix(vec3(.68),vec3(1.15,1.12,1.),h),h);
  }else{
    // No two alike: broader, flatter, turned; he pushes them aside.
    float large=(.034+.1*r*r)*size;
    vec3 q=shape_*vec3(1.+.45*fract(turn),.7+.5*fract(turn*3.1),.75+.4*fract(turn*1.9));
    q.xz+=.22*vec2(sin(shape_.z*3.+turn),cos(shape_.x*3.+turn*2.));
    float c=cos(turn), s=sin(turn);
    vec3 n=normalize(vec3(shape_.x,shape_.y*1.1+.35,shape_.z));
    P=vec3(at.x,y-.012,at.y)+vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)*large+vec3(from.x,0.,from.y)/max(length(from),.2)*near_*.3;
    N=normalize(vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c)+(up-vec3(0.,1.,0.)));
    vec3 grey=mix(vec3(dot(dye.rgb,GREY3)),dye.rgb,dye.b>dye.r?.25:.85);
    C=vec4((dye.b>dye.r?grey*vec3(2.,1.86,1.72):grey*1.16)*(.86+.4*fract(turn*2.3))*mix(.66,1.,smoothstep(-.1,.45,shape_.y)),0.);
  }
  P=whither(P); N=turnedBy(N);
  gl_Position=vp*vec4(P,1.);
}
#endif
vec4 roll(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  P=vec3(0.); C=vec4(0.); N=vec3(0.,1.,0.);
#ifdef HEM
  edging();
  return;
#else
  vec2 cell=corner+vec2(gl_InstanceID%across,gl_InstanceID/across);
  vec4 r=roll(cell+ring.x*91.);
  vec2 at=(cell+.5+(r.xy-.5)*.95)*ring.x;
  float d=length(at-whence(eye).xz);
  if(d<ring.y*.8||d>ring.z) return;
  vec2 g=(at+lay.x)/lay.y;
  if(min(g.x,g.y)<0.||max(g.x,g.y)>lay.z-1.) return;
  vec4 f=texelFetch(floors,ivec2(floor(g*${FINER}.+.5)),0);
  if(floor(f.a*255.+.5)!=1.) return;
  vec3 big=textureLod(marks,vec3(at/71.,${BLOTS}.),0.).rgb, mid=textureLod(marks,vec3(at/17.,${BLOTS}.),0.).rgb;
  float thick=smoothstep(.3,.66,mid.g*.6+big.b*.4);
#ifdef FLOWER
  // They keep to themselves: a patch of one kind here, another there, and wide green between.
  float patch_=smoothstep(.56,.72,big.g*.5+mid.b*.5);
  if(r.z>.06+.9*patch_) return;
  float size=.8+.6*r.w;
#else
  if(r.z>.55+.45*thick) return;
  float size=(.17+.2*thick+.2*r.w*r.w+.18*thick*r.w)*shape.y;
#endif
  size*=smoothstep(ring.y*.8,ring.y+.01,d)*(1.-smoothstep(ring.z*.72,ring.z,d));
  if(size<.02) return;
  vec4 b=textureLod(bed,(g+.5)/lay.z,0.);
  N=vec3(b.x,sqrt(max(1.-b.x*b.x-b.y*b.y,.01)),b.y);
  // On a steep bank too, shorter, down to where the bare rock begins (soil.ts): the hill behind the title had a smooth yellow patch as large as a house (2026-12-31).
  size*=smoothstep(.57,.72,N.y);
  if(size<.02) return;
  if(texelFetch(places,ivec2(floor(g)),0).g>.5) return;
  if(before(vec3(at.x,0.,at.y))<0.) return;
  int whose=int(texelFetch(places,ivec2(floor(g+.5)),0).r*255.+.5);
  if(whose<${MOST_PLACES}){
    float ahead=finished(vec3(at.x,0.,at.y),spots[whose]);
    if(ahead<=0.) return;
    size*=smoothstep(0.,1.6,ahead)*(1.+.9*exp(-ahead*.5)*sin(ahead*1.1));
  }
#if AS_TOY
  size*=.6;
#endif
  float tone=smoothstep(.38,.62,big.r+.16*(mid.r-.5));
#if AS_TOY
  tone=squares(at);
#endif
  vec3 c=lawn(f.rgb,tone);
  ivec2 i=ivec2(floor(g)), m=ivec2(int(lay.z)-1);
  vec2 u=g-vec2(i);
  float y=mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,min(i+ivec2(1,0),m),0).r,u.x),
    mix(texelFetch(heights,min(i+ivec2(0,1),m),0).r,texelFetch(heights,min(i+ivec2(1,1),m),0).r,u.x),u.y);
  if(cutMany.x>.5&&cutaway(whither(vec3(at.x,y,at.y)),true)) return;
  y+=swell(at);
  // Not through what lies on it.
  vec2 v=(at-covered.xy)/covered.z*.5+.5, w=vec2(.16,-.1)/covered.z;
  if(max(abs(v.x-.5),abs(v.y-.5))<.49){
    float lowest=min(textureLod(cover,v,0.).r,min(textureLod(cover,v+w,0.).r,textureLod(cover,v-w,0.).r))*${COVER_DEEP}.+covered.w;
    if(lowest<y+min(size,.8)*1.15) return;
  }
  float turn=r.x*6.283+blade.z*2.4;
  vec2 side=vec2(cos(turn),sin(turn));
  // It lies down where he rolls, and where he has been it is still getting up. What is as tall as a flower does before the round of his wheel is over it.
  vec2 from=at-foot.xz;
#ifdef FLOWER
  const vec2 GIVES=vec2(.8,1.45);
#else
  const vec2 GIVES=vec2(.35,1.25);
#endif
  float near_=1.-smoothstep(GIVES.x,GIVES.y,length(from)/lay.w), press=max(near_*foot.w,.9*trodden(at,GRASS_UP));
  vec2 blown=windHere(at), sway=breeze(at)+vec2(sin(time*2.6+at.x*1.3+blade.z),cos(time*2.1+at.y*1.1+blade.z*2.))*.05*keyWind.w;
  sway+=blown*.16;
  float flat_=min(length(sway),1.);
#ifdef FLOWER
  float tall=(.34+.22*r.w)*min(size,1.1), up=blade.y;
  int part=int(blade.w+.5);
  vec2 over=(sway*.55+vec2(r.y-.5,r.x-.5)*.35)*tall*up*up;
  over+=from/max(length(from),.2)*near_*foot.w*tall*.8*up;
  vec3 stand=vec3(at.x+over.x,y-.02+tall*up*(1.-.7*press),at.y+over.y);
  // The head looks up, and a little to the sun.
  vec3 to=normalize(vec3(key.x*.45+(r.y-.5)*.5,1.,key.z*.45+(r.z-.5)*.5)), ax=normalize(cross(to,vec3(.3,.1,1.))), ay=cross(ax,to);
  float broad=(.085+.05*r.w)*min(size,1.1)*(1.+smoothstep(12.,40.,d)*1.1);
  vec3 tint_=big.r<.46?vec3(1.,.96,.9):mid.r<.5?vec3(1.,.77,.13):big.b<.5?vec3(1.,.42,.55):vec3(.62,.5,.96);
  if(part==0){ P=stand+vec3(side.x,0.,side.y)*blade.x*.011*(1.+d*.05); c=c*vec3(.75,.9,.6); }
  else {
    // blade.xz: where on the head, for a head of size 1.
    P=stand+(ax*blade.x+ay*blade.z)*broad+to*(part==2?.03:length(vec2(blade.x,blade.z))*.022+.006);
    N=normalize(mix(N,to,.6));
    c=part==2?vec3(1.,.72,.1):tint_*(.82+.22*length(vec2(blade.x,blade.z)));
  }
  C=vec4(c,part==0?.4:1.);
  P=whither(P); N=turnedBy(N);
  gl_Position=vp*vec4(P,1.);
#else
  // A fan of blades that bend outwards and with the wind.
  float k=fract(r.y*7.+blade.z*.37), tall=size*(.62+.55*k), up=blade.y;
  vec2 root=at+vec2(cos(turn*1.7+r.w*9.),sin(turn*1.7+r.w*9.))*ring.x*.6*fract(r.w*5.+blade.z*.61);
  vec2 lean=vec2(-side.y,side.x)*(.22+.5*fract(k*9.7))+sway*.95;
  vec2 over=lean*tall*up*up;
  over+=from/max(length(from),.2)*near_*foot.w*tall*.9*up;
  over+=vec2(cos(tide.z),-sin(tide.z))*.7*press*(1.-near_)*tall*up;
  over+=side*blade.x*.021*shape.x*(.75+.6*r.w)*(1.-up*up*.75);
  P=vec3(root.x+over.x,y-.02+tall*(up-.35*up*up*min(length(lean),1.2))*(1.-.82*press),root.y+over.y);
  N=normalize(N+vec3(lean.x,0.,lean.y)*.55*up+vec3(side.x,0.,side.y)*blade.x*.35);
  // Its foot stands in the shade of all the others; its tip is pale and lets the light through, most where the wind turns it over.
  float deep=mix(.42,.8,smoothstep(8.,45.,d));
  c*=mix(vec3(deep*.9,deep,deep),vec3(1.16,1.1,.9),up)*(.88+.24*k)*(1.+.28*flat_*up);
  C=vec4(c,up);
  P=whither(P); N=turnedBy(N);
  gl_Position=vp*vec4(P,1.);
#endif
#endif
}`

export const TUFT_FRAGMENT = `
${AIR}
in vec3 P;
in vec4 C;
in vec3 N;
out vec4 color;
${COMMON}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec3 n=normalize(N);
  float sun=sunbeam(P+vec3(0.,.08,0.),vec3(0.,1.,0.));
  vec3 c=lin(C.rgb);
  vec4 r=about(P,vec3(0.,1.,0.));
  leafy=smoothstep(.79,.92,C.g/max(C.r,.001));
  vec3 lit=(painted(c,n,sun,r,.5)*besideHisFeet(P,sun)+lamplight(c,P,vec3(0.,1.,0.)))*mix(underHim(P),1.,.2);
  // The light comes through the tips when one looks towards the sun.
  float to=max(dot(way,key),0.);
  lit+=c*glow*vec3(1.05,1.,.55)*(.1+1.25*to*to*to)*C.a*C.a*sun;
  lit+=(c*.5+.02)*shade*C.a*C.a*.5*r.a;
  lit=green(lit,sun);
  lit=marked(rung(beamed(lit,c,P,vec3(0.,1.,0.)),P),P);
  color=vec4(packed(hazy(lit,far,way,P.y)),SOLID);
}`

/** They stand round a point some way before the eye. */
export function middle(eye: V3, ahead: V3): [x: number, z: number] {
  const l = Math.hypot(ahead[0], ahead[2]) || 1
  return [eye[0] + (ahead[0] / l) * REACH * 0.8, eye[2] + (ahead[2] / l) * REACH * 0.8]
}

/** Whether anything grows in a piece of the map (ground.ts). */
export type Lawn = (x0: number, z0: number, x1: number, z1: number) => boolean
/** Rows and columns of them, from the one at (x0, z0) on. */
export interface Field { x0: number; z0: number; wide: number; deep: number }
/** Metres from one to the next, and from the eye between which they stand. */
export type Reach = Pick<Ring, 'apart' | 'from' | 'to'>
/** Those that can be in the picture: the box round the piece of the ground one sees; and to where its two edges run, unless one looks straight down. */
function field({ at, ahead, right, up, wide, high }: View, { apart, to: last }: Reach): Field & { edges?: readonly [ax: number, az: number, bx: number, bz: number] } {
  const cell = (v: number): number => Math.floor(v / apart)
  // Through the lower corners of the picture one sees furthest to the sides.
  const rays = [-1, 1].map((k) => [0, 2].map((a) => ahead[a]! + right[a]! * wide * k - up[a]! * high))
  const long = rays.map(([x, z]) => Math.hypot(x!, z!))
  const [[ax, az], [bx, bz]] = rays.map(([x, z], i) => [x! / (long[i]! || 1), z! / (long[i]! || 1)]) as [[number, number], [number, number]]
  if (Math.min(...long) < 0.3 || ax * bx + az * bz < -0.6) {
    // Looking down there are no sides.
    const many = Math.ceil((Math.min(last, 40) * 2) / apart)
    return { x0: cell(at[0]) - (many >> 1), z0: cell(at[2]) - (many >> 1), wide: many, deep: many }
  }
  let [x0, x1, z0, z1] = [0, 0, 0, 0]
  for (let i = 0; i <= 6; i++) {
    const [x, z] = [ax + ((bx - ax) * i) / 6, az + ((bz - az) * i) / 6]
    const l = last / Math.hypot(x, z)
    ;[x0, x1, z0, z1] = [Math.min(x0, x * l), Math.max(x1, x * l), Math.min(z0, z * l), Math.max(z1, z * l)]
  }
  const [i0, i1, j0, j1] = [cell(at[0] + x0 - 1.5), cell(at[0] + x1 + 1.5), cell(at[2] + z0 - 1.5), cell(at[2] + z1 + 1.5)]
  return { x0: i0, z0: j0, wide: i1 - i0 + 1, deep: j1 - j0 + 1, edges: [ax, az, bx, bz] }
}
/** That box is cut into so many to a side, for mostly it lies askew and half of it is beside the picture. */
const TILES = 9
export function* tiles(view: View, ring: Reach, many = TILES): Generator<Field> {
  const { edges, ...all } = field(view, ring)
  if (!edges) return yield all
  const [ax, az, bx, bz] = edges, turn = Math.sign(ax * bz - az * bx), spare = 1.2
  const step = Math.ceil(Math.max(all.wide, all.deep) / many)
  for (let j = 0; j < all.deep; j += step) for (let i = 0; i < all.wide; i += step) {
    const one: Field = { x0: all.x0 + i, z0: all.z0 + j, wide: Math.min(step, all.wide - i), deep: Math.min(step, all.deep - j) }
    const [x0, z0] = [one.x0 * ring.apart - view.at[0], one.z0 * ring.apart - view.at[2]], [x1, z1] = [x0 + one.wide * ring.apart, z0 + one.deep * ring.apart]
    const four = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const
    if (four.every(([x, z]) => turn * (ax * z - az * x) < -spare) || four.every(([x, z]) => turn * (x * bz - z * bx) < -spare)) continue
    if (Math.hypot(Math.max(x0, 0, -x1), Math.max(z0, 0, -z1)) > ring.to || four.every(([x, z]) => Math.hypot(x, z) < ring.from * 0.8)) continue
    yield one
  }
}

const GRASS = floorNo('grass')
/** Whether any of them can stand there: on the mountain, the plate and the beach there is no grass far and wide. */
export function grows({ half, side, cell, floor }: Land, x: number, z: number): boolean {
  const on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  for (let j = on(z - REACH); j <= on(z + REACH); j += 2) for (let i = on(x - REACH); i <= on(x + REACH); i += 2) if (floor[j * side + i] === GRASS) return true
  return false
}

export function tufts(gl: GL) {
  /** Corners of four numbers each, as one shape that is drawn many times. */
  const shape = (corners: readonly number[]) => {
    const vao = gl.createVertexArray()!, vbo = gl.createBuffer()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.bindVertexArray(null)
    return { vao, vbo, n: corners.length / 4 }
  }
  const fan = (blades: number, bent: 1 | 2) => shape(Array.from({ length: blades }, (_, i) => bent === 1 ? [-1, 0, i, 0, 1, 0, i, 0, 0, 1, i, 0]
    : [-1, 0, i, 0, 1, 0, i, 0, 0.92, 0.5, i, 0, -1, 0, i, 0, 0.92, 0.5, i, 0, -0.92, 0.5, i, 0, -0.92, 0.5, i, 0, 0.92, 0.5, i, 0, 0, 1, i, 0]).flat())
  const fans = { 1: fan(5, 1), 2: fan(5, 2) }
  // A stem, five petals, and the yellow in the middle.
  const round = (k: number, r: number): [number, number] => [Math.cos((k / 5) * Math.PI * 2) * r, Math.sin((k / 5) * Math.PI * 2) * r]
  const petals = Array.from({ length: 5 }, (_, k) => {
    const [a, b, c, d] = [round(k, 0.12), round(k - 0.36, 0.86), round(k, 1.12), round(k + 0.36, 0.86)]
    return [a, b, c, a, c, d].flatMap(([x, z]) => [x, 1, z, 1])
  }).flat()
  const heart = [0, 1, 2, 3].flatMap((k) => [[0, 0], round(k * 1.25, 0.33), round((k + 1) * 1.25, 0.33)].flatMap(([x, z]) => [x!, 1, z!, 2]))
  const flower = shape([-1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, ...petals, ...heart])
  const draw = (p: Pass, view: View, ring: Ring, what: typeof flower, lawn: Lawn, cost: Counted) => {
    gl.uniform4f(p.at('ring'), ring.apart, ring.from, ring.to, 0)
    gl.uniform2f(p.at('shape'), ring.broad, ring.tall)
    gl.bindVertexArray(what.vao)
    // What lies side by side in a row is drawn as one.
    let row: Field | null = null
    const flush = (): void => {
      if (!row) return
      const { x0, z0, wide, deep } = row
      gl.uniform2f(p.at('corner'), x0, z0)
      p.int('across', wide)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, what.n, wide * deep)
      cost.triangles += (what.n / 3) * wide * deep
      cost.calls++
      row = null
    }
    for (const one of tiles(view, ring)) {
      const { x0, z0, wide, deep } = one
      // The ground is asked a step of its paint further, and each of them stands anywhere in its square.
      if (!lawn(x0 * ring.apart - 1, z0 * ring.apart - 1, (x0 + wide) * ring.apart + 1, (z0 + deep) * ring.apart + 1)) continue
      const was = row as Field | null
      if (was && was.z0 === z0 && was.deep === deep && was.x0 + was.wide === x0) was.wide += wide
      else {
        flush()
        row = { x0, z0, wide, deep }
      }
    }
    flush()
  }
  return {
    /** Before the eye. The pass is in use, with what it asks of the land bound. */
    draw(p: Pass, view: View, fine: number, lawn: Lawn, cost: Counted) {
      for (const r of RINGS) if (fine > 1 ? r.least === 2 : r.least <= fine) draw(p, view, r, fans[r.bent], lawn, cost)
    },
    flowers(p: Pass, view: View, lawn: Lawn, cost: Counted) { draw(p, view, FLOWERS, flower, lawn, cost) },
    dispose() {
      for (const { vao, vbo } of [fans[1], fans[2], flower]) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(vbo)
      }
    },
  }
}
