// What the things of the alp look like (alp/stuff.ts): a hundred years of sun and rain. One function for the fragment shader (surface.ts), and only under AS_ALP. Three sizes of detail: weather over all of it, the tile of its
// stuff (tiles.ts), and a finer one near by. How a thing lies, which way its grain runs and where its ends are says `on` (axes.ts); how high over the ground it is, and whether something is over it, the picture from above.
import { ALP, type AlpStuff } from '../../alp/stuff'
import { DOOR, FLOOR, ROOM } from '../../alp/places/yard/stone'
import { TILES, tileNo, YEARS, type Tile } from './tiles'

const n1 = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`)
/** For a shader: 1 where point `p` is in the cellar, and no longer some metres before its door. */
export const cellarAt = (p: string): string =>
  `(step(${n1(ROOM.x0 - 1)},${p}.x)*step(${p}.x,${n1(ROOM.x1 + 1)})*step(${n1(ROOM.z0 - 1)},${p}.z)*(1.-smoothstep(${n1(DOOR.out)},${n1(DOOR.out + 12)},${p}.z))*step(${n1(FLOOR - 1)},${p}.y)*step(${p}.y,${n1(ROOM.crown + 1)}))`
/** How a pattern lies on it: along its grain, in courses down its slope, or on it from the two sides it looks to most. */
type Lies = 'along' | 'down' | 'round'
/**
 * Of each: its tile and how many times as large that is drawn, the finer one and how large that is, how it lies, how strong the relief of both is, and how the light meets it:
 * how much it shines, how tight that is, how much light hangs in its nap and how far light goes into it (as FEEL in surface.ts).
 */
type Row = readonly [tile: Tile, size: number, fine: Tile, finer: number, lies: Lies, bump: number, fineBump: number, feel: readonly [number, number, number, number]]
const ROWS: Readonly<Record<AlpStuff, Row>> = {
  beam: ['beam', 1, 'fibre', 1, 'along', 1, 0.8, [0.09, 24, 0.09, 0.036]],
  board: ['board', 1, 'fibre', 1, 'along', 0.91, 0.73, [0.12, 33, 0.06, 0.045]],
  cut: ['cut', 1, 'fibre', 1, 'along', 1, 0.5, [0.061, 19, 0.12, 0.07]],
  shingle: ['beam', 0.8, 'fibre', 1, 'down', 1, 0.9, [0.12, 14, 0.12, 0.02]],
  bark: ['bark', 1, 'grit', 1.2, 'along', 0.9, 0.8, [0.032, 11, 0.17, 0.045]],
  rock: ['rock', 1, 'grit', 1, 'round', 1, 0.9, [0.09, 11, 0.06, 0]],
  cobble: ['rock', 1, 'grit', 1, 'round', 1, 0.9, [0.09, 11, 0.06, 0]],
  wall: ['wall', 2, 'grit', 1, 'down', 1, 0.8, [0.07, 10, 0.06, 0]],
  flag: ['rock', 1.5, 'grit', 1.2, 'round', 0.42, 0.5, [0.24, 18, 0.05, 0]],
  soil: ['soil', 1, 'grit', 1, 'round', 1, 1, [0.03, 8, 0.1, 0]],
  moss: ['moss', 1, 'moss', 0.31, 'round', 0.9, 0.5, [0.03, 8, 0.7, 0.62]],
  straw: ['straw', 0.8, 'fibre', 0.6, 'along', 1, 0.5, [0.35, 22, 0.35, 0.42]],
  petal: ['fibre', 1.6, 'veins', 0.6, 'along', 0.5, 0.12, [0.12, 14, 0.5, 1.05]],
  leaf: ['veins', 1.6, 'fibre', 0.8, 'round', 1, 0.3, [0.4, 24, 0.22, 0.95]],
  stalk: ['fibre', 1, 'fibre', 0.4, 'along', 0.6, 0.4, [0.22, 18, 0.8, 0.62]],
  skin: ['patina', 1.4, 'grit', 0.7, 'round', 0.3, 0.16, [0.5, 42, 0.14, 0.42]],
  brass: ['patina', 1, 'grit', 0.6, 'round', 1, 0.14, [1.1, 60, 0.04, 0]],
  iron: ['patina', 1, 'grit', 0.7, 'round', 1.2, 0.8, [0.5, 22, 0.05, 0]],
  tin: ['patina', 1.6, 'grit', 0.6, 'round', 0.3, 0.08, [0.8, 30, 0.05, 0]],
  rope: ['hair', 0.7, 'fibre', 0.5, 'along', 0.7, 0.8, [0.05, 8, 0.6, 0.2]],
  wool: ['straw', 0.16, 'moss', 0.5, 'round', 0.7, 0.35, [0.02, 6, 1, 0.5]],
  feather: ['hair', 0.3, 'hair', 0.12, 'along', 0.3, 0.3, [0.16, 14, 0.7, 0.5]],
  hide: ['hair', 0.36, 'hair', 0.15, 'along', 0.4, 0.4, [0.14, 12, 0.75, 0.2]],
  fur: ['hair', 0.8, 'hair', 0.3, 'along', 1, 0.8, [0.06, 8, 1, 0.4]],
  horn: ['fibre', 1.4, 'fibre', 0.5, 'along', 0.4, 0.3, [0.6, 34, 0.2, 0.4]],
  eye: ['patina', 1, 'grit', 1, 'round', 0, 0, [1.6, 160, 0, 0.1]],
  // (Snow and ice that lie still are painted in high.ts: only what moves of them takes the light from here.)
  snow: ['grit', 5, 'grit', 1.6, 'round', 0.05, 0.14, [0.1, 16, 0.35, 0.5]],
  ice: ['rock', 0.7, 'patina', 1, 'round', 0.14, 0.2, [1.2, 140, 0.25, 0.95]],
  shell: ['fibre', 1.1, 'grit', 0.5, 'along', 0.12, 0.14, [0.55, 38, 0.16, 0.5]],
  clay: ['patina', 1.6, 'grit', 0.8, 'round', 0.3, 0.45, [0.06, 9, 0.12, 0.03]],
  glass: ['patina', 1, 'grit', 1, 'round', 0.12, 0, [1.5, 110, 0.1, 0.2]],
  dew: ['patina', 1, 'grit', 1, 'round', 0, 0, [1.9, 180, 0, 0.7]],
  glow: ['patina', 1, 'grit', 1, 'round', 0, 0, [0, 8, 0, 0]],
  // (These have looks of their own, grove/, high.ts and grown.ts: what stands here is only how they take the light where those do not paint.)
  spruce: ['bark', 1, 'grit', 1.2, 'along', 1, 0.8, [0.05, 9, 0.12, 0]],
  grown: ['veins', 1.6, 'fibre', 0.8, 'round', 1, 0.3, [0.4, 24, 0.22, 0.95]],
  // (And these are the wood's, all of them painted in grove/stuffs.ts.)
  fungus: ['patina', 1.4, 'grit', 0.7, 'round', 0.3, 0.16, [0.5, 42, 0.14, 0.42]],
  gill: ['fibre', 1, 'fibre', 0.4, 'along', 0.6, 0.4, [0.05, 9, 0.5, 0.8]],
  rot: ['fibre', 1, 'grit', 1, 'along', 1, 0.8, [0.05, 9, 0.12, 0]],
  sawn: ['fibre', 1, 'grit', 1, 'round', 1, 0.5, [0.08, 12, 0.2, 0.1]],
  split: ['fibre', 1, 'fibre', 0.5, 'along', 1, 0.6, [0.12, 14, 0.2, 0.1]],
  dust: ['soil', 1, 'grit', 1.4, 'round', 1, 0.8, [0.03, 8, 0.3, 0.4]],
  resin: ['patina', 1, 'grit', 1, 'round', 0, 0, [1.6, 160, 0, 0.7]],
  tuft: ['fibre', 1, 'fibre', 0.4, 'along', 0.5, 0.3, [0.05, 9, 0.6, 1]],
  duff: ['straw', 0.8, 'fibre', 0.6, 'round', 1, 0.8, [0.03, 8, 0.3, 0.2]],
  lime: ['rock', 1.3, 'grit', 1, 'round', 0.3, 0.6, [0.03, 8, 0.12, 0]],
  crust: ['patina', 0.8, 'grit', 0.7, 'round', 0.8, 0.8, [0.05, 9, 0.34, 0.04]],
  // (So little gloss, for in the cellar all it would have in it is the sky outside: milk over the red.)
  wax: ['patina', 1.4, 'grit', 0.7, 'round', 0.22, 0.14, [0.045, 15, 0.02, 0.06]],
}
// (`grown` has a number far off the others and is in no table: it is painted before anybody asks for one.)
const HERE = Object.values(ALP).filter((n) => n !== ALP.grown), FIRST = Math.min(...HERE), NAMES = Object.keys(ALP) as AlpStuff[], COUNT = Math.max(...HERE) - FIRST + 1
// (A number nobody has: as rock, and not the end of everything.)
const rows = [...Array(COUNT).keys()].map((i) => ROWS[NAMES.find((n) => ALP[n] === i + FIRST) ?? 'rock'])
const vec4s = (name: string, of: (row: Row) => readonly number[]): string =>
  `const vec4 ${name}[${COUNT}]=vec4[${COUNT}](${rows.map((r) => `vec4(${of(r).map((v) => v.toFixed(3)).join()})`).join()});`
const LIES: readonly Lies[] = ['along', 'down', 'round']
const tiles = Object.keys(TILES) as Tile[]
const list = (of: (t: Tile) => string): string => tiles.map(of).join()

export const ALPINE_TILES = `
uniform sampler2DArray alpine;
${NAMES.map((n) => `const int A_${n.toUpperCase()}=${ALP[n]};`).join(' ')}
${tiles.map((t) => `const int T_${t.toUpperCase()}=${tileNo(t)};`).join(' ')}
const vec3 ALPS[${tiles.length}]=vec3[${tiles.length}](${list((t) => `vec3(${TILES[t].slice(0, 3).map(n1).join()})`)});
const float DEEPS[${tiles.length}]=float[${tiles.length}](${list((t) => n1(+(TILES[t][3] === 0 && TILES[t][4] === 1 ? 0.24 : TILES[t][4] - TILES[t][3]).toFixed(3)))});
/** A tile of its own at metres \`q\`, drawn \`size\` times as large. */
vec4 alps(int i, vec2 q, vec2 qx, vec2 qy, float size){ vec2 m=ALPS[i].xy*size; m/=again.y; return textureGrad(alpine,vec3(q/(ALPS[i].xy*size),float(i)),qx/m,qy/m); }
vec2 leans(vec4 t, int i){ return (t.rg*2.-1.)*ALPS[i].z; }
/** Three numbers for a thing or a cell. */
vec3 whoIs(vec2 p){ vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xxy+a.yzz)*a.zyx); }
/** A direction of the world, as metres on the pattern. */
vec2 runs(vec3 v, vec3 n, vec2 qx, vec2 qy, vec3 px, vec3 py){
  vec3 a=cross(py,n), b=cross(n,px);
  float det=dot(px,a);
  return abs(det)>1e-14?(dot(a,v)*qx+dot(b,v)*qy)/det:vec2(0.);
}
/** How much of the sun gets past what stands beside a point of a tile: \`s\` is how far on the pattern a ray runs while it rises one metre. */
float raked(int i, vec4 t, vec2 q, vec2 s, vec2 qx, vec2 qy, float size, float deep){
  float up=deep*.3, l=length(s*up), most=ALPS[i].y*size*.12;
  vec2 on_=s*up*min(1.,most/max(l,1e-4));
  up*=min(1.,most/max(l,1e-4));
  float h=(alps(i,q+on_,qx,qy,size).a-t.a)*deep-up;
  return 1.-smoothstep(-.02*deep,.16*deep,h);
}
/** What grows on stone and old wood: grey discs, green-yellow ones with a black rim, orange ones where the sun is. \`much\` 0 to 1. */
vec3 lichened(vec3 c, vec4 l, float much, float sunny, inout float rough_){
  float e=1.-much, body=smoothstep(e,e+.05,l.b)*step(.004,much), rim=body*(1.-smoothstep(e+.05,e+.11,l.b));
  float who=l.a;
  vec3 pale=vec3(.66,.67,.62), map_=vec3(.6,.62,.3), gold=vec3(.72,.45,.14);
  vec3 kind_=who<.5?pale:who<.88?map_:mix(pale*.92,gold,step(.25,sunny));
  vec3 d=mix(kind_*(.8+.42*smoothstep(e,1.,l.b)),who<.5?vec3(.75,.76,.72):vec3(.13,.13,.1),rim*(who<.5?.5:.72));
  rough_=max(rough_,body);
  return mix(c,d,body*.86);
}

