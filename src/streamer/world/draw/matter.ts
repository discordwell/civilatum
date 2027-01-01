// Lays on each thing what it is made of (relief.ts): a slope for the light to catch, lighter and darker places, duller and shinier ones, and over all of it the marks of use.
import { STUFF } from '../types'
import { layerOf, RELIEFS, type Relief } from './relief'

/** Which tile a material has; how strong its slopes, its light and dark, its shine and the marks of use on it are; and whether it runs along each piece (grain) or lies on the
 * world as one sheet. */
const MATTERS: Partial<Record<keyof typeof STUFF, readonly [tile: Relief, bump: number, tone: number, shine: number, wear: number, along: boolean]>> = {
  matt: ['plastic', 0.6, 0.5, 0.5, 1, false], gloss: ['plastic', 1, 1, 1, 1, false], studs: ['plastic', 1, 1, 1, 1, false],
  card: ['card', 1, 1, 1, 1, true], folder: ['folder', 1, 1, 1, 1, false], paper: ['paper', 1, 1, 1, 0.6, false], crumple: ['crumple', 1, 1, 1, 0, false],
  wood: ['wood', 1, 1, 1, 0.7, true], tape: ['tape', 1, 1, 1, 0, true], metal: ['metal', 1, 1, 1, 1, true], cloth: ['cloth', 1, 1, 1, 0.4, false],
  rubber: ['rubber', 1, 1, 1, 0, false],
  sand: ['sand', 1, 1, 1, 0, false], road: ['road', 1, 1, 1, 0.5, false], stone: ['stone', 1, 1, 1, 0.3, false],
}
const COUNT = Math.max(...Object.values(STUFF)) + 1
const rows = [...Array(COUNT).keys()].map((n) => MATTERS[(Object.entries(STUFF).find(([, k]) => k === n)?.[0] ?? 'flat') as keyof typeof STUFF])
const vec4s = (name: string, of: (row: NonNullable<(typeof rows)[number]>) => number[]) =>
  `const vec4 ${name}[${COUNT}]=vec4[${COUNT}](${rows.map((r) => `vec4(${(r ? of(r) : [-1, 0, 0, 0]).map((v) => v.toFixed(4)).join()})`).join()});`

/** Tiles that are not chosen by the material alone. */
const float = (n: number) => n.toFixed(4)
const tile = (name: Relief) => `vec3(${layerOf(name)}.,${float(RELIEFS[name][0])},${float(RELIEFS[name][1])})`

/**
 * `on` is where on its quad the point lies: metres along and across, and how long and wide that is (0: no quad); `own` is the quad's number, 0 to 1. The same call works for the
 * land, with neither.
 */
