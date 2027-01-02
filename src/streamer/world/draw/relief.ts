// What things are made of, close to: for each material a tile with the slope of its height in red and green, how light it is in blue and how much it shines in alpha. The graphics
// card paints them once, while the page loads, so each may be as rich as one likes; its smaller copies level out by themselves, and nothing glitters far away.
import { compiled, FULL, openTexture, pass, whole, type GL } from './gpu'

/** Each tile: metres it covers, and the steepest slope it can keep (1 is 45 degrees; the less, the finer the steps). In the order of the stack. */
export const RELIEFS = {
  wear: [9, 0.12], plastic: [4, 0.1], card: [4, 0.12], flute: [1, 1], folder: [6, 0.12], crumple: [4, 0.8], wood: [4, 0.25], end: [1, 0.4], tape: [3.2, 0.2],
  rubber: [2, 0.14],
  sand: [6, 0.4], road: [4, 0.5], metal: [4, 0.12], cloth: [1, 0.6], stone: [5, 0.8], paper: [5, 0.15],
  broken: [4, 0.5],
} as const satisfies Record<string, readonly [metres: number, steep: number]>
export type Relief = keyof typeof RELIEFS
const NAMES = Object.keys(RELIEFS) as Relief[]
export const layerOf = (name: Relief): number => NAMES.indexOf(name)

/** `p` runs from 0 to 1 over the tile and `size` is how many metres that is; everything here comes out on the other side where it went in. `n` is a whole number of cells to a side. */
export const TOOLS = `
uvec3 mixed(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
/** Three numbers from 0 to 1 for a cell. */
vec3 rnd(ivec2 c, ivec2 n, int seed){ c=((c%n)+n)%n; return vec3(mixed(uvec3(uint(c.x),uint(c.y),uint(seed)))>>8u)/16777215.; }
/** Smooth hills, 0 to 1, with n.x by n.y cells: longer in one direction than in the other if one likes. */
float hills(vec2 p, ivec2 n, int seed){
  vec2 q=p*vec2(n), f=fract(q);
  ivec2 c=ivec2(floor(q));
  f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(rnd(c,n,seed).x,rnd(c+ivec2(1,0),n,seed).x,f.x),mix(rnd(c+ivec2(0,1),n,seed).x,rnd(c+ivec2(1,1),n,seed).x,f.x),f.y);
}
/** The same five times over, each twice as fine and half as high. */
float rough(vec2 p, ivec2 n, int seed){
  float sum=0., k=.516;
  for(int i=0;i<5;i++){ sum+=k*hills(p,n,seed+i*17); k*=.5; n*=2; }
  return sum;
}
/** Cells: x how far to the middle of the nearest, y how far to the border with its neighbour, z and w two numbers of that cell; in cells. */
vec4 cells(vec2 p, ivec2 n, int seed, out vec2 middle){
  vec2 q=p*vec2(n);
  ivec2 c=ivec2(floor(q));
  vec2 f=fract(q), best=vec2(0.);
  float d=9., edge=9.;
  vec3 who=vec3(0.);
  for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){
    vec3 r=rnd(c+ivec2(i,j),n,seed);
    vec2 o=vec2(i,j)+r.xy-f;
    float l=dot(o,o);
    if(l<d){ d=l; best=o; who=r; }
  }
  for(int j=-2;j<3;j++) for(int i=-2;i<3;i++){
    vec2 o=vec2(i,j)+rnd(c+ivec2(i,j),n,seed).xy-f, w=o-best;
    if(dot(w,w)>1e-4) edge=min(edge,dot(.5*(best+o),w/length(w)));
  }
  middle=best;
  return vec4(sqrt(max(d,0.)),edge,fract(who.z*7.3),who.z);
}
vec4 cells(vec2 p, ivec2 n, int seed){
  vec2 middle;
  return cells(p,n,seed,middle);
}
float soft(float d, float width){ return 1.-smoothstep(0.,width,abs(d)); }
float taper(float t){ return smoothstep(0.,.13,min(t,1.-t)); }
// Metres above the centre of the face, a bleached ridge and its shadow, and the face's number.
vec3 facet(vec2 p, int n, int seed){
  vec2 to;
  vec4 f=cells(p,ivec2(n),seed,to);
  float turn=f.w*6.283185, d=f.y*4./float(n);
  float ridge=soft(d,.014)-.24*soft(d-.025,.026);
  // Let adjacent planes meet at the ridge instead of leaving a cliff a single texel wide.
  float height=dot(to,vec2(cos(turn),sin(turn)))*4./float(n);
  return vec3(clamp(height,-1.4*d,1.4*d),ridge,f.z);
}
float finger(vec2 p){
  vec2 q=vec2(p.x+.33*p.y,.73*p.y);
  float r=length(q), whorl=length(q+vec2(.02*cos(28.*q.y),-.016));
  return soft(r,.14)*smoothstep(-.48,.62,cos(whorl*254.));
}
/** The nearest of \`count\` straight strokes strewn over the tile: x metres from it, y how far along it (0 to 1), z a number of its own. \`way\` is where they point, \`wild\` how much they differ. */
vec3 strokes(vec2 p, float size, int count, float from, float to, float way, float wild, int seed){
  vec3 best=vec3(99.,0.,0.);
  for(int i=0;i<count;i++){
    vec3 r=rnd(ivec2(i,3),ivec2(4096),seed), s=rnd(ivec2(i,7),ivec2(4096),seed);
    float a=way+(s.x-.5)*wild, l=mix(from,to,s.y);
    vec2 d=vec2(cos(a),sin(a)), o=(fract(p-r.xy+.5)-.5)*size;
    float t=clamp(dot(o,d)/l+.5,0.,1.);
    float far=length(o-d*(t-.5)*l);
    if(far<best.x) best=vec3(far,t,r.z);
  }
  return best;
}
`

