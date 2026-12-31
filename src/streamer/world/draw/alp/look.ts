// What the things of the alp look like (alp/stuff.ts): a hundred years of sun and rain. One function for the fragment shader (surface.ts), and only under AS_ALP. Three sizes of detail: weather over all of it, the tile of its
// stuff (tiles.ts), and a finer one near by. How a thing lies, which way its grain runs and where its ends are says `on` (axes.ts); how high over the ground it is, and whether something is over it, the picture from above.
import { ALP, type AlpStuff } from '../../alp/stuff'
import { TILES, tileNo, type Tile } from './tiles'

const n1 = (v: number): string => (Number.isInteger(v) ? `${v}.` : `${v}`)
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
  cut: ['board', 0.8, 'fibre', 1, 'along', 0.5, 0.7, [0.08, 12, 0.12, 0.05]],
  shingle: ['split', 1, 'fibre', 1, 'down', 1, 1, [0.12, 14, 0.12, 0.02]],
  bark: ['bark', 1, 'grit', 1.2, 'along', 1, 0.8, [0.05, 9, 0.12, 0]],
  rock: ['rock', 1, 'grit', 1, 'round', 1, 0.9, [0.09, 11, 0.06, 0]],
  wall: ['wall', 1.7, 'grit', 1, 'down', 1, 0.8, [0.07, 10, 0.06, 0]],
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
  tin: ['patina', 1.6, 'grit', 0.6, 'round', 1, 0.08, [0.8, 30, 0.05, 0]],
  rope: ['hair', 0.7, 'fibre', 0.5, 'along', 0.7, 0.8, [0.05, 8, 0.6, 0.2]],
  wool: ['straw', 0.16, 'moss', 0.5, 'round', 0.7, 0.35, [0.02, 6, 1, 0.5]],
  feather: ['hair', 0.8, 'fibre', 0.5, 'along', 0.6, 0.6, [0.16, 14, 0.7, 0.5]],
  hide: ['hair', 0.36, 'hair', 0.15, 'along', 0.4, 0.4, [0.14, 12, 0.75, 0.2]],
  fur: ['hair', 0.8, 'hair', 0.3, 'along', 1, 0.8, [0.06, 8, 1, 0.4]],
  horn: ['fibre', 1.4, 'fibre', 0.5, 'along', 0.4, 0.3, [0.6, 34, 0.2, 0.4]],
  eye: ['patina', 1, 'grit', 1, 'round', 0, 0, [1.6, 160, 0, 0.1]],
  snow: ['soil', 1.3, 'grit', 1.4, 'round', 0.34, 0.8, [0.1, 16, 0.3, 0.5]],
  ice: ['rock', 0.7, 'patina', 1, 'round', 0.2, 0.3, [1.7, 120, 0.1, 0.45]],
  shell: ['fibre', 1.1, 'grit', 0.5, 'along', 0.12, 0.14, [0.55, 38, 0.16, 0.5]],
  clay: ['patina', 1.6, 'grit', 0.8, 'round', 0.3, 0.45, [0.06, 9, 0.12, 0.03]],
  glass: ['patina', 1, 'grit', 1, 'round', 0.12, 0, [1.5, 110, 0.1, 0.2]],
  dew: ['patina', 1, 'grit', 1, 'round', 0, 0, [1.9, 180, 0, 0.7]],
  glow: ['patina', 1, 'grit', 1, 'round', 0, 0, [0, 8, 0, 0]],
  // (These two have looks of their own, grove/ and grown.ts: only from afar they take the light like bark and like any leaf.)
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
}
const FIRST = Math.min(...Object.values(ALP)), NAMES = Object.keys(ALP) as AlpStuff[], COUNT = Math.max(...Object.values(ALP)) - FIRST + 1
const rows = [...Array(COUNT).keys()].map((i) => ROWS[NAMES.find((n) => ALP[n] === i + FIRST)!])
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
vec4 alps(int i, vec2 q, vec2 qx, vec2 qy, float size){ vec2 m=ALPS[i].xy*size; return textureGrad(alpine,vec3(q/m,float(i)),qx/m,qy/m); }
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
  vec3 kind_=who<.5?pale:who<.82?map_:mix(pale*.92,gold,step(.25,sunny));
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
${vec4s('ROWA', (r) => [tileNo(r[0]), r[1], tileNo(r[2]), r[3]])}
${vec4s('ROWB', (r) => [LIES.indexOf(r[4]), r[5], r[6], 0])}
${vec4s('ROWF', (r) => r[7])}
void alpineLook(int k, vec3 q3, vec3 m3, vec4 on, float own, vec3 p, vec3 way, float far, inout vec3 n, inout vec3 c, inout vec4 how, inout float open_, inout float beam_, inout vec3 gleam){
  int row=k-${FIRST};
  vec4 A=ROWA[row], B=ROWB[row];
  how=ROWF[row];
  vec3 N0=n, px=dFdx(p), py=dFdy(p), am=abs(m3);
  int ta=int(A.x+.5), tb=int(A.z+.5), lies=int(B.x+.5);
  bool end_=on.z<0., side_=on.z>0.&&on.w>0., tube_=on.w<0.;
  vec2 size=abs(on.zw);
  // A shingle that somebody has laid down by itself; what is larger is a roof of them.
  bool one_=k==A_SHINGLE&&(end_||on.z>0.&&size.x<6.8);
  if(one_) lies=0;
  // No tree is as thick as a gable: such a face is timbers one over the other, and so is any side that is too wide for one.
  if(end_&&k<=A_BOARD&&max(size.x,size.y)>8.) end_=false;
  bool many_=k<=A_BOARD&&!end_&&(on.z<=0.&&on.w>=0.||side_&&size.y>6.6);
  // How it lies: metres along the grain and across it.
  vec2 q, q2=vec2(0.), down=vec2(0.,1.);
  float two=0.;
  vec3 hd=vec3(1.,0.,0.), dd=vec3(0.,0.,1.);
  vec3 dn=vec3(0.,-1.,0.);
  if(lies==1&&on.z!=0.){
    // Which of its two ways is down: there the rows lie one below the other.
    vec2 d_=runs(dn-n*dot(dn,n),n,dFdx(on.xy),dFdy(on.xy),px,py);
    q=abs(d_.x)>abs(d_.y)?on.yx*vec2(1.,sign(d_.x+1e-5)):on.xy*vec2(1.,sign(d_.y+1e-5));
    q+=vec2(own*41.,own*7.);
  }else if(lies==1){
    float l=length(m3.xz), turn_=floor(atan(m3.z,m3.x)*10.186+.5)/10.186;
    if(l>.12){ hd=vec3(sin(turn_),0.,-cos(turn_)); dd=cross(hd,m3); if(dd.y>0.) dd=-dd; q=vec2(dot(q3,hd),am.y>.3?dot(q3,normalize(vec3(cos(turn_)*am.y,-l,sin(turn_)*am.y))):-q3.y); }
    else q=q3.xz;
  }else if(lies==0&&on.z!=0.&&!(many_&&!side_)){
    q=on.xy;
    if(tube_) q.y=on.y/size.y*max(1.,floor(size.y/(ALPS[ta].y*A.y)+.5))*ALPS[ta].y*A.y;
  }else if(lies==0) q=am.y>.8?q3.xz:am.x>am.z?q3.zy:q3.xy;
  else{
    // From the side it looks to most, and from the next.
    q=am.y>=am.x&&am.y>=am.z?q3.xz:am.x>am.z?q3.zy+17.3:q3.xy+31.7;
    float a=max(am.x,max(am.y,am.z)), z=min(am.x,min(am.y,am.z)), b=am.x+am.y+am.z-a-z;
    bvec3 second=bvec3(am.x==b,am.y==b,am.z==b);
    q2=second.y?q3.xz:second.x?q3.zy+17.3:q3.xy+31.7;
    two=.5*smoothstep(.62,1.,b/max(a,1e-3));
  }
  // Each thing has a stretch of the tile of its own, and each of its sides; and in a wall every sixth course begins somewhere else.
  vec2 stretch=lies==1?vec2(k==A_WALL?whoIs(vec2(floor(q.y/(ALPS[ta].y*A.y)),3.)).x*31.:0.,0.):vec2(own*41.3,own*23.9)+(on.z!=0.&&!tube_?vec2(dot(sign(m3)*step(.5,am),vec3(5.1,9.7,14.9)),dot(sign(m3)*step(.5,am),vec3(.7,1.9,1.3))):vec2(0.));
  vec2 qx=dFdx(q), qy=dFdy(q), rx=dFdx(q2), ry=dFdy(q2);
  if(length(qx)+length(qy)>3.*(length(px)+length(py))+1e-6){ qx=vec2(length(px),0.); qy=vec2(0.,length(py)); }
  vec2 sunq=runs(key-n*dot(key,n),n,qx,qy,px,py)/max(dot(n,key),.1), dq=runs(vec3(0.,-1.,0.),n,qx,qy,px,py);
  // The weather: big and soft over all of it.
  vec3 big=blots(p.xz/27.+p.y*vec2(.021,.033)), mid=blots(vec2(p.x+p.z*.7,p.y*.6-p.z*.8)/6.3+own*3.);
  float near_=1.-smoothstep(9.,22.,far), sunny=smoothstep(-.1,.7,dot(N0,normalize(vec3(key.x,.35,key.z))));
  // How high it stands over what lies beside it, and whether something keeps the rain off.
  float foot_=9.;
  // Timber that nobody has let stand in the rain is given in the colour of honey: that is how whoever builds says it.
  float most_=max(c.r,max(c.g,c.b)), roofed=k<=A_SHINGLE?smoothstep(.34,.5,(most_-min(c.r,min(c.g,c.b)))/max(most_,.02)):0.;
  if(overhead.z>0.){
    vec2 o=(p.xz+N0.xz*.7-overhead.xy)/overhead.z;
    float out_=max(abs(o.x),abs(o.y));
    if(out_<.95&&N0.y<.8){
      // The picture from above ends somewhere: towards its edge nothing changes any more.
      foot_=mix(max(p.y-textureLod(above,o*.5+.5,1.).a,0.),9.,smoothstep(.6,.94,out_));
    }
  }
  float damp=exp(-foot_*.9)*(1.-.5*sunny), north=(1.-sunny)*(1.-roofed), up_=max(N0.y,0.);
  float bright_=max(dot(c,vec3(.3,.59,.11)),.02), edge=9.;
  vec2 bend=vec2(0.);
  vec3 id=whoIs(vec2(own*911.+3.,own*377.+1.));
  float chip=0.; // in what is broken or dug out

  // ---- what has pieces of its own on it
  float butt=9., seam_=9.;
  if(many_){
    float high_=k==A_BEAM?3.3:3., row_=floor(q.y/high_), f=q.y-row_*high_;
    id=whoIs(vec2(row_+own*50.,own*31.+9.));
    seam_=min(f,high_-f)+.03*(mid.g-.5);
    edge=max(seam_,0.);
    bend=vec2(0.,(f*2.<high_?-1.:1.)*1.1*pow(1.-smoothstep(0.,.22,seam_),2.));
    stretch+=id.xy*vec2(31.,13.);
  }
  if(k==A_SHINGLE&&!one_){
    // Row over row, no two as wide or as long. The one above lies on the one below, and its end throws a shadow there.
    float r=floor(q.y/4.5), x=q.x/2.5;
    vec3 me=vec3(0.);
    float ends_=0., sides=0.;
    for(int i=0;i<2;i++){
      float rr=r-1.+float(i), xx=x+whoIs(vec2(rr,7.)).x*9., cc=floor(xx), f=xx-cc;
      float l=(whoIs(vec2(cc,rr)).x-.5)*.56, rgt=(whoIs(vec2(cc+1.,rr)).x-.5)*.56;
      if(f<l){ cc-=1.; f+=1.; rgt=l; l=(whoIs(vec2(cc,rr)).x-.5)*.56; }
      else if(f>1.+rgt){ cc+=1.; f-=1.; l=rgt; rgt=(whoIs(vec2(cc+1.,rr)).x-.5)*.56; }
      vec3 w_=whoIs(vec2(cc*1.7+.3,rr*2.3+.9));
      float e=(rr+1.)*4.5+.5*w_.y*w_.y+.05*(mid.g-.5)+.07*sin(xx*9.+w_.x*20.);
      if(i==0){ butt=q.y-e; if(butt<0.){ me=w_; sides=min(f-l,1.+rgt-f)*2.5; ends_=-butt; id=w_; edge=min(sides,ends_); bend=vec2(f-l<1.+rgt-f?-1.:1.,1.); break; } }
      else { id=w_; sides=min(f-l,1.+rgt-f)*2.5; ends_=e-q.y; edge=min(sides,ends_); bend=vec2(f-l<1.+rgt-f?-1.:1.,1.); }
    }
    bool top_=butt<0.;
    butt=top_?9.:butt;
    // Where it is thick enough to stand in the sun, and where it lies in the dark under the next.
    float gap_=1.-smoothstep(.02,.07,sides);
    beam_*=1.-(1.-smoothstep(.75,1.15,butt/max(.42*max(-sunq.y,0.),.03)))*step(.0,-sunq.y);
    open_*=(.35+.65*smoothstep(0.,.5,butt))*(1.-.75*gap_);
    beam_*=1.-.9*gap_;
    // Each has warped in its own way: its middle lies low and its sides stand up, or the other way round.
    float cup=(id.x-.5)*.5;
    bend=vec2(bend.x*cup*(1.-smoothstep(0.,1.1,sides))+(id.y-.5)*.12,(id.z-.5)*.1+.55*(1.-smoothstep(0.,.1,ends_)));
    stretch=id.xy*vec2(29.,11.);
    q=q.yx; qx=qx.yx; qy=qy.yx; bend=bend.yx; dq=dq.yx; sunq=sunq.yx;
    roofed=0.;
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
  float deep=DEEPS[ta]*A.y*B.y;
  vec2 slope=leans(t,ta)*B.y;
  vec4 f=vec4(.5);
  if(near_>0.||tb==T_MOSS) f=mix(vec4(.5),alps(tb,q*1.03+stretch.yx,qx,qy,A.w),near_);
  slope+=leans(f,tb)*B.z*.8;
  bool stone_=k==A_ROCK||k==A_WALL||k==A_FLAG;
  if(two>0.&&!(k==A_WOOL)){
    t2=alps(ta,q2+stretch,rx,ry,A.y);
    vec3 n2=tilted(n,leans(t2,ta)*B.y+leans(f,tb)*B.z*.8,rx,ry,px,py);
    // Whichever stands out further is seen: two stones, and never a mixture of them.
    float w=smoothstep(-.12,.12,two-.5+(t2.a-t.a)*.8);
    n=tilted(n,slope,qx,qy,px,py);
    n=normalize(mix(n,n2,w)+1e-5);
    t=mix(t,t2,w);
  }else n=tilted(n,slope+bend,qx,qy,px,py);
  if(film.y>1.5&&far<34.&&deep>.03&&dot(N0,key)>.02&&(k==A_SHINGLE||k==A_BARK||k==A_ROCK||k==A_WALL||k==A_FLAG||k==A_SOIL||k==A_MOSS||k==A_STRAW||k==A_FUR)) beam_*=mix(1.,raked(ta,t,q+stretch,sunq,qx,qy,A.y,deep),1.-smoothstep(22.,34.,far));
  float hollow=k<=A_CUT?0.:1.-smoothstep(.1,.62,t.a), fine=f.b-.5;

  // ---- what it looks like
  if(k<=A_SHINGLE){
    // Timber. What the rain gets at is silver, in streaks along the grain; what it does not is still brown, and under a roof the colour of honey.
    bool fresh=k==A_CUT;
    vec3 air_=blots(q/39.+own*3.);
    float weight=(1.-roofed)*(fresh?.35:1.), rain=weight*smoothstep(.11,.8,(k==A_SHINGLE?.5+.9*(t.b-.4):t.a)+.66*(air_.r-.5)+.2*sunny+.21*up_+.23*(id.y-.5)+.25*(f.a-.5)+(k==A_BEAM?.06:-.04));
    vec3 dry=mix(vec3(.92,.984,1.06)*(.082+bright_),vec3(.56,.57,.585),.35), warm_=c*mix(vec3(.79,.82,.91),vec3(1.1,.95,.76),max(roofed,fresh?.7:0.));
    vec3 col=mix(warm_,dry,rain*.96)*(.8+.27*id.x+.24*(air_.g-.5));
    if(end_&&k!=A_SHINGLE){
      // Cut across: rings round a heart that does not lie in the middle, checks from it outwards, the marks of the saw.
      vec2 o=on.xy-(id.xy-.5)*size*.34, w_=blots(on.xy/2.6+own*7.).rg-.5;
      float r=length(o)*(1.+.07*w_.x)+.02*w_.y, an=atan(o.y,o.x+1e-5);
      float age=r*(15.+5.*id.z)+2.4*(blots(vec2(r*.8,own*5.)).g-.5)+.8*(blots(vec2(r*3.1,own*7.)).b-.5), ring=fract(age), blur=fwidth(r)*20.;
      float dark=smoothstep(.3,.86,ring)*(1.-smoothstep(.92,1.,ring));
      dark=mix(dark,.28,smoothstep(.3,.9,blur));
      // Three to five checks, none like the next: one of them goes to the heart.
      float many=3.+floor(id.x*2.9), sector=an/6.28319*many+.06*w_.x+id.z, cs=floor(sector), nth=mod(cs+20.*many,many);
      vec3 cw=whoIs(vec2(nth+2.,own*70.+1.));
      float reach=min(size.x,size.y)*.5, at_=fract(sector)-.5-.6*(cw.x-.5), from_=nth<.5?.02:.25+.5*cw.z;
      float wide_=(nth<.5?.032:.026*cw.y+.004)*(.6+.8*blots(vec2(r*.9,cw.x*7.)).r)*smoothstep(from_,1.05,r/reach);
      float gap_=abs(at_+.004*sin(r*9.+cw.x*20.)+.002*sin(r*31.))*6.28319/many*r, split=(1.-smoothstep(wide_*.6,wide_+.008+fwidth(r),gap_))*step(.003,wide_);
      vec2 saw=vec2(dot(on.xy,vec2(.94,.34)),dot(on.xy,vec2(-.34,.94)));
      float cutmarks=(blots(vec2(saw.x*1.9,saw.y*.07)).b-.5)*near_;
      col=mix(c*vec3(1.12,.98,.78),col*vec3(.96,.93,.9),fresh?.32+.3*rain:.86);
      col*=(1.06-.46*dark)*(1.+.2*cutmarks+.25*fine);
      col*=mix(vec3(1.),vec3(.82,.68,.55),.7*exp(-r*2.6));
      col=mix(col,vec3(.07,.045,.03),max(split,.8*(1.-smoothstep(.0,.05,r))));
      float rim=reach-max(abs(on.x)/size.x,abs(on.y)/size.y)*2.*reach;
      col*=mix(.7,1.,smoothstep(0.,.22,rim+.1*w_.y));
      n=normalize(N0+(n-N0)*.35);
      n=tilted(n,vec2(.34,.12)*cutmarks+normalize(o+1e-4)*(dark-.3)*.16*near_,qx,qy,px,py);
      open_*=1.-.75*split; beam_*=1.-split;
      hollow=0.;
    }else{
      if(k==A_SHINGLE){
        col*=mix(vec3(.56,.46,.38),vec3(1.16),smoothstep(.2,.74,t.b))*(1.+1.3*fine);
        col=mix(vec3(.045,.03,.022),col,smoothstep(.06,.24,t.b));
        open_*=mix(.3,1.,smoothstep(.02,.4,t.a));
      }else{
        col*=max(.115,1.+1.52*(t.b-.5)+1.45*fine);
        open_*=mix(.4,1.,smoothstep(.12,.42,t.b));
      }
      if(many_){ float gap_=1.-smoothstep(.015,.06,seam_); col=mix(col,vec3(.05,.036,.028),gap_*.9); open_*=1.-.7*gap_; }
      if(k==A_BOARD&&side_&&size.y>1.3&&size.y<6.&&size.x>4.){
        // Two nails near each end, and what the rain has washed out of them.
        vec2 at_=vec2(on.x*2.<size.x?.85:size.x-.85,on.y*2.<size.y?size.y*.24:size.y*.76)+(id.xy-.5)*.16, o=on.xy-at_;
        float r=length(o), g=length(dq);
        if(g>.3){ vec2 dn=dq/g; float a=dot(o,dn), b=abs(dot(o,vec2(-dn.y,dn.x))+.03*sin(a*7.)); col=mix(col,vec3(.2,.13,.09),.62*(1.-smoothstep(.03,.12,b))*step(0.,a)*exp(-a*.9)*(1.-roofed*.7)); }
        float head=1.-smoothstep(.1,.115+fwidth(r),r);
        col=mix(col*(1.-.6*(1.-smoothstep(.1,.24,r))),vec3(.2,.16,.14)*(.7+f.b),head);
        n=normalize(mix(n,N0,head));
        n=tilted(n,o/.11*.7*head,qx,qy,px,py);
        how.xy=mix(how.xy,vec2(.6,30.),head);
      }
      // Hands, feet and ropes go over the edges.
      col*=1.+.2*(1.-smoothstep(.0,.16,edge))*(k==A_SHINGLE?0.:1.);
    }
    // Black where the water stands, green where it never dries.
    float wetness=clamp(damp*1.15+.35*north+.55*(big.r-.5)+.5*(mid.g-.5)-.12,0.,1.)*(1.-roofed);
    col=mix(col,col*vec3(.5,.49,.45),smoothstep(.25,.95,wetness)*.8);
    float algae=smoothstep(.42,.95,wetness+(k==A_SHINGLE?.4*hollow:.5*(.5-t.b))+.35*fine)*(fresh?.3:1.);
    // High up on the sunny side nothing grows on it.
    algae*=clamp(damp*2.+north*.8,0.,1.);
    if(k==A_SHINGLE) algae=max(algae*.6,smoothstep(.55,.85,.62*north+.75*(big.b-.5)+.8*(mid.r-.5)+.5*(1.-smoothstep(0.,.5,min(edge,butt)))+.3*hollow));
    float tuft=algae*smoothstep(.2,.6,algae+.3*(f.b-.5));
    vec4 l=near_>0.||k==A_SHINGLE||k==A_BEAM?alps(T_LICHEN,q*.93+stretch*1.7,qx,qy,.8):vec4(0.);
    float r_=0.;
    if(!fresh&&!end_) col=lichened(col,l,(.36*rain*smoothstep(.45,.75,big.b*.6+mid.b*.4)+(k==A_SHINGLE?.16:0.))*step(roofed,.5),sunny*step(.6,id.y),r_);
    col=mix(col,mix(vec3(.2,.25,.09),vec3(.42,.47,.16),clamp(f.b*1.2-.1,0.,1.))*(.7+.5*t.b),tuft*.68);
    how.z=mix(how.z,.6,tuft); how.w=mix(how.w,.4,tuft);
    how.x*=.4+1.1*t.b*(1.-tuft);
    c=col;
  }else if(k==A_BARK){
    vec3 grey=mix(vec3(.5,.47,.44),vec3(.56,.55,.52),id.x)*(.55+bright_), red=c*vec3(1.2,.9,.74);
    vec3 col=mix(red*.95,grey,smoothstep(.3,.72,t.b+.5*(mid.g-.5)+.3*(big.r-.5)));
    col*=mix(.32,1.22,smoothstep(.02,.75,t.b))*(1.+1.1*fine);
    col=mix(vec3(.05,.035,.028),col,smoothstep(.04,.42,t.a));
    open_*=mix(.28,1.,smoothstep(0.,.55,t.a));
    vec4 l=alps(T_LICHEN,q*.9+stretch,qx,qy,.9);
    float r_=0.;
    col=lichened(col,l,.52*smoothstep(.36,.72,big.b*.5+mid.b*.5)*smoothstep(.25,.6,t.a),0.,r_);
    // It climbs from the foot of the tree, on the side the sun never sees.
    float moss_=smoothstep(.52,.86,exp(-foot_*.14)*.6+.34*north+.75*(mid.r-.5)+.5*(big.g-.5)+.22*hollow-.05);
    col=mix(col,mix(vec3(.14,.2,.06),vec3(.4,.48,.14),clamp(.1+f.b*.9,0.,1.)),moss_*.9);
    how.z=mix(how.z,.7,moss_); how.w=.5*moss_;
    c=col;
  }else if(stone_){
    vec3 col=c, who=id;
    float d=t.b;
    if(k==A_WALL){
      // Each stone has come from somewhere else; between them it is dark, and there sit earth and moss.
      who=whoIs(vec2(floor(t.b*61.+.5),floor((q.x+stretch.x)/(9.*A.y))*3.+floor(q.y/(6.*A.y))*7.));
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
        d=d*.62+g.b*.38+.24*(g.b-.5);
        n=tilted(n,leans(g,T_ROCK).yx*.6,qx,qy,px,py);
      }
    }
    col*=mix(.56,1.4,smoothstep(.14,.86,d))*(1.+(k==A_FLAG?.55:.85)*fine);
    // Rust runs out of some of it, and quartz through some.
    col=mix(col,col*vec3(1.14,.95,.76),(k==A_WALL?.25:.5)*smoothstep(.56,.74,mid.g*.6+big.b*.4));
    float r_=0., much=k==A_FLAG?.2:.52;
    vec4 l=mix(alps(T_LICHEN,q+stretch*.7,qx,qy,1.),vec4(.5,.5,0.,0.),chip);
    // It likes the stones that lie open, and grows for a hundred years where nobody treads.
    col=lichened(col,l,much*smoothstep(.36,.66,big.g*.35+mid.b*.4+.25*who.y+.12*up_)*(1.-damp*.7)*(1.-roofed*.6)*(k==A_FLAG?smoothstep(.1,.7,edge<8.?1.-edge*.6:.0):1.),sunny,r_);
    col=mix(col,col*vec3(.52,.5,.46),smoothstep(.2,.9,damp+.4*(mid.r-.5))*.75);
    float moss_=smoothstep(.5,.78,.75*damp+.3*north+.42*hollow+.28*up_*(1.-sunny*.4)+.62*(big.b-.5)+.5*(mid.g-.5)-(k==A_FLAG?.2:.06));
    vec3 green_=mix(vec3(.13,.19,.055),vec3(.43,.5,.15),clamp(f.b*1.1+.25*(t.b-.5),0.,1.));
    if(moss_>0.&&near_>0.){ vec4 m=alps(T_MOSS,q,qx,qy,1.); green_=mix(vec3(.1,.15,.04),vec3(.45,.52,.15),smoothstep(.12,.8,m.b)); n=normalize(mix(n,tilted(N0,leans(m,T_MOSS)*.8,qx,qy,px,py),moss_*near_)); }
    col=mix(col,green_,moss_*.94);
    how=mix(how,vec4(.02,8.,.7,.5),moss_);
    if(k==A_FLAG) how.x*=.5+1.1*smoothstep(.4,.7,t.a);
    c=col;
  }else if(k==A_MOSS){
    float tip_=clamp(t.b*1.05+.5*fine,0.,1.);
    vec3 dark=c*vec3(.34,.42,.3), light_=c*vec3(1.42,1.26,.86)+vec3(.05,.045,0.);
    vec3 col=mix(dark,light_,smoothstep(.14,.82,tip_+.35*(big.g-.5)));
    // Here it is thirsty, and there it has fruit: a red breath over the green.
    col=mix(col,vec3(bright(col))*vec3(1.5,1.12,.52),.55*smoothstep(.55,.75,big.r*.6+mid.b*.4));
    c=mix(col,col*vec3(1.35,.85,.6),.35*smoothstep(.62,.75,mid.g));
    open_*=mix(.3,1.,smoothstep(.0,.55,t.a));
  }else if(k==A_SOIL){
    float stone2=step(.8,t.b);
    vec3 col=c*mix(.6,1.32,clamp(t.b*1.2,0.,1.))*(1.+.8*fine);
    col=mix(col,mix(vec3(.5,.47,.43),vec3(.64,.6,.54),fract(t.b*37.))*(1.+.6*fine),stone2);
    c=col*mix(1.,.68,smoothstep(.4,.7,big.g*.5+mid.r*.5));
    open_*=mix(.5,1.,smoothstep(.2,.6,t.a));
  }else if(k==A_BRASS||k==A_IRON||k==A_TIN){
    // Dull where nobody touches it, bright where hands and ropes go: on what stands out.
    float round_=clamp(length(fwidth(N0))/max(length(px)+length(py),1e-5)*.25,0.,1.);
    float worn=smoothstep(k==A_BRASS?.2:.36,k==A_BRASS?.95:.72,t.b*.7+.34*round_+.16*up_+.2*(mid.r-.5)+.05);
    if(k==A_BRASS){
      vec3 dull=c*vec3(.44,.38,.3), hot=c*vec3(1.12,1.,.72);
      vec3 col=mix(dull,hot,worn);
      float green2=smoothstep(.55,.85,(1.-t.b)*.8+.3*(1.-t.a)+.35*damp+.25*(mid.g-.5))*(1.-worn);
      col=mix(col,vec3(.3,.44,.36),green2*.6);
      gleam=mix(c*vec3(.8,.66,.42),vec3(1.5,1.12,.52)*(.6+.55*bright_),worn)*(1.-.75*green2);
      how.xy=mix(vec2(.42,16.),vec2(1.35,74.),worn)*(1.-.5*green2);
      c=col*mix(.8,.5,worn);
    }else if(k==A_IRON){
      float rust=smoothstep(.42,.72,(1.-t.b)*.72+.4*(mid.g-.5)+.2*(1.-t.a)+.12*north+.12);
      c=mix(c*(.8+.5*fine),mix(vec3(.3,.13,.055),vec3(.5,.25,.1),clamp(f.b+.3*(mid.r-.5),0.,1.)),rust*.86);
      gleam=vec3(.72,.7,.68)*(1.-.9*rust);
      how.xy=mix(vec2(.62,26.),vec2(.06,8.),rust)*(.7+.6*worn);
    }else{
      c*=mix(.62,.94,worn)*(1.+.22*(t.b-.5));
      gleam=vec3(.86,.89,.92)*mix(.5,1.1,worn);
      how.xy=mix(vec2(.5,14.),vec2(.95,40.),worn);
      c=mix(c,c*vec3(.8,.72,.62),.6*smoothstep(.6,.9,1.-t.b+.3*damp));
    }
  }else if(k==A_STRAW){
    // Under the stalks one sees more stalks, in the dark.
    vec4 under_=alps(T_STRAW,q*1.31+stretch+7.7,qx*1.31,qy*1.31,A.y);
    float all_=t.b<.12?.1+.5*under_.b:t.b;
    vec3 col=c*mix(vec3(.42,.34,.24),vec3(1.32,1.24,1.02),smoothstep(.04,.95,all_))*(1.+.7*fine);
    c=mix(col,col*vec3(.82,.92,.62),.5*smoothstep(.5,.7,mid.g));
    open_*=mix(.24,1.,smoothstep(0.,.7,t.a));
    how.x*=.3+t.b;
  }else if(k==A_ROPE){
    // Three strands, one round the other.
    float w_=tube_?size.y:max(size.y,.4), turn_=on.y/w_, s=turn_*3.+on.x/(w_*1.15), f_=fract(s)-.5;
    float round_=sqrt(max(1.-f_*f_*3.6,0.)), yarn=fract(turn_*3.*7.-on.x/(w_*.42)*1.)-.5;
    n=tilted(N0,(leans(t,ta)*.5+vec2(1./(w_*1.15),3./w_)*w_*.32*f_*1.6+vec2(-.12,.2)*yarn*near_)*1.,qx,qy,px,py);
    c*=mix(.34,1.14,round_)*(1.+.5*fine+.12*yarn*near_)*(.9+.3*(mid.g-.5));
    open_*=mix(.35,1.,round_);
    beam_=mix(.4,1.,smoothstep(.2,.6,round_));
  }else if(k==A_PETAL){
    // Fine ribs from its foot to its rim, and between them it is thin.
    c*=1.+.22*(t.b-.5)+.14*(mid.g-.5);
    c=mix(c,c*c*1.15,.3*(1.-t.b));
    how.w=1.05-.25*(1.-t.b);
  }else if(k==A_LEAF){
    float vein=t.b;
    c*=mix(1.02,.94,t.a)*(1.+.3*(big.g-.5)+.25*(mid.r-.5));
    c=mix(c,c*1.12+vec3(.09,.1,.035),smoothstep(.2,.95,vein)*.62);
    // Somebody has eaten of it, and the sun has dried it there.
    c=mix(c,vec3(.52,.42,.16),.55*smoothstep(.7,.8,mid.g*.7+big.r*.3));
    how.w=mix(.95,.6,vein);
    how.x*=.7+.6*mid.b;
  }else if(k==A_STALK){
    c*=1.+.3*(t.b-.5)+.2*fine;
    c=mix(c,c*vec3(1.2,.86,.72),.45*smoothstep(.5,.75,mid.g));
  }else if(k==A_SKIN){
    c*=1.+.14*(t.b-.5)+.12*(mid.g-.5)+.16*fine;
    c=mix(c,c*vec3(.86,.72,.55),.5*smoothstep(.62,.7,f.b)*near_*.6);
    how.x*=.8+.5*t.b;
  }else if(k==A_SHELL){
    c*=1.+.14*(t.b-.5)+.08*fine;
    how.x*=.8+.4*mid.g;
  }else if(k==A_CLAY){
    // Lime has come through it, and where it stands it is green.
    c*=.92+.24*(t.b-.5)+.4*fine;
    c=mix(c,vec3(.8,.74,.66),.55*smoothstep(.5,.78,mid.g*.6+t.b*.4+.1*damp));
    c=mix(c,vec3(.24,.28,.12),.75*smoothstep(.35,.9,damp+.4*north-.1+.4*(mid.r-.5)));
  }else if(k==A_HORN){
    c*=.8+.5*t.b+.2*fine;
  }else if(k==A_WOOL){
    c*=mix(.62,1.14,smoothstep(.05,.8,t.b))*(1.+.3*fine)*(1.+.16*(mid.g-.5));
    open_*=mix(.5,1.,smoothstep(0.,.7,t.a));
  }else if(k==A_HIDE||k==A_FUR||k==A_FEATHER){
    float deep_=k==A_HIDE?.45:1.;
    c*=mix(1.-.42*deep_,1.+.2*deep_,smoothstep(.1,.85,t.b))*(1.+.4*fine*deep_)*(1.+.22*(mid.g-.5));
    open_*=mix(.55,1.,smoothstep(.05,.7,t.a));
  }else if(k==A_SNOW){
    // Old snow: grains, soft hollows, a little dust of the summer on it.
    c=mix(c,vec3(.62,.58,.52),.3*smoothstep(.5,.75,big.g*.5+mid.r*.5)*(1.-.4*up_));
    // It has thawed and frozen again: it is of grains, and blue where it lies deep.
    c*=(.96+.3*fine)*mix(vec3(.8,.9,1.04),vec3(1.),smoothstep(.2,.6,t.a+.3*(mid.g-.5)));
    vec2 g=floor(q*21.);
    vec3 h=whoIs(g);
    how.x+=6.*step(.965,h.x)*step(.9,fract(h.y+dot(way.xz,vec2(5.,3.))))*(1.-smoothstep(5.,16.,far));
  }else if(k==A_DEW){
    // One sees through it, upside down: the sky lies at its foot and the ground at its top.
    float down_=smoothstep(-.7,.75,N0.y+.25*dot(way,vec3(0.,1.,0.)));
    c=mix(vec3(.72,.82,.92),c*c*.35,down_);
    c=mix(c,vec3(.06,.08,.05),.6*pow(1.-clamp(-dot(N0,way),0.,1.),2.)*down_);
  }else if(k==A_ICE){
    // Clear, with white threads and clouds in it; at its rim one looks along inside of it and it is dark.
    float white_=smoothstep(.56,.8,t.b*.5+mid.g*.55), e_=clamp(-dot(N0,way),0.,1.);
    c=mix(c*mix(vec3(.2,.3,.34),vec3(.52,.68,.74),e_),vec3(.86,.93,.97),max(white_*.8,1.-smoothstep(.0,.05,abs(t.a-.42))));
  }
  if(k!=A_BRASS&&k!=A_IRON&&k!=A_TIN) gleam=vec3(1.);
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