export const MATTER = `
uniform sampler2DArray relief;
${vec4s('LAID', ([t, bump, , , , along]) => [layerOf(t), RELIEFS[t][0], bump * RELIEFS[t][1], +along])}
${vec4s('SHOWN', ([, , tone, shine, wear]) => [tone, shine, wear, 0])}
const vec3 WEAR=${tile('wear')}, FLUTE=${tile('flute')}, END=${tile('end')};
/** Turns n by a slope that is given along q. */
vec3 tilted(vec3 n, vec2 slope, vec2 qx, vec2 qy, vec3 px, vec3 py){
  // Where the pattern jumps from one side of a thing to the next there is no slope.
  if(dot(qx,qx)+dot(qy,qy)>9.*(dot(px,px)+dot(py,py))) return n;
  vec3 a=cross(py,n), b=cross(n,px);
  float det=dot(px,a);
  vec3 g=sign(det)*(dot(slope,qx)*a+dot(slope,qy)*b);
  vec3 m=abs(det)*n-g;
  float l=length(m);
  return l>1e-12?m/l:n;
}
void matter(float K, vec2 flat_, vec4 on, float own, vec3 p, float far, inout vec3 n, inout vec3 c, inout vec4 how){
  int k=int(K+.5);
  vec4 T=k<${COUNT}?LAID[k]:vec4(-1.,1.,0.,0.);
  bool along=T.w>.5&&on.z>0.;
  vec2 q=along?on.xy+own*vec2(37.3,17.7):flat_;
  // Before anybody may leave: neighbours have to be asked by all four points or by none.
  vec2 qx=dFdx(q), qy=dFdy(q), fx=dFdx(flat_), fy=dFdy(flat_);
  vec3 px=dFdx(p), py=dFdy(p);
  if(T.x<0.) return;
  vec4 S=SHOWN[k];
  vec3 use=T.xyz;
  // The cut edge of a sheet, and the end of a plank; less than nothing is an edge that is rounded.
  bool cut=K==CARD&&on.z>0.&&on.w>.02&&on.w<.45&&on.z>2.*on.w, end=K==WOOD&&on.z>0.&&on.w>.02&&on.z<.9, rim=on.w<0.&&(K==CARD||K==WOOD);
  // The coloured, rubberised skin of a case takes a broader shine and shows its grain.
  if(K==RUBBER&&max(c.r,max(c.g,c.b))>.48&&max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))>.24){
    how.xy=vec2(.34,32.);
    use.y*=1.8;
    use.z*=1.2;
    S.x*=.72;
  }
  if(K==WOOD&&c.b>c.r*1.4){
    // Under enamel only the strongest grain shows through.
    S.x*=.44;
    use.z*=.48;
    how.xy=vec2(.35,34.);
    end=false;
  }
  if(cut) { float s=FLUTE.y/on.w; use=FLUTE; q=on.xy*vec2(1.,s); qx*=vec2(1.,s); qy*=vec2(1.,s); }
  if(end) { use=END; use.z*=1.; }
  vec4 t=textureGrad(relief,vec3(q/use.y,use.x),qx*exp2(again.w)/use.y,qy*exp2(again.w)/use.y);
  if(K==CRUMPLE){
    // Blue graph paper, the columns of a discarded circular and unruled brown wrapping paper.
    if(c.b>c.g&&c.b>c.r+.09){
      float x=abs(fract(q.x*2.+.16*t.b)-.5);
      t.a-=.26*(1.-smoothstep(.01,.035+length(qx)+length(qy),x))*(1.-smoothstep(6.,25.,far));
    }else if(c.r>c.b+.16||c.g>c.r+.18) t.a=.5;
    else if(c.r<.79){
      vec2 block=fract(q*vec2(1.35,8.)+.23*t.rg);
      float print_=smoothstep(.18,.3,block.x)*(1.-smoothstep(.79,.87,block.x))*(1.-smoothstep(.18,.4,block.y));
      t.b-=.115*print_*(1.-smoothstep(5.,21.,far));
      t.a=.5;
    }
  }
  vec2 slope=(t.rg*2.-1.)*use.z;
  n=tilted(n,slope,qx,qy,px,py);
  float light=(t.b*2.-1.)*S.x, shine=(t.a*2.-1.)*S.y;
#ifndef LIVE
  if(film.y>1.5&&S.z>0.&&far<70.&&!cut){
    vec4 w=textureGrad(relief,vec3(flat_/WEAR.y,WEAR.x),fx*exp2(again.w)/WEAR.y,fy*exp2(again.w)/WEAR.y);
    n=tilted(n,(w.rg*2.-1.)*WEAR.z*S.z,fx,fy,px,py);
    light+=(w.b*2.-1.)*S.z;
    shine+=(w.a*2.-1.)*S.z;
  }
#endif
  // Each piece is a little different from its neighbour, and does not lie quite like it.
  if(on.z>0.&&on.w>.3&&K!=FOLDER&&K!=PAPER){
    vec3 r=fract(own*vec3(7.13,31.7,113.3));
    n=normalize(n+(r-.5)*.035);
    light+=(fract(own*53.7)-.5)*(K==WOOD&&c.r>c.b?.24:.06);
  }
  if(rim) c=mix(c,vec3(1.,.9,.74)*(.35+.65*max(c.r,max(c.g,c.b))),K==CARD?.55:.3);
  c*=max(1.+light,0.);
  how.x*=max(1.+shine,0.);
  // A scuff cuts the glint. Widening it would put a pale patch beside the reflection.
  how.y*=exp2((K==GLOSS?max(shine,0.):shine)*1.5);
}
`