/** Each gives its height in metres, how light it is (.5 leaves the paint as it is) and how much it shines (.5 as the material says). */
const PAINTED: Record<Relief, string> = {
  plastic: `
  float peel=rough(p,ivec2(18),1)-.5;
  float rubbed=smoothstep(.55,.75,rough(p,ivec2(5),9));
  vec3 line=strokes(p,size,30,.2,1.4,0.,6.2832,13);
  float scratch=soft(line.x,.0035)*taper(line.y);
  float r=min(length(p-vec2(.24,.31)),length(p-vec2(.74,.31)))*size;
  float mark=soft(r,.058), lip=soft(abs(r-.046),.008);
  return vec3(.0026*peel-.0008*scratch-.002*mark+.0005*lip,
              .5+.05*scratch-.02*rubbed-.014*mark+.01*lip,.6-.25*scratch-.3*rubbed); `,

  card: `
  float fibre=hills(p,ivec2(72,310),2)+hills(p,ivec2(280,115),3)-1.;
  vec4 dot_=cells(p,ivec2(80),4);
  float fleck=soft(dot_.x,.19)*step(.85,dot_.w)*(dot_.z-.5);
  // 44 flutes in four metres, maximum slope .028. No stripe in the colour.
  float h=.0004*sin(276.46015*p.y)*smoothstep(.35,.7,hills(p,ivec2(3),5));
  vec3 fold=strokes(p+.002*fibre,size,5,.8,2.5,.4,5.6,9);
  float strength=taper(fold.y)*(.6+.4*fold.z), dent=soft(fold.x,.033)*strength;
  float lip=soft(abs(fold.x-.028),.014)*strength;
  vec2 o=(p-vec2(.24,.32))*vec2(16.,25.);
  float crush=soft(length(o)+.16*fibre,1.);
  float water=hills(p,ivec2(32),13);
  float ring=soft(abs(length(p-vec2(.68,.79))*size-.25+.018*(water-.5)),.014)*smoothstep(.2,.58,water);
  return vec3(h-.005*dent+.00065*lip-.012*crush,
              .5+.021*fibre+.25*fleck+.041*lip-.019*dent-.034*crush-.048*ring,.48-.09*crush); `,

  flute: `
  float fuzz=hills(p,ivec2(255,29),15)-.5;
  float a=69.11504*p.x+.14*(hills(p,ivec2(12,1),7)-.5);
  // The cross section is about .09 m thick. Measure across the wave, not vertically.
  float t=p.y-.5+.033*fuzz;
  float wave=(t-.32*sin(a))/length(vec2(1.,1.99*cos(a)));
  float d=min(abs(wave)-.066,.37-abs(t));
  float skin=1.-smoothstep(-.012,.012,d);
  float dark=.12-.065*soft(d,.09)+.025*t;
  return vec3(-.05*smoothstep(-.018,.035,d),mix(dark,.62+.07*fuzz,skin),.3); `,

  folder: `
  float tooth=hills(p,ivec2(80,390),13)+hills(p,ivec2(370,95),43)
             +hills(vec2(p.x+p.y,p.x-p.y),ivec2(60,205),7)-1.5;
  float bow=hills(p,ivec2(4),12)-.5;
  float dirt=smoothstep(.64,.84,rough(p,ivec2(7),5));
  vec3 crease=strokes(p,size,5,.4,2.7,.1,3.8,44);
  float cut=soft(crease.x,.019)*taper(crease.y);
  return vec3(.006*bow-.0016*cut,.503+.018*tooth-.036*dirt+.024*cut,.5-.1*dirt); `,

  crumple: `
  vec3 a=facet(p,4,12), b=facet(p,9,7), c=facet(p,19,9);
  float h=.21*a.x+.125*b.x+.06*c.x;
  float line=soft(abs(fract(8.*p.y+a.z+.22*b.z+.34*a.x)-.5),.035);
  return vec3(h,.498+.048*a.y+.019*b.y+.01*c.y-.056*line,.5-.36*line); `,

  wood: `
  float w=p.y+.03*hills(p,ivec2(2,3),1)+.01*hills(p,ivec2(5,9),2);
  vec2 a=(p-vec2(.25,.42))*vec2(80.,133.), b=(p-vec2(.74,.72))*vec2(80.,133.);
  float d=min(length(a),length(b));
  w+=.034*(exp(-dot(a,a)*.035)-exp(-dot(b,b)*.035));
  float r=fract(w*14.), ring=r*r*(1.-smoothstep(.93,1.,r));
  float pore=smoothstep(.72,.98,hills(vec2(p.x,w),ivec2(18,420),3));
  float knot=soft(d,1.4)+.35*soft(abs(d-1.65),.28);
  return vec3(.001*ring-.0009*pore-.004*knot,
              .535-.105*ring-.068*pore-.18*knot,.46+.14*ring-.14*pore); `,

  end: `
  // One family of shallow arcs. The heart lies beyond the short side of a board.
  vec2 o=fract(p)-.5;
  float d=p.y+.13*cos(6.2832*p.x)+.013*sin(12.5664*p.x), wav=hills(p,ivec2(5),9)-.5;
  float ring=soft(abs(fract(12.*d+.23*wav)-.5),.24);
  float cut=min(abs(o.x-.15+.34*o.y),abs(o.x+.26-.32*o.y));
  float split=soft(cut+.005*wav,.008)*smoothstep(.01,.18,abs(o.y))*soft(abs(o.y),.48);
  float saw=soft(abs(fract(p.x*120.+p.y*32.)-.5),.18);
  return vec3(.0009*ring-.008*split-.00035*saw,.50-.082*ring-.27*split-.018*saw,.35); `,

  tape: `
  float film=hills(p,ivec2(3,70),1)-.5;
  vec4 air=cells(p,ivec2(8),33);
  float r=air.x/(.065+.12*air.z), bubble=step(.88,air.w)*soft(r,1.25);
  float rim=step(.88,air.w)*soft(abs(r-.93),.26);
  vec3 fold=strokes(p,size,2,.7,1.4,1.57,.52,55);
  float wrinkle=soft(fold.x,.029)*taper(fold.y);
  return vec3(.0008*film+.002*bubble+.0009*rim+.006*wrinkle,
              .5+.017*film+.065*bubble+.03*rim+.02*wrinkle,.73-.23*rim-.17*bubble); `,

  rubber: `
  float grain=hills(p,ivec2(336),9)-.5;
  float bloom=smoothstep(.37,.73,rough(p,ivec2(6),12));
  vec3 scrape=strokes(p,size,24,.08,.56,.31,1.65,23);
  float nick=soft(scrape.x,.008)*taper(scrape.y);
  float dust=smoothstep(.65,.84,hills(p,ivec2(174),41))*bloom;
  return vec3(.0005*grain-.0014*nick+.0007*dust,
              .456+.115*bloom+.077*grain+.094*dust+.073*nick,.61-.29*bloom-.19*nick); `,

  sand: `
  float a=hills(p,ivec2(3),21), b=hills(p,ivec2(7),44);
  float phase=6.283185*(13.*p.y+a+.55*b);
  float ripple=(sin(phase)+.27*sin(2.*phase))*.008;
  float wind=smoothstep(.25,.7,hills(p,ivec2(4),71));
  float grain=hills(p,ivec2(512),3)-.5;
  vec4 grit=cells(p,ivec2(110),2);
  float chip=step(.92,grit.w)*soft(grit.x,.1+.28*grit.z);
  return vec3(ripple*wind+.003*chip,.5+.06*grain+chip*(.28*grit.z-.16),.5+.16*chip); `,

  road: `
  vec4 a=cells(p,ivec2(128),1), b=cells(p,ivec2(56),31);
  vec4 gravel=b.w>.949?b:a;
  float dome=smoothstep(.044,.29,gravel.y)*soft(gravel.x,.81);
  float tar=soft(gravel.y,.13);
  vec2 warp=vec2(hills(p,ivec2(17),9),hills(p,ivec2(37),22))-.5;
  float d=cells(p+.032*warp,ivec2(2),7).y*2.;
  float crack=soft(d,.014)*smoothstep(.53,.7,hills(p,ivec2(4),3));
  return vec3(.00086*dome-.006*crack,.511+.096*(gravel.z-.5)-.029*tar-.15*crack,.56-.095*dome); `,

  metal: `
  float brush=hills(p,ivec2(3,400),1)-.5;
  vec2 v;
  vec4 spots=cells(p,ivec2(10),62,v);
  float d=spots.x+.09*(hills(p,ivec2(170),4)-.5)-.13;
  float chip=step(.945,spots.w)*(1.-smoothstep(-.025,.025,d)), rim=step(.945,spots.w)*soft(d,.052);
  float streak=step(.945,spots.w)*soft(abs(v.x+.02*brush),.074)*smoothstep(.0,.15,v.y)*soft(v.y,.7);
  float dent=step(spots.w,.08)*soft(spots.x,.37);
  return vec3(.00012*brush-.002*chip+.0008*rim-.006*dent,
              .5+.018*brush-.16*chip+.07*rim-.08*streak,.5+.18*chip-.22*streak+.06*brush); `,

  cloth: `
  vec2 a=p*157.079633;
  float warp=sin(a.x), weft=sin(a.y), over=warp*weft;
  float thread=mix(weft*weft,warp*warp,smoothstep(-.36,.36,over));
  vec4 grain=cells(p,ivec2(28,35),28);
  float pit=1.-smoothstep(0.,.21,grain.y);
  return vec3(.0026*thread-.0012*pit,.479+.051*thread-.028*pit,.48+.06*over-.14*pit); `,

  stone: `
  float grit=rough(p,ivec2(13),52)-.5;
  vec3 face=facet(p+.016*grit,6,8);
  float moss=smoothstep(.65,.71,rough(p,ivec2(12),11)+.25*grit);
  return vec3(.034*grit+.16*face.x+.004*moss,
              .485+.17*grit+.08*(face.z-.5)+.055*moss+.029*face.y,.48-.12*moss); `,

  paper: `
  float dirt=smoothstep(.61,.78,rough(p,ivec2(6),13));
  vec2 d=abs(fract(p)-.5)*size;
  float x=soft(d.x,.052), y=soft(d.y,.042);
  return vec3(.009*hills(p,ivec2(4),23)+.008*(x-y),.502+.025*x-.024*y-.041*dirt,.48+.09*x); `,

  wear: `
  float grain=hills(p,ivec2(180),7)-.5;
  vec2 hand=(p-vec2(.72,.34))*vec2(8.,12.);
  float rubbed=soft(length(hand)+.12*grain,1.);
  float r=length((p-vec2(.24,.28))*vec2(12.,17.))+.18*(hills(p,ivec2(19),43)-.5)+.032*grain;
  float spill=.32*soft(r,1.5)+soft(abs(r-1.),.045);
  vec2 label=(p-vec2(.52,.72))*size;
  label=mat2(.98,.2,-.2,.98)*label;
  float edge=length(max(abs(label)-vec2(.39,.24),0.))-.06+.007*grain;
  float glue=soft(abs(edge),.024), ghost=1.-smoothstep(-.01,.01,edge);
  float torn=ghost*smoothstep(.45,.48,label.x-.56*label.y+.08*grain);
  float print_=finger((p-vec2(.41,.12))*size)+finger((vec2(p.y,1.-p.x)-vec2(.69,.19))*size);
  vec3 cut=strokes(p,size,6,1.1,3.3,1.,5.,15);
  float scratch=soft(cut.x,.007)*taper(cut.y);
  return vec3(.0015*torn-.0009*scratch,
              .5+.04*rubbed-.042*spill+.023*ghost-.045*glue+.12*torn-.02*print_+.042*scratch,
              .5+.16*rubbed-.075*spill-.09*glue-.2*print_-.19*scratch); `,

  // Where the edge of a floor has broken (verge.ts): no height, but the number of each piece, and how far it is to the next.
  broken: `
  vec2 v=vec2(hills(p,ivec2(23),5),hills(p,ivec2(23),6))-.5;
  vec4 a=cells(p+.01*v,ivec2(8),71);
  return vec3(0.,a.w,min(a.y*2.,1.)); `,
}