`

/**
 * `k` is the stuff, `q3` and `m3` where the point is in the axes of the thing and which way it looks there, `on` and `own` as in axes.ts. Out come its paint, which way it looks, how it takes the light, how open it is to the
 * sky and to the sun, and with what colour it shines.
 */
export const ALPINE = `
${ALPINE_TILES}
/** How high a point stands over what the picture from above shows there. That ends somewhere: towards its edge nothing changes any more. And under a low roof it shows the roof: there nobody knows how high one is. */
float footAt(vec2 xz, float y){
  vec2 o=(xz-overhead.xy)/overhead.z;
  float out_=max(abs(o.x),abs(o.y)), over_=y-textureLod(above,o*.5+.5,1.).a;
  return mix(max(over_,0.),9.,max(smoothstep(.6,.94,out_),1.-smoothstep(-1.2,-.4,over_)));
}
/** How high the point that is being painted stands over what lies beside it, for the light on it (kin.ts). */
float footUp_=9.;
/** A direction that is one thing for the whole of a piece which runs along \`g\`, whichever of its two ends one stands at. */
vec3 heartOf(vec3 g, vec3 id, bool thin_){
  g=normalize(g+1e-5);
  if(dot(g,vec3(1.,.37,.71))<0.) g=-g;
  vec3 a=normalize(cross(g,abs(g.y)<.8?vec3(0.,1.,0.):vec3(1.,0.,0.))), b=cross(a,g);
  float w=id.x*6.2832, r=thin_?(id.z<.2?.5*id.y:.8+1.9*id.y):.1+1.1*id.y*id.y;
  return r*(cos(w)*a+sin(w)*b);
}
${YEARS}
${vec4s('ROWA', (r) => [tileNo(r[0]), r[1], tileNo(r[2]), r[3]])}
${vec4s('ROWB', (r) => [LIES.indexOf(r[4]), r[5], r[6], 0])}
${vec4s('ROWF', (r) => r[7])}
void alpineLook(int k, vec3 q3, vec3 m3, vec4 on, float own, vec3 p, vec3 way, float far, inout vec3 n, inout vec3 c, inout vec4 how, inout float open_, inout float beam_, inout vec3 gleam){
  // Somebody has set the stones of this wall one by one: then each is one stone, and no piece of a pattern.
  if(MAY_STONE&&k==A_WALL&&on.w<0.&&max(on.z,-on.w)<11.&&min(on.z,-on.w)<4.5) k=A_ROCK;
  // (A small one that lies about is that too, and dries: below.)
  bool loose_=MAY_STONE&&k==A_COBBLE;
  if(loose_) k=A_ROCK;
  // Which side of its piece this is, and which piece (axes.ts, sideOf).
  float face_=0.;
  if(MAY_TIMBER&&k<=A_SHINGLE){ float o_=floor(own*127.+126.5); own=floor(o_*.25)/31.-1.; face_=mod(o_,4.); }
  int row=k-${FIRST};
  vec4 A=ROWA[row], B=ROWB[row];
  how=ROWF[row];
  vec3 N0=n, px=dFdx(p), py=dFdy(p), am=abs(m3);
  int ta=int(A.x+.5), tb=int(A.z+.5), lies=int(B.x+.5);
  bool end_=on.z<0., side_=on.z>0.&&on.w>0., tube_=on.w<0.;
  vec2 size=abs(on.zw);
  // A shingle that somebody has laid down by itself; what is larger both ways is a roof of them. (A long one on the hen house had three rows of them across it.)
  bool one_=MAY_TIMBER&&k==A_SHINGLE&&(end_||on.z>0.&&(size.x<6.8||side_&&size.y<4.2));
  if(one_) lies=0;
  // No tree is as thick as a gable: such a face is timbers one over the other, and so is any side that is too wide for one.
  if(MAY_TIMBER&&end_&&k<=A_BOARD&&max(size.x,size.y)>8.) end_=false;
  bool many_=MAY_TIMBER&&k<=A_BOARD&&!end_&&(on.z<=0.&&on.w>=0.||side_&&size.y>6.6);
  // How it lies: metres along the grain and across it.
  vec2 q, q2=vec2(0.), down=vec2(0.,1.);
  vec3 id=whoIs(vec2(own*911.+3.,own*377.+1.)), gx_=dFdx(q3), gy_=dFdy(q3), ga_=vec3(1.,0.,0.), gb_=vec3(0.,0.,1.);
  if(MAY_TIMBER&&k<=A_SHINGLE){
    // The two directions of \`on\`, in the axes of the thing.
    vec2 ox=dFdx(on.xy), oy=dFdy(on.xy);
    float det=ox.x*oy.y-oy.x*ox.y;
    det=abs(det)>1e-12?1./det:0.;
    ga_=(gx_*oy.y-gy_*ox.y)*det; gb_=(gy_*ox.x-gx_*oy.x)*det;
  }
  float two=0.;
  vec3 hd=vec3(1.,0.,0.), dd=vec3(0.,0.,1.);
  if(lies==1&&on.w<0.) q=on.xy; // along its courses, and down (axes.ts)
  else if(lies==1){
    float l=length(m3.xz), turn_=floor(atan(m3.z,m3.x)*10.186+.5)/10.186;
    if(l>.12){ hd=vec3(sin(turn_),0.,-cos(turn_)); dd=cross(hd,m3); if(dd.y>0.) dd=-dd; q=vec2(dot(q3,hd),am.y>.3?dot(q3,normalize(vec3(cos(turn_)*am.y,-l,sin(turn_)*am.y))):-q3.y); }
    else q=q3.xz;
  }else if(lies==0&&on.z!=0.&&!(many_&&!side_)){
    q=on.xy;
    if(tube_) q.y=on.y/size.y*max(1.,floor(size.y/(ALPS[ta].y*A.y)+.5))*ALPS[ta].y*A.y;
  }else if(lies==0) q=am.y>.8?q3.xz:am.x>am.z?q3.zy:q3.xy;
  else{
    // From the side it looks to most, and from the next.
    vec2 above_=q3.xz, aside=q3.zy+17.3, ahead_=q3.xy+31.7;
    float most=max(am.x,max(am.y,am.z)), next_;
    if(am.y>=am.x&&am.y>=am.z){ q=above_; q2=am.x>am.z?aside:ahead_; next_=max(am.x,am.z); }
    else if(am.x>am.z){ q=aside; q2=am.y>am.z?above_:ahead_; next_=max(am.y,am.z); }
    else { q=ahead_; q2=am.y>am.x?above_:aside; next_=max(am.y,am.x); }
    two=.5*smoothstep(.62,1.,next_/max(most,1e-3));
    if(MAY_STONE&&(k==A_ROCK||k==A_LIME)&&own!=0.){
      // Each stone is turned in its own way, and every other one is a mirror image: nothing on one is seen again on the next.
      float a=own*57., c_=cos(a), s_=sin(a), m_=fract(own*29.+.5)>.5?1.:-1.;
      q=vec2(c_*q.x-s_*q.y,(s_*q.x+c_*q.y)*m_); q2=vec2(c_*q2.x-s_*q2.y,(s_*q2.x+c_*q2.y)*m_);
    }
  }
  if(MAY_TIMBER&&end_&&k<=A_SHINGLE){
    // A pole is a whole tree, and its heart lies a little beside its middle. What was sawn or squared has it where its sides say, and of three boards in four that is outside of them. What is thicker than the tile gets narrower years.
    vec2 o=on.xy-(vec2(fract(own*7.31+.5),fract(own*3.17+.5))-.5)*size*.26;
    if(abs(size.x-size.y)>.02){
      // (Every triangle of it has to say the same. Each works out from its own corners which way the end lies, and those are rounded: in a small one that is two parts in a hundred, and with a heart nearly three metres off each had years of its own, like the slices of a cake, an art director, 2027-01-02. So the face says which way it looks, and the other way is
      // taken in steps.)
      vec3 h_=heartOf(m3,id,min(size.x,size.y)<.8&&max(size.x,size.y)>1.6*min(size.x,size.y)), a_=floor(ga_*12.+.5)+1e-4;
      a_=normalize(a_-m3*dot(a_,m3)+1e-5);
      vec3 b_=cross(m3,a_);
      o=on.xy-vec2(dot(h_,a_),dot(h_,b_)*(dot(b_,gb_)<0.?-1.:1.));
    }
    float l=length(o), extra=max(l-2.7,0.), a=own*31.;
    o*=min(1.,(2.7+extra/(1.+extra*1.23))/max(l,.01));
    q=vec2(cos(a)*o.x-sin(a)*o.y,sin(a)*o.x+cos(a)*o.y)+vec2(3.76,4.02);
    ta=T_CUT; A.y=1.; tb=T_GRIT;
  }
  // Each thing has a stretch of the tile of its own, and each of its sides; and in a wall every sixth course begins somewhere else.
  vec2 stretch=end_&&k<=A_SHINGLE?vec2(0.):lies==1?vec2(k==A_WALL?whoIs(vec2(floor(q.y/(ALPS[ta].y*A.y)),3.)).x*31.:0.,0.):vec2(own*41.3,own*23.9)+(on.z!=0.&&!tube_?vec2(dot(sign(m3)*step(.5,am),vec3(5.1,9.7,14.9)),dot(sign(m3)*step(.5,am),vec3(.7,1.9,1.3))):vec2(0.));
  // The weather: big and soft over all of it.
  vec3 big=blots(p.xz/27.+p.y*vec2(.021,.033)), mid=blots(vec2(p.x+p.z*.7,p.y*.6-p.z*.8)/6.3+own*3.);
  float edge=9., seam_=9.;
  vec2 bend=vec2(0.);

  // ---- how the tree has grown: its years, wherever somebody has cut through them, and what goes round its branches
  float years_=0., sides_=0., eye_=9.;
  vec2 branch_=vec2(9.);
#if OF==0||OF==1
  if(MAY_TIMBER&&k<=A_SHINGLE&&!end_&&lies==0){
    float w_=max(size.y,.2), v=q.y-(side_?w_*.5:0.);
    if(many_){
      w_=k==A_BEAM?3.3:3.;
      float row_=floor(q.y/w_), f=q.y-row_*w_;
      id=whoIs(vec2(row_+own*50.,own*31.+9.));
      seam_=min(f,w_-f)+.03*(mid.g-.5);
      edge=max(seam_,0.);
      bend=vec2(0.,(f*2.<w_?-1.:1.)*1.1*pow(1.-smoothstep(0.,.22,seam_),2.));
      stretch+=id.xy*vec2(31.,13.);
      v=f-w_*.5;
    }else stretch=vec2(0.);
    // Each side has branches of its own, and begins somewhere else in the tile.
    vec3 f_=whoIs(id.xy*vec2(71.,37.)+face_*vec2(5.3,2.9)+.7);
    stretch+=f_.xy*vec2(24.,9.);
    // No tree is straight: it goes in waves as long as five wheels, and shorter ones in them.
    float to=v+.13*sin(q.x*(.33+.2*id.x)+id.y*6.3)+.04*sin(q.x*(.83+.4*id.z)+f_.x*6.3+v*1.3)+.014*sin(q.x*2.3+f_.y*6.3-v*2.7);
    // And about every ten metres there was a branch, on this side or on that, and the years go round it.
    float at_=floor(q.x/9.5+f_.x*7.);
    vec3 h_=whoIs(vec2(at_*1.7+f_.y*31.,f_.z*19.+at_*.3));
    float thick_=k==A_SHINGLE||h_.z<.25?0.:(.05+.26*(h_.z-.25))*min(1.,w_/1.1);
    branch_=vec2(q.x-(at_+.3+.4*h_.x-f_.x*7.)*9.5,v-(h_.y-.5)*w_*.74);
    float round2=thick_*thick_*2.2;
    to-=branch_.y*round2/(dot(branch_*branch_,vec2(.16,1.))+round2+1e-5)*(1.-smoothstep(1.3,2.7,abs(branch_.x)));
    eye_=length(branch_*vec2(.72,1.))/max(thick_,1e-3);
    q.y+=to-v;
    if(far<17.){
      float hy=(id.x-.5)*w_*1.6, hz=.3+1.5*id.y;
      if(side_&&!many_){
        bool thin_=k!=A_BEAM;
        vec3 h=heartOf(ga_,id,thin_), nn=normalize(cross(ga_,gb_)+1e-6);
        if(dot(nn,m3)<0.) nn=-nn;
        hy=dot(h,normalize(gb_+1e-6)); hz=(thin_?w_>.75?.2:1.3:w_*.5)-dot(h,nn);
      }
      // (It bends up and down as well, and gets thinner.)
      hz+=.2*sin(q.x*(.21+.2*id.y)+id.z*6.3)+.011*q.x;
      float d=to-hy, r=tube_?.6+.8*to:sqrt(d*d+hz*hz+.0004);
      sides_=tube_?.8:d/r;
      years_=yearsOf(max(r,0.));
    }
  }
#endif
  vec2 qx=dFdx(q), qy=dFdy(q), rx=dFdx(q2), ry=dFdy(q2);
  if(length(qx)+length(qy)>3.*(length(px)+length(py))+1e-6){ qx=vec2(length(px),0.); qy=vec2(0.,length(py)); }
  vec2 sunq=runs(key-n*dot(key,n),n,qx,qy,px,py)/max(dot(n,key),.1), dq=runs(vec3(0.,-1.,0.),n,qx,qy,px,py);
  // Wood has a near and a far: its lines are a third as black as they were, for the light from the side shows how deep they are; every fourth piece is a quiet one; and from six wheels on only its tone is left. Several hundred black
  // lines, as strong at the ridge as before the lens, had been louder than he (two art directors, 2027-01-02).
  // (A wall keeps more of them than a roof or a floor: there are ten boards of it and not a hundred, and without a grain it was blurred paint beside sharp grass: a stranger, 2027-01-02.)
  // (Not in the cellar: there nobody is lost among them, and in its half light a board without them was painted iron; nor does the rain get in there, so nothing of it is silver.)
  float told_=1.-smoothstep(7.,17.,far), loud_=(id.z>.74?.45:1.)*mix(k==A_SHINGLE?.14:mix(.82,.48,smoothstep(.3,.7,abs(N0.y))),1.,told_), cellar_=0.;
  if(MAY_TIMBER&&k<=A_SHINGLE){
    cellar_=${cellarAt('p')};
    loud_=mix(loud_,1.,.9*cellar_);
  }
  float near_=1.-smoothstep(9.,22.,far), sunny=smoothstep(-.1,.7,dot(N0,normalize(vec3(key.x,.35,key.z))));
  // How high it stands over what lies beside it.
  float foot_=9.;
  // Timber that nobody has let stand in the rain is given in the colour of honey: that is how whoever builds says it.
  float most_=max(c.r,max(c.g,c.b)), dry_=MAY_TIMBER&&k<=A_SHINGLE?smoothstep(.34,.5,(most_-min(c.r,min(c.g,c.b)))/max(most_,.02)):0.;
  if(overhead.z>0.&&N0.y<.8){
    // (Asked twice, one hand out of it and two: under the edge of a slab the first look falls on that edge, and on its way down there it is once as high as this point. Taken for wet ground that was a dark frame of moss on two
    // stones of the chimney, two art directors, 2027-01-02. And the more something looks up the less it has a foot: at one slope all at once the moss of a boulder ended in a line.)
    vec2 to_=N0.xz/max(length(N0.xz),.35);
    foot_=mix(max(footAt(p.xz+to_*.7,p.y),footAt(p.xz+to_*1.3,p.y)),9.,smoothstep(.45,.8,N0.y));
  }
  footUp_=foot_;
  // A stone as large as his head is dry a thumb's breadth over the earth.
  if(loose_) foot_=foot_*5.+.25;
  // What the rain has thrown up from the ground sits a hand high on everything that stands there.
  float splash=smoothstep(.1,.75,exp(-foot_*1.5)*(.75+.9*(mid.r-.3)+.4*(mid.g-.5)));
  float damp=exp(-foot_*.9)*(1.-.5*sunny), north=(1.-sunny)*(1.-dry_), up_=max(N0.y,0.);
  float bright_=max(dot(c,vec3(.3,.59,.11)),.02);
  float chip=0.; // in what is broken or dug out

  // ---- what has pieces of its own on it
  float butt=9., butt_=0., dot_=length(px)+length(py);
  if(MAY_TIMBER&&k==A_SHINGLE&&!one_){
    // Row over row, no two as wide or as long. The one above lies on the one below, and its end throws a shadow there.
    float r=floor(q.y/4.5), x=q.x/2.5;
    float ends_=0., sides=0.;
    for(int i=0;i<2;i++){
      float rr=r-1.+float(i), xx=x+whoIs(vec2(rr,7.)).x*9., cc=floor(xx), f=xx-cc;
      float l=(whoIs(vec2(cc,rr)).x-.5)*.56, rgt=(whoIs(vec2(cc+1.,rr)).x-.5)*.56;
      if(f<l){ cc-=1.; f+=1.; rgt=l; l=(whoIs(vec2(cc,rr)).x-.5)*.56; }
      else if(f>1.+rgt){ cc+=1.; f-=1.; l=rgt; rgt=(whoIs(vec2(cc+1.,rr)).x-.5)*.56; }
      vec3 w_=whoIs(vec2(cc*1.7+.3,rr*2.3+.9));
      float e=(rr+1.)*4.5+.62*w_.y*w_.y+(w_.z-.5)*.16*(f-.5)+.03*(mid.g-.5);
      if(i==0){ butt=q.y-e; if(butt<0.){ sides=min(f-l,1.+rgt-f)*2.5; ends_=-butt; id=w_; edge=min(sides,ends_); bend=vec2(f-l<1.+rgt-f?-1.:1.,1.); break; } }
      else { id=w_; sides=min(f-l,1.+rgt-f)*2.5; ends_=e-q.y; edge=min(sides,ends_); bend=vec2(f-l<1.+rgt-f?-1.:1.,1.); }
    }
    bool top_=butt<0.;
    butt=top_?9.:butt;
    // Where it is thick enough to stand in the sun, and where it lies in the dark under the next.
    float gap_=1.-smoothstep(.02,.07,sides);
    beam_*=1.-(1.-smoothstep(.75,1.15,butt/max(.42*max(-sunq.y,0.),.03)))*step(.0,-sunq.y);
    open_*=(.2+.8*smoothstep(0.,.55,butt))*(1.-.75*gap_);
    beam_*=smoothstep(.0,.05,butt);
    butt_=1.-smoothstep(.09,.13,ends_);
    beam_*=1.-.9*gap_;
    // Each has warped in its own way: its middle lies low and its sides stand up, or the other way round.
    float cup=(id.x-.5)*.5;
    bend=vec2(bend.x*cup*(1.-smoothstep(0.,1.1,sides))+(id.y-.5)*.12,(id.z-.5)*.1+.9*butt_);
    stretch=id.xy*vec2(29.,11.);
    q=q.yx; qx=qx.yx; qy=qy.yx; bend=bend.yx; dq=dq.yx; sunq=sunq.yx;
  }else if(side_&&!many_&&(lies==0||k==A_FLAG)){
    // Its edges are worn round.
    vec2 o=vec2(min(on.x,size.x-on.x),min(on.y,size.y-on.y));
    float wear=.05+.1*min(size.y,2.)*mid.b*.6;
    edge=min(o.x,o.y);
    vec2 to=vec2(on.x*2.<size.x?-1.:1.,on.y*2.<size.y?-1.:1.);
    bend=to*vec2(1.-smoothstep(0.,wear,o.x),1.-smoothstep(0.,wear,o.y));
    bend=bend*abs(bend)*1.1;
  }

  // ---- the relief
  vec4 t=alps(ta,q+stretch,qx,qy,A.y), t2=vec4(.5);
  // (What is lighter than the board keeps most of its strength: those are the fibres the sun has bleached, and without them silver was beige.)
  if(MAY_TIMBER&&k<=A_SHINGLE&&!end_) t=.5+(t-.5)*vec4(vec2(mix(k==A_SHINGLE?.5:.8,1.,told_)),(t.b>.5?.85:mix(mix(.7,k==A_SHINGLE?.42:.6,smoothstep(3.5,9.,far)),1.,cellar_))*loud_,mix(.35,1.,told_));
  float deep=DEEPS[ta]*A.y*B.y;
  vec2 slope=leans(t,ta)*B.y;
  vec4 f=vec4(.5);
  if(near_>0.||tb==T_MOSS) f=mix(vec4(.5),alps(tb,q*1.03+stretch.yx,qx,qy,A.w),near_);
  slope+=leans(f,tb)*B.z*.8;
  if(MAY_TIMBER&&k<=A_SHINGLE&&!end_&&film.y>1.5&&far<11.){
    // From near one sees what a tile as long as he is high ten times cannot hold: the same wood once more, three times as fine, soft in its tone and with all of its relief. (The side of the trough had been a smear as large as a third of the picture.)
    vec4 g=alps(T_BEAM,q*1.03+stretch.yx+5.3,qx,qy,A.y*.3);
    float w=1.-smoothstep(5.,11.,far);
    t.b+=.3*w*(.5+.5*loud_)*(g.b-.5);
    slope+=leans(g,T_BEAM)*.55*w;
  }
  // The dark wood of each year is hard: the rain leaves it standing, high on its outer side. No two years are as wide, or as dark; and where one lies flat under the face, a hand wide, it is no more than a cloud.
  float year_=fract(years_), seen_=years_>0.?(1.-smoothstep(.3,.8,fwidth(years_)))*loud_*smoothstep(.95,1.15,eye_)*(.62+.38*sin(floor(years_)*2.4+id.y*6.3))*(.55+.9*t.a)*mix(.35,1.,smoothstep(.02,.4,abs(sides_))):0.;
  slope.y+=sides_*seen_*(.1*smoothstep(.2,.4,year_)*(1.-smoothstep(.75,.88,year_))-.42*smoothstep(.87,.95,year_));
  bool stone_=MAY_STONE&&(k==A_ROCK||k==A_WALL||k==A_FLAG);
  if(two>0.&&!(k==A_WOOL)){
    t2=alps(ta,q2+stretch,rx,ry,A.y);
    vec3 n2=tilted(n,leans(t2,ta)*B.y+leans(f,tb)*B.z*.8,rx,ry,px,py);
    // Whichever stands out further is seen: two stones, and never a mixture of them.
    float w=smoothstep(-.12,.12,two-.5+(t2.a-t.a)*.8);
    n=tilted(n,slope,qx,qy,px,py);
    n=normalize(mix(n,n2,w)+1e-5);
    t=mix(t,t2,w);
  }else n=tilted(n,slope+bend,qx,qy,px,py);
  if(film.y>1.5&&far<34.&&deep>.03&&dot(N0,key)>.02&&(stone_||MAY_EARTH&&(k==A_SOIL||k==A_MOSS||k==A_STRAW)||MAY_OTHER&&k==A_FUR)) beam_*=mix(1.,raked(ta,t,q+stretch,sunq,qx,qy,A.y,deep),1.-smoothstep(22.,34.,far));
  float hollow=MAY_TIMBER&&k<=A_BARK?0.:1.-smoothstep(.1,.62,t.a), fine=f.b-.5;

  // ---- what it looks like
  if(MAY_TIMBER&&k<=A_SHINGLE){
    // Timber. What the rain gets at is silver, in streaks along the grain; what it does not is still brown, and under a roof the colour of honey.
    bool fresh=k==A_CUT;
    vec3 air_=blots(q/39.+own*3.);
    float weight=(1.-dry_)*(fresh?.35:1.)*(1.-.8*cellar_), rain=weight*smoothstep(.17,.95,t.a+.66*(air_.r-.5)+.2*sunny+.21*up_+.23*(id.y-.5)+.25*(f.a-.5)+(k==A_BEAM?.1:k==A_SHINGLE?.12-.55*(1.-smoothstep(.06,.24,id.y)):0.));
    // (Silver, and a shade warm: the sky makes it blue by itself. Blue of its own it was navy in every shadow, and the boards of the mill were streaks of ink: an art director, 2027-01-01.)
    vec3 dry=mix(vec3(.965,.95,.915)*(.06+bright_),vec3(.535,.525,.505),.35), warm_=c*mix(vec3(.79,.82,.91),vec3(.94,.96,1.),max(dry_,fresh?.7:0.));
    // (Its lines had thrown the sky back to all sides; with a third of them left a roof in the sun was as brown as a new one.)
    if(k<=A_SHINGLE&&!end_) dry*=mix(vec3(1.),vec3(.975,1.,1.03),sunny);
    vec3 col=mix(warm_,dry,rain*.96)*(k==A_SHINGLE?.86+.05*id.x+.16*(air_.g-.5):.8+.27*id.x+.24*(air_.g-.5));
    if(end_){
      // Cut across: rings round a heart that does not lie in the middle, rays, and checks from it outwards.
      vec3 light_=mix(c,vec3(1.1,.97,.84)*bright_,fresh?.4:.7);
      col=mix(light_,mix(light_,vec3(.5,.5,.49)*(.55+bright_),.75),fresh?.2+.3*(id.x-.3):.94*(1.-dry_*.6));
      col*=mix(vec3(.87,.753,.71),vec3(1.04,1.08,1.14),t.a)*max(.09,1.+(fresh?1.9:2.2)*(t.b-.5)+.42*fine)*(.9+.2*id.y);
      // Its rim is worn, and dark from the wet that goes in there.
      float reach=min(size.x,size.y)*.5, rim=tube_||abs(size.x-size.y)<.02?reach-length(on.xy):min(size.x*.5-abs(on.x),size.y*.5-abs(on.y));
      col*=mix(.72,1.,smoothstep(.0,.2,rim+.12*(mid.g-.5)));
      open_*=mix(.45,1.,smoothstep(.1,.36,t.b));
    }else{
      if(k==A_SHINGLE){
        col*=max(.1,1.+1.7*(t.b-.5)+1.4*fine)*(.95+.1*id.x);
        open_*=mix(.35,1.,smoothstep(.12,.42,t.b));
        // Its lower end is as thick as a finger: one looks at cut wood there, dark and wet.
        col=mix(col,col*vec3(.6,.52,.46),butt_);
      }else{
        col*=max(.3,1.+1.3*(t.b-.5)+1.25*fine);
        open_*=mix(.52,1.,smoothstep(.12,.42,t.b));
      }
      if(many_){ float gap_=(1.-smoothstep(.015,.06+dot_*.7,seam_))*min(1.,.09/(.02+dot_*.7)); col=mix(col,vec3(.05,.036,.028),gap_*.9); open_*=1.-.7*gap_; }
      if(k==A_BOARD&&side_&&size.y>1.3&&size.y<6.&&size.x>4.){
        // Two nails near each end, and what the rain has washed out of them.
        vec2 at_=vec2(on.x*2.<size.x?.85:size.x-.85,on.y*2.<size.y?size.y*.24:size.y*.76)+(id.xy-.5)*.16, o=on.xy-at_;
        float r=length(o), g=length(dq);
        if(g>.3){ vec2 dn=dq/g; float a=dot(o,dn), b=abs(dot(o,vec2(-dn.y,dn.x))+.03*sin(a*7.)); col=mix(col,vec3(.2,.13,.09),.62*(1.-smoothstep(.03,.12,b))*step(0.,a)*exp(-a*.9)*(1.-dry_*.7)); }
        // Each was driven in by itself: none is as large or as rusty as the next, and it lies flush in the board, with the light on its lip towards the sun. (All of them alike, black, in a black ring, they were blots: an art director, 2027-01-02.)
        vec3 one_n=whoIs(id.zx*41.+vec2(on.x*2.<size.x?3.:7.,on.y*2.<size.y?1.:5.));
        float wide_n=.075+.03*one_n.x, head=1.-smoothstep(wide_n,wide_n*1.12+fwidth(r),r), lip_=head*smoothstep(wide_n*.62,wide_n*.95,r)*step(one_n.z,.75);
        col=mix(col*(1.-.3*(1.-smoothstep(wide_n,wide_n+.05,r))),mix(vec3(.37,.345,.325),vec3(.36,.27,.21),one_n.y)*(.72+.56*f.b),head);
        n=normalize(mix(n,N0,head));
        n=tilted(n,o/wide_n*.55*lip_,qx,qy,px,py);
        how.xy=mix(how.xy,vec2(.45,26.),head);
      }
      col*=1.+seen_*(.07-.4*smoothstep(.2,.84,year_)*(1.-smoothstep(.92,1.,year_)));
      if(eye_<1.6){
        // The branch itself, cut through: dark and hard, with years of its own, a check, and round it what was left of its bark.
        float e_=eye_+.22*(t.b-.5)+.12*fine, in_=1.-smoothstep(.8,1.02,e_), turn_=id.z*9.+branch_.x*1.7+branch_.y*2.6;
        vec3 knot_=mix(vec3(bright_)*vec3(.78,.67,.57),c*vec3(.7,.52,.4),max(dry_,.4))*(.92+.13*cos(e_*e_*15.)+.36*fine)*mix(.66,1.,smoothstep(0.,.5,e_));
        // (A check goes from its heart to one side and no further: right across it was the slot of a screw.)
        float cut_=branch_.x*cos(turn_)+branch_.y*sin(turn_);
        knot_*=1.-.55*(1.-smoothstep(.004,.02+dot_*.4,abs(branch_.y*cos(turn_)-branch_.x*sin(turn_))))*step(0.,cut_)*step(.45,id.y);
        // (As loud as the years that go round it: on wood with quiet lines each of them was a button.)
        col=mix(col,knot_,in_*mix(.28,.7,told_))*(1.-mix(.4,.75,told_)*(.16+.3*smoothstep(-.4,.6,sin(id.x*40.+2.*branch_.y/max(abs(branch_.x),.03))))*(1.-smoothstep(.03,.16,abs(e_-.96))));
      }
      // Hands, feet and ropes go over the edges.
      col*=1.+.2*(1.-smoothstep(.0,.16,edge))*(k==A_SHINGLE?0.:1.);
    }
    // Black where the water stands, green where it never dries.
    // (High up it is the sky that wets a board, all of it alike: in clouds as large as a door it was a wall somebody had wiped with a dirty cloth.)
    float wetness=clamp(damp*1.15+.35*north+(.55*(big.r-.5)+.5*(mid.g-.5))*mix(.35,1.,smoothstep(0.,.5,max(damp,up_)))-.12,0.,1.)*(1.-dry_);
    col=mix(col,col*vec3(.5,.49,.45),smoothstep(.25,.95,wetness)*.8);
    // It begins in the joints and at the edges, and goes down from there as the water does; high up on the sunny side there is none.
    float drip_=blots(vec2((p.x+p.z*.8)/3.1,p.y/21.)).g, joint_=1.-smoothstep(0.,side_?.55*min(1.,size.y*.3):.55,min(edge,seam_));
    float algae=smoothstep(.5,.95,wetness+.45*joint_+.9*(drip_-.55)+.4*(.5-t.b)+.35*fine)*clamp(damp*2.+north*.8,0.,1.)*(.35+.65*max(joint_,damp));
    // On a shingle it sits where the wet stays: out from the joints, along the grain, in flecks. By soft noise alone it had been a stain on the roof, pale and green (two art directors, 2027-01-01).
    if(k==A_SHINGLE) algae=max(algae*.6,.75*smoothstep(.5,1.,.5*north+.5*(big.b-.5)+.45*(mid.r-.5)+.5*(1.-smoothstep(0.,.9,min(edge,butt)))+.9*(.5-t.b)+.6*fine));
    float tuft=fresh?0.:algae*smoothstep(.2,.6,algae+.3*(f.b-.5));
    // (Nobody sees a disc of it on a board that is no more than a tone.)
    float spots_=1.-smoothstep(16.,30.,far);
    vec4 l=!fresh&&!end_&&dry_<.5&&spots_>0.?alps(T_LICHEN,q*.93+stretch*1.7,qx,qy,.8):vec4(0.);
    float r_=0.;
    if(!fresh&&!end_) col=lichened(col,l,(.36*rain*smoothstep(.45,.75,big.b*.6+mid.b*.4)+(k==A_SHINGLE?.16:0.))*step(dry_,.5)*spots_,sunny*step(.6,id.y),r_);
    col=mix(col,mix(vec3(.2,.25,.09),vec3(.42,.47,.16),clamp(f.b*1.2-.1,0.,1.))*(.7+.5*t.b),tuft*.68);
    // (It lies flat on the wood, a stain more than a fur: with a nap as of moss it held the sky, and seen along a roof in the shade each patch was teal: two art directors, 2027-01-02.)
    how.z=mix(how.z,.05,max(tuft,.6*algae)); how.w=mix(how.w,.12,tuft);
    how.x*=.4+1.1*t.b*(1.-max(tuft,.8*algae));
    c=col;
  }else if(MAY_TIMBER&&k==A_BARK){
    vec3 air_=blots(q/39.+own*3.);
    float cool=smoothstep(.35,.83,t.a+.3*(air_.g-.5)+.2*(mid.g-.5));
    vec3 col=mix(c*vec3(.79,.83,.89),vec3(.95,.97,1.)*(bright_+.05),cool);
    // (Its cracks are dark brown and not black: a line of ink round every scale was the skin of a lizard, a stranger, 2027-01-02.)
    col*=max(.34,1.06+1.18*(t.b-.5)+.99*fine)*(.95+.3*(air_.g-.5));
    open_*=mix(.58,1.,smoothstep(.12,.42,t.b));
    vec4 l=alps(T_LICHEN,q*.9+stretch,qx,qy,.9);
    float r_=0.;
    // On bark it is thin: one sees every ridge through it.
    col=mix(col,lichened(col,l,.46*smoothstep(.4,.74,big.b*.5+mid.b*.5)*smoothstep(.3,.5,t.b),0.,r_)*(.45+.9*t.b),.75);
    // It climbs from the foot of the tree, on the side the sun never sees.
    float moss_=smoothstep(.52,.86,exp(-foot_*.14)*.6+.34*north+.75*(mid.r-.5)+.5*(big.g-.5)+.3*(.5-t.b)-.05);
    col=mix(col,mix(vec3(.19,.22,.076),vec3(.46,.5,.22),clamp(f.b*.9+.4*(t.b-.4),0.,1.)),moss_*.83);
    how.z=mix(how.z,.7,moss_); how.w=.5*moss_;
    c=col;
  }else if(MAY_STONE&&k==A_LIME){
    // One sees the brush; and where a coat has come off an older one, which is yellower, and in the end the stone.
    vec4 b=alps(T_FIBRE,q.yx,qx.yx,qy.yx,2.6);
    float lift=.62*t.b+.5*(mid.r-.5)+.42*(big.g-.5)+.16*fine, old_=smoothstep(.48,.515,lift), off_=smoothstep(.545,.585,lift), rim=(old_*(1.-old_)+off_*(1.-off_))*4.;
    // (The stone under it is a shade darker and no more: with the relief of a boulder in it each patch was a black blot in the half light, and the brush had combed the whole wall: an art director, 2027-01-01.)
// Where no lime has held (whoever builds says it by the colour: it is a fifth less blue than red, and lime a tenth) it is a stone that somebody has struck: broken faces, grit, a vein, and nothing of the brush.
    float bare_=smoothstep(.12,.18,(c.r-c.b)/max(c.r,.02)+.03*(lift-.5));
    vec3 stone=c*(1.+1.1*(t.b-.5)+.75*fine+.2*(mid.g-.5));
    vec3 col=c*(.97+.1*(b.b-.5)+.34*fine+.2*(mid.g-.5)+.22*(t.b-.5));
    col=mix(col,c*vec3(.95,.9,.79)*(.96+.24*fine+.08*(b.b-.5)),old_);
    col=mix(col,c*vec3(.87,.82,.74)*mix(.88,1.12,t.b)*(1.+.45*fine),off_);
    col=mix(col,stone,bare_);
    n=tilted(n,leans(b,T_FIBRE).yx*.12*(1.-max(off_,bare_))+leans(t,ta)*mix(mix(.26,.4,off_),.75,bare_),qx,qy,px,py);
    open_*=mix(mix(.78,.6,bare_),1.,smoothstep(.1,.5,t.a))*(1.-.22*rim*near_*(1.-bare_));
    c=col;
  }else if(MAY_STONE&&k==A_CRUST){
    vec4 l=alps(T_LICHEN,q*1.9+stretch,qx*1.9,qy*1.9,1.);
    // Dry, and pale; a little browner where hands have rubbed it with brine; and on it lies mould as grey as dust, in soft rounds that have grown into each other.
    vec3 col=c*(.84+.3*t.b)*(1.+.6*fine);
    col=mix(col,col*vec3(.84,.76,.66),smoothstep(.5,.95,(1.-t.b)*.75+.5*(mid.r-.5)+.1));
    float mould_=smoothstep(.34,.72,l.b*.62+.5*(mid.g-.5)+.14+.06*up_);
    col=mix(col,vec3(bright(col))*.5+vec3(.285,.29,.27),.66*mould_);
    open_*=mix(.62,1.,smoothstep(.2,.62,t.a));
    c=col;
  }else if(MAY_STONE&&k==A_WAX){
    // Handled: dull in places, and dust in what is a little lower.
    c*=1.+.12*(t.b-.5)+.1*(mid.g-.5);
    how.x*=.55+.9*t.b;
  }else if(stone_){
    vec3 col=c, who=id;
    float d=t.b;
    if(k==A_WALL){
      // Each stone has come from somewhere else; between them it is dark, and there sit earth and moss.
      who=whoIs(vec2(floor(t.b*61.+.5),floor(q.y/(6.*A.y))*7.));
      d=.5;
      float in_=smoothstep(.2,.31,t.a);
      col*=mix(vec3(.72,.77,.84),vec3(1.16,1.14,1.08),who.x)*mix(1.,1.16,step(.8,who.y));
      col=mix(col,col*vec3(1.1,.96,.82),step(.8,who.z)*.7);
      vec4 g=alps(T_ROCK,q*1.1+who.xy*13.,qx,qy,.7);
      d=g.b;
      n=tilted(n,leans(g,T_ROCK)*.55*in_,qx,qy,px,py);
      col=mix(vec3(.12,.105,.085),col,in_);
      open_*=mix(.2,1.,smoothstep(.12,.5,t.a));
      hollow=1.-in_;
      chip=1.-in_;
    }else{
      open_*=mix(.45,1.,smoothstep(.1,.5,t.a));
      col=mix(col,col*mix(vec3(1.12,1.,.84),vec3(.88,.95,1.05),big.r),.8);
      if(k==A_ROCK){
        // And once more, seven times as large: a cliff has shelves and shades of its own, and nobody sees the small ones come back.
        vec4 g=alps(T_ROCK,q.yx,qx.yx,qy.yx,7.3);
        // (But not its cracks: so large they would be as wide as a hand.)
        float l_=max(g.b,.37);
        d=d*.62+l_*.38+.24*(l_-.5);
        n=tilted(n,leans(g,T_ROCK).yx*.6*smoothstep(.24,.37,g.b),qx,qy,px,py);
      }
    }
    col*=mix(.56,1.4,smoothstep(.14,.86,d))*(1.+(k==A_FLAG?.55:.85)*fine);
    // Rust runs out of some of it, and quartz through some.
    col=mix(col,col*vec3(1.14,.95,.76),(k==A_WALL?.25:.5)*smoothstep(.56,.74,mid.g*.6+big.b*.4));
    float r_=0., much=k==A_FLAG?.2:.52;
    vec4 l=mix(alps(T_LICHEN,q+stretch*.7,qx,qy,1.),vec4(.5,.5,0.,0.),chip);
    // It likes the stones that lie open, and grows for a hundred years where nobody treads.
    // (From across the pasture a great stone is a stone, and no confetti.)
    col=lichened(col,l,much*(own==0.?.5:1.)*mix(1.,.45,smoothstep(26.,90.,far))*smoothstep(.36,.66,big.g*.35+mid.b*.4+.25*who.y+.12*up_)*(1.-damp*.7)*(1.-dry_*.6)*(k==A_FLAG?smoothstep(.1,.7,edge<8.?1.-edge*.6:.0):1.),sunny,r_);
    col=mix(col,col*vec3(.52,.5,.46),smoothstep(.2,.9,damp+.4*(mid.r-.5))*.75);
    float moss_=smoothstep(.5,.78,.75*damp+.3*north+.42*hollow+.28*up_*(1.-sunny*.4)+.62*(big.b-.5)+.5*(mid.g-.5)-(k==A_FLAG?.2:.06));
    vec3 green_=mix(vec3(.13,.19,.055),vec3(.43,.5,.15),clamp(f.b*1.1+.25*(t.b-.5),0.,1.));
    if(moss_>0.&&near_>0.){ vec4 m=alps(T_MOSS,q,qx,qy,1.); green_=mix(vec3(.1,.15,.04),vec3(.45,.52,.15),smoothstep(.12,.8,m.b)); n=normalize(mix(n,tilted(N0,leans(m,T_MOSS)*.8,qx,qy,px,py),moss_*near_)); }
    col=mix(col,green_,moss_*.94);
    how=mix(how,vec4(.02,8.,.7,.5),moss_);
    if(k==A_FLAG) how.x*=.5+1.1*smoothstep(.4,.7,t.a);
    c=col;
  }else if(MAY_EARTH&&k==A_MOSS){
    // From across the pasture it is one soft green: the dark between its cushions had been the net on the back of a snake (an art director, 2027-01-01).
    float calm_=.8*smoothstep(14.,46.,far), tip_=mix(clamp(t.b*1.05+.5*fine,0.,1.),.5+.5*(mid.b-.5),calm_);
    n=normalize(mix(n,N0,calm_*.8)+vec3(0.,.6*calm_,0.));
    // (Darker than that between its cushions, a level one was the skin of a reptile: a stranger, 2027-01-02.)
    vec3 dark=c*vec3(.56,.64,.44), light_=c*vec3(1.5,1.38,.92)+vec3(.05,.046,0.);
    vec3 col=mix(dark,light_,smoothstep(.14,.82,tip_+.35*(big.g-.5)));
    // Here it is thirsty, and there it has fruit: a red breath over the green.
    col=mix(col,vec3(bright(col))*vec3(1.4,1.14,.56),.4*smoothstep(.55,.75,big.r*.6+mid.b*.4));
    c=mix(col,col*vec3(1.22,.92,.7),.25*smoothstep(.62,.75,mid.g));
    c=mix(c,(dark+light_)*.5,.55*calm_);
    open_*=mix(mix(.52,1.,smoothstep(.0,.55,t.a)),.9,calm_);
  }else if(MAY_EARTH&&k==A_SOIL){
    float stone2=step(.8,t.b);
    vec3 col=c*mix(.6,1.32,clamp(t.b*1.2,0.,1.))*(1.+.8*fine);
    col=mix(col,mix(vec3(.44,.41,.37),vec3(.6,.56,.5),fract(t.b*37.))*(1.+.9*fine)*(.55+.6*smoothstep(.45,.85,t.a)),stone2);
    c=col*mix(1.,.68,smoothstep(.4,.7,big.g*.5+mid.r*.5));
    open_*=mix(.5,1.,smoothstep(.2,.6,t.a));
  }else if(MAY_OTHER&&(k==A_BRASS||k==A_IRON||k==A_TIN)){
    // Dull where nobody touches it, bright where hands and ropes go: on what stands out.
    float round_=clamp(length(fwidth(N0))/max(length(px)+length(py),1e-5)*.25,0.,1.);
    // (Of brass and copper most is rubbed a little, and all of it more or less evenly: in patches it is camouflage.)
    float worn=k==A_BRASS?smoothstep(.2,.95,.44+.34*(t.b-.5)+.4*round_+.16*up_+.2*(mid.r-.5)):smoothstep(.36,.72,t.b*.7+.34*round_+.16*up_+.2*(mid.r-.5)+.05);
    if(k==A_BRASS){
      vec3 dull=c*vec3(.58,.48,.35)*(.82+.44*t.b), hot=c*vec3(1.12,1.,.72);
      vec3 col=mix(dull,hot,worn);
      // A bell that has hung in the rain for years (alp/bells.ts, BRONZE): brown to black, and so it stays but where it strikes or rubs; one sees each blow of the hammer, and where drops hang it is green.
      float old_=step(c.r,.6)*smoothstep(.42,.5,c.b/max(c.r,.02));
      if(old_>0.){
        vec4 h_=alps(T_PATINA,q.yx*1.9+stretch+3.,qx.yx*1.9,qy.yx*1.9,1.);
        n=normalize(mix(n,tilted(N0,(leans(h_,T_PATINA).yx*.5+leans(t,ta)*.5),qx,qy,px,py),old_));
        worn*=1.-.8*old_*(1.-.5*smoothstep(.62,.9,t.b));
        col=mix(col,c*vec3(1.02,.94,.86)*(.72+.34*t.b+.16*h_.b)*(1.+.4*fine),old_);
      }
      float green2=smoothstep(.55,.85,(1.-t.b)*.8+.3*(1.-t.a)+.35*damp+.25*(mid.g-.5))*(1.-worn);
      // (Copper is a dairy's kettle: somebody scours it every day.)
      green2*=smoothstep(.4,1.,damp+.6*(1.-up_)*(1.-t.a))*step(c.r,1.7*c.g);
      green2=max(green2,old_*.55*smoothstep(.6,.95,.6*(1.-t.b)+.5*(mid.r-.2)+.35*(1.-up_)*(1.-t.a)));
      col=mix(col,vec3(.3,.44,.36),green2*.4);
      gleam=mix(c*vec3(.8,.66,.42),vec3(1.5,1.12,.52)*(.6+.55*bright_),worn)*(1.-.75*green2);
      how.xy=mix(vec2(.6,20.),vec2(1.35,74.),worn)*(1.-.5*green2);
      how.x*=1.-.45*old_;
      c=col*mix(.8,.5,worn);
    }else if(k==A_IRON){
      float rust=smoothstep(.42,.72,(1.-t.b)*.72+.4*(mid.g-.5)+.2*(1.-t.a)+.12*north+.12);
      c=mix(c*(.8+.5*fine),mix(vec3(.25,.15,.085),vec3(.44,.27,.14),clamp(f.b+.3*(mid.r-.5),0.,1.)),rust*.86);
      gleam=vec3(.72,.7,.68)*(1.-.9*rust);
      how.xy=mix(vec2(.62,26.),vec2(.06,8.),rust)*(.7+.6*worn);
    }else{
      // Zinc is one grey, rubbed brighter where it bends and where rain has run down it, and it goes from the one to the other over a hand's breadth. (As the tile has it, dark here and bright there, a milk can had been of camouflage cloth: an art director, 2027-01-02.)
      float run_=blots(vec2(p.x*.9+p.z*.7,p.y*.13+own*3.)/3.1).g;
      worn=smoothstep(.05,1.,.46+.16*(t.b-.5)+.42*round_+.16*up_+.14*(mid.r-.5)+.34*(run_-.5));
      c*=mix(.72,.9,worn)*(1.+.1*(t.b-.5));
      gleam=vec3(.86,.89,.92)*mix(.68,.98,worn);
      how.xy=mix(vec2(.62,18.),vec2(.9,34.),worn);
      c=mix(c,c*vec3(.8,.72,.62),.6*smoothstep(.6,.9,1.-t.b+.3*damp));
    }
  }else if(MAY_EARTH&&k==A_STRAW){
    // Under the stalks one sees more stalks, in the dark.
    vec4 under_=alps(T_STRAW,q*1.31+stretch+7.7,qx*1.31,qy*1.31,A.y);
    float all_=t.b<.12?.1+.5*under_.b:t.b;
    vec3 col=c*mix(vec3(.42,.34,.24),vec3(1.32,1.24,1.02),smoothstep(.04,.95,all_))*(1.+.7*fine);
    c=mix(col,col*vec3(.82,.92,.62),.5*smoothstep(.5,.7,mid.g));
    open_*=mix(.24,1.,smoothstep(0.,.7,t.a));
    how.x*=.3+t.b;
  }else if(MAY_OTHER&&k==A_ROPE){
    // Three strands, one round the other.
    float w_=tube_?size.y:max(size.y,.4), turn_=on.y/w_, s=turn_*3.+on.x/(w_*1.15), f_=fract(s)-.5;
    float round_=sqrt(max(1.-f_*f_*3.6,0.)), yarn=fract(turn_*3.*7.-on.x/(w_*.42)*1.)-.5;
    n=tilted(N0,(leans(t,ta)*.5+vec2(1./(w_*1.15),3./w_)*w_*.32*f_*1.6+vec2(-.3,.5)*yarn*near_)*1.,qx,qy,px,py);
    c*=mix(.2,1.16,round_)*(.55+.95*t.b)*(1.+.9*fine+.62*yarn*near_)*(.95+.3*(mid.g-.5));
    open_*=mix(.35,1.,round_);
    beam_=mix(.4,1.,smoothstep(.2,.6,round_));
  }else if(MAY_LEAFY&&k==A_PETAL){
    // Fine ribs from its foot to its rim, and between them it is thin.
    c*=1.+.22*(t.b-.5)+.14*(mid.g-.5);
    c=mix(c,c*c*1.15,.3*(1.-t.b));
    how.w=1.05-.25*(1.-t.b);
  }else if(MAY_LEAFY&&k==A_LEAF){
    float vein=t.b;
    c*=mix(1.02,.94,t.a)*(1.+.3*(big.g-.5)+.25*(mid.r-.5));
    c=mix(c,c*1.12+vec3(.09,.1,.035),smoothstep(.2,.95,vein)*.62);
    // Somebody has eaten of it, and the sun has dried it there.
    c=mix(c,vec3(.52,.42,.16),.55*smoothstep(.7,.8,mid.g*.7+big.r*.3));
    how.w=mix(.95,.6,vein);
    how.x*=.7+.6*mid.b;
  }else if(MAY_LEAFY&&k==A_STALK){
    c*=1.+.3*(t.b-.5)+.2*fine;
    c=mix(c,c*vec3(1.2,.86,.72),.45*smoothstep(.5,.75,mid.g));
  }else if(MAY_LEAFY&&k==A_SKIN){
    c*=1.+.14*(t.b-.5)+.12*(mid.g-.5)+.16*fine;
    c=mix(c,c*vec3(.86,.72,.55),.5*smoothstep(.62,.7,f.b)*near_*.6);
    how.x*=.8+.5*t.b;
  }else if(MAY_OTHER&&k==A_SHELL){
    c*=1.+.14*(t.b-.5)+.08*fine;
    how.x*=.8+.4*mid.g;
  }else if(MAY_OTHER&&k==A_CLAY){
    // Lime has come through it, and where it stands it is green.
    c*=.92+.24*(t.b-.5)+.4*fine;
    c=mix(c,vec3(.8,.74,.66),.55*smoothstep(.5,.78,mid.g*.6+t.b*.4+.1*damp));
    c=mix(c,vec3(.24,.28,.12),.75*smoothstep(.35,.9,damp+.4*north-.1+.4*(mid.r-.5)));
  }else if(MAY_OTHER&&k==A_HORN){
    c*=.8+.5*t.b+.2*fine;
  }else if(MAY_OTHER&&k==A_WOOL){
    c*=mix(.62,1.14,smoothstep(.05,.8,t.b))*(1.+.3*fine)*(1.+.16*(mid.g-.5));
    open_*=mix(.5,1.,smoothstep(0.,.7,t.a));
  }else if(MAY_OTHER&&(k==A_HIDE||k==A_FUR||k==A_FEATHER)){
    float deep_=k==A_HIDE?.45:1.;
    c*=mix(1.-.42*deep_,1.+.2*deep_,smoothstep(.1,.85,t.b))*(1.+.4*fine*deep_)*(1.+.22*(mid.g-.5));
    open_*=mix(.55,1.,smoothstep(.05,.7,t.a));
  }else if(MAY_OTHER&&k==A_DEW){
    // One sees through it, upside down: the sky lies at its foot and the ground at its top.
    float down_=smoothstep(-.7,.75,N0.y+.25*dot(way,vec3(0.,1.,0.)));
    // (Its colour is that of what it lies on.)
    c=mix(mix(vec3(.72,.82,.92),c*1.7,.6),c*c*.6,down_);
    c=mix(c,vec3(.06,.08,.05),.6*pow(1.-clamp(-dot(N0,way),0.,1.),2.)*down_);
  }
  if(!MAY_OTHER||k!=A_BRASS&&k!=A_IRON&&k!=A_TIN) gleam=vec3(1.);
  if(((MAY_TIMBER||MAY_STONE)&&k<=A_WALL||MAY_OTHER&&(k==A_CLAY||k==A_TIN||k==A_IRON))&&splash>0.){
    c=mix(c,vec3(.27,.21,.15)*(.7+.75*f.b)*(.85+.4*t.b),splash*.72);
    how.x*=1.-.7*splash;
    gleam*=1.-.8*splash;
  }
  c=max(c,0.);
}
`

/** What moves is written anew in every picture, in the axes of the world: a grain would swim on it. It has its colour, how it takes the light, and what metal shows of the sky. */
export const ALPINE_LIVE = `
${NAMES.map((n) => `const int A_${n.toUpperCase()}=${ALP[n]};`).join(' ')}
${vec4s('ROWF', (r) => r[7])}
void alpineLive(int k, inout vec3 c, inout vec4 how, inout vec3 gleam){
  how=ROWF[k-${FIRST}];
  if(k==A_BRASS){ gleam=vec3(1.5,1.12,.52)*(.6+.55*dot(c,vec3(.3,.59,.11))); c*=.55; }
  else if(k==A_IRON) gleam=vec3(.6,.55,.5);
  else if(k==A_TIN){ gleam=vec3(.84,.87,.9); c*=.8; }
}
`