const FRAGMENT = `
in vec2 uv;
uniform int layer;
out vec4 color;
const vec2 KIND[${NAMES.length}]=vec2[${NAMES.length}](${NAMES.map((n) => `vec2(${RELIEFS[n].map((v) => v.toFixed(3)).join()})`).join()});
${TOOLS}
${NAMES.map((n) => `vec3 ${n}_(vec2 p, float size){ ${PAINTED[n]} }`).join('\n')}
vec3 stuff(vec2 p){
  float size=KIND[layer].x;
${NAMES.map((n, i) => `  if(layer==${i}) return ${n}_(p,size);`).join('\n')}
  return vec3(0.,.5,.5);
}
uniform float dot_; // one point of the tile
uniform int five; // this point and the four beside it, in a loop that no compiler writes out (alp/tiles.ts)
void main(){
  vec3 me=vec3(0.);
  float k=1./(2.*dot_*KIND[layer].x*KIND[layer].y), high[5];
  for(int i=0;i<five;i++){
    vec3 s=stuff(uv+dot_*vec2(i==1?1.:i==2?-1.:0.,i==3?1.:i==4?-1.:0.));
    if(i==0) me=s;
    high[i]=s.x;
  }
  vec2 slope=vec2(high[1]-high[2],high[3]-high[4])*k;
  color=clamp(vec4(slope*.5+.5,me.yz),0.,1.);
}`

/** Paints one tile after the other into the stack. */
export function reliefs(gl: GL, side = 1024) {
  const t = gl.TEXTURE_2D_ARRAY
  const program = pass(gl, FULL, FRAGMENT, ['RELIEF'])
  return function* (): Generator<unknown, WebGLTexture, void> {
    const tex = gl.createTexture()!, frame = gl.createFramebuffer()!
    openTexture(gl, tex, t)
    gl.texStorage3D(t, Math.log2(side) + 1, gl.RGBA8, side, side, NAMES.length)
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const slanted = gl.getExtension('EXT_texture_filter_anisotropic')
    if (slanted) gl.texParameterf(t, slanted.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(slanted.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    yield
    yield* compiled(gl)
    for (let i = 0; i < NAMES.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i)
      gl.viewport(0, 0, side, side)
      for (const what of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(what)
      whole(gl)
      program.use()
      program.int('layer', i)
      program.int('five', 5)
      gl.uniform1f(program.at('dot_'), 1 / side)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      yield
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(frame)
    program.dispose()
    openTexture(gl, tex, t)
    gl.generateMipmap(t)
    return tex
  }()
}
