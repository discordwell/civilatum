// How everybody but the mouse looks: rubber, plastic, wood, wool, worn velvet, felt, thread and wire, all in one program. What a skin is of and what lies on it (a seam, a patch, how
// worn it is) comes with its corners (cast/craft/clay.ts), who it is and what his face does from his row in the picture of bones (troupe.ts).
import { AT, HOLDS, NUMBERS } from '../cast/craft/clay'
import { FLAMINGO_EYE, MOST_PAINTS, STUFFS } from '../cast/craft/figure'
import { COATS, COAT_STUFFS, COMBED, COMBS } from './coats'
import { ALP } from './alp/block'
import { PLUMAGE, PLUMAGE_ASKS } from './alp/plumage'
import { NEAR } from './eye'
import { FINERY, FINERY_LIGHT, FINERY_WAYS } from './alp/finery'
import { GROWN, GROWN_COVER, GROWN_LIGHT } from './grown'
import { AIR, MOST_PLACES } from './light'
import { ODD_STUFFS, ODD_WAYS } from './oddstuff'
import { COMMON, PARTLY } from './shade'
import { STUFFED, STUFFING } from './stuffs'
import { CARDBOARD } from './surface'

/** A row of the picture of bones: what the face does (2), where its eyes and its mouth are (3), its colours, and then three texels a bone. */
export const EYES = 2, PAINTS = 5, BONES = PAINTS + MOST_PAINTS
/** In the fourth number of this one stands how bright a light in him is, and in that of the others whether he is kept or uncut (figure.ts). */
export const LIT = PAINTS + 1
/** In the fourth number of this one how much of him is out of the mouse's way, 0 to 1 (way.ts). */
export const GONE = PAINTS + 2
/** In the fourth number of this one in which row he stood in the picture before, one more than that; 0: nowhere (goes.ts). */
export const STOOD = PAINTS + 3
/** How many of them there are in a row: room for thirty-seven bones. */
export const ROW = 128

/** Where the numbers of a corner are read: slot, how many, the first of them. */
export const SLOTS = [[0, 3, AT.place], [1, 4, AT.normal], [2, 3, AT.bones], [3, 2, AT.weights], [4, 2, AT.stuff], [5, 3, AT.wrap], [6, 4, AT.marks]] as const
export const STRIDE = NUMBERS * 4

const share = `
PORT vec3 P,N,Q,M,W;
PORT vec4 marks_;   // metres to its patch, its seam and its band, and how worn it is
PORT float open_;
flat PORT int K,row_;
flat PORT vec3 A,B,C;
#ifdef ON_ALP
PORT vec3 napWay_;
#else
flat PORT vec4 D;   // whose ground it stands on
#endif
flat PORT float also, gone_;   // gone_: so much of him is out of the mouse's way, 0 to 1 (way.ts)
`
const kinds = STUFFS.map((name, i) => `const int ${name[0]!.toUpperCase()}${name.slice(1)}=${i};`).join('\n')

export const TOY_VERTEX = `
${AIR}
#ifdef ON_ALP
${ALP}
#endif
layout(location=0) in vec3 point;
layout(location=1) in vec4 normal;
layout(location=2) in vec3 bones;
layout(location=3) in vec2 weights;
layout(location=4) in vec2 made;
layout(location=5) in vec3 wrap_;
layout(location=6) in vec4 lines;
uniform highp sampler2D rig;
uniform int first;
uniform float behind; // drawn as if he stood so many metres nearer (fit.ts)
uniform mat4 vp;
#define PORT out
${share}
void bone(int row, float i, float w, inout vec4 a, inout vec4 b, inout vec4 c){
  int at=${BONES}+int(i+.5)*3;
  a+=w*texelFetch(rig,ivec2(at,row),0); b+=w*texelFetch(rig,ivec2(at+1,row),0); c+=w*texelFetch(rig,ivec2(at+2,row),0);
}
#ifdef GOES
uniform highp sampler2D rig0; // the same picture of bones, as it was
uniform float swells_;
out vec3 now_, then_;
void before_(int row, float i, float w, inout vec4 a, inout vec4 b, inout vec4 c){
  int at=${BONES}+int(i+.5)*3;
  a+=w*texelFetch(rig0,ivec2(at,row),0); b+=w*texelFetch(rig0,ivec2(at+1,row),0); c+=w*texelFetch(rig0,ivec2(at+2,row),0);
}
#endif
void main(){
  int row=first+gl_InstanceID;
  vec4 a=vec4(0.),b=a,c=a;
  bone(row,bones.x,weights.x,a,b,c);
  // (Nobody holds a corner by less than that: clay.ts, settled.)
  if(weights.y>${HOLDS}) bone(row,bones.y,weights.y,a,b,c);
  float last=1.-weights.x-weights.y;
  if(last>${HOLDS}) bone(row,bones.z,last,a,b,c);
  vec4 p=vec4(point,1.);
  P=vec3(dot(a,p),dot(b,p),dot(c,p));
  // A parachute of the dandelion clock that has flown is nowhere (alp/hats/flowers.ts).
  if(int(made.x+.5)==${STUFFS.indexOf('fluff')}&&lines.z<=texelFetch(rig,ivec2(${LIT},row),0).a) P=vec3(a.w,b.w,c.w);
  // Squashed rubber has other normals than rubber that stands.
  vec3 x=vec3(a.x,b.x,c.x), y=vec3(a.y,b.y,c.y), z=vec3(a.z,b.z,c.z);
  N=cross(y,z)*normal.x+cross(z,x)*normal.y+cross(x,y)*normal.z;
  if(dot(x,cross(y,z))<0.) N=-N;
  Q=point; M=normal.xyz; W=wrap_; marks_=lines; open_=normal.w; row_=row;
  K=int(made.x+.5);
  int code=int(made.y+.5);
  vec4 pa=texelFetch(rig,ivec2(${PAINTS}+(code&15),row),0);
  A=pa.rgb;
  B=texelFetch(rig,ivec2(${PAINTS}+((code>>4)&15),row),0).rgb;
  C=texelFetch(rig,ivec2(${PAINTS}+(code>>8),row),0).rgb;
  also=texelFetch(rig,ivec2(${PAINTS},row),0).a;
#ifdef ON_ALP
  // A highlight must turn with the neck, smoothly across the triangles that bend there.
  napWay_=turnedBy(mat3(x,y,z)*wrap_);
  if(K==${STUFFS.indexOf('hide')}&&lines.w<-.5&&lines.z>=16.){
    vec4 u=vec4(0.),v=u,w=u;
    bone(row,lines.z-16.,1.,u,v,w);
    vec2 axis=normalize(vec2(.62,.78));
    // Held as the skin under it is, and only below his throat by his neck alone (\`bound\`, ox.ts).
    vec3 q=point-vec3(8.6,14.6,0.);
    q=mix(q,mat3(u.xyz,v.xyz,w.xyz)*(P-vec3(u.w,v.w,w.w))-vec3(8.6,14.6,0.),smoothstep(.45,.9,dot(q.xy,vec2(axis.y,-axis.x))/max(length(q),.01)));
    float off=abs(dot(q.xy,axis))-1.15;
    vec2 radial=vec2(dot(q.xy,vec2(axis.y,-axis.x)),q.z);
    float radius=length(radial), down=radial.x/max(radius,.01);
    // A fit to GIRTH (ox.ts), including the hollow under the bell. Where he turns into the
    // leather, only the hair at the actual crossing should be in its shade.
    float loop=4.47+down*(-.67+down*(1.14+down*down))+2.*smoothstep(.58,1.,down);
    float gap=length(max(vec2(off,abs(radius-loop)-.16),vec2(0.)));
    // Keep the whole trunk in [4,5] so its shaded side can borrow skylight without bleaching the face.
    marks_.z=4.+min(gap,1.);
    if(lines.y<8.) P-=normalize(N)*wrap_.y*.078*(1.-smoothstep(.0,.3,gap));
    // And where his cheese stands (hero/rolls.ts) the hair lies down under it, all of its length, and the skin gives by a fiftieth of a wheel: the rim had gone into it as into water, and nobody saw where the weight goes in (two art directors, 2027-01-01).
    // (Right under it nobody sees that: it goes a hand farther than the wheel does, and there each hair leans out from it.)
    vec2 goes_=vec2(cos(tide.z),-sin(tide.z)), from_=P.xz-alpStands.xy;
    float along=dot(from_,goes_)/(alpStands.z*1.5+.1), aside=abs(dot(from_,vec2(-goes_.y,goes_.x))), press_=alpStands.w*exp(-along*along)*(1.-smoothstep(alpSize.z+.05,alpSize.z+.5,aside));
    press_*=1.-smoothstep(.5,1.,abs(P.y-touch.y));
    P.y-=press_*(lines.y<8.?.05+.12*wrap_.y:.05);
    if(lines.y<8.) P.xz+=from_/max(length(from_),.05)*press_*wrap_.y*.1;
    marks_.z=min(marks_.z,5.-press_);
  }
#else
  vec2 foot_=vec2(texelFetch(rig,ivec2(${EYES},row),0).w,texelFetch(rig,ivec2(${EYES}+1,row),0).w);
  D=vec4(0.,0.,0.,1.);
  for(int i=0;i<${MOST_PLACES};i++) if(spots[i].z>0. && (D.z==0.||spots[i].z<D.z) && length(foot_-spots[i].xy)<spots[i].z*.8) D=spots[i];
#endif
  gone_=texelFetch(rig,ivec2(${GONE},row),0).a;
  P=whither(P); N=turnedBy(N);
  gl_Position=vp*vec4(P,1.);
  if(behind>0.) gl_Position.z=gl_Position.w*(1.-2.*${NEAR}/max(gl_Position.w-behind,.3));
#ifdef GOES
  // And where that was (goes.ts). Who was nowhere has not gone.
  vec3 was_=P;
  int stood=int(texelFetch(rig,ivec2(${STOOD},row),0).a+.5)-1;
  if(stood>=0){
    a=vec4(0.); b=a; c=a;
    before_(stood,bones.x,weights.x,a,b,c);
    if(weights.y>${HOLDS}) before_(stood,bones.y,weights.y,a,b,c);
    if(last>${HOLDS}) before_(stood,bones.z,last,a,b,c);
    was_=vec3(dot(a,p),dot(b,p),dot(c,p));
  }
  now_=P-eye; then_=was_-eye;
  gl_Position=vp*vec4(P+N/max(length(N),1e-6)*swells_,1.);
#endif
}`

/** What stitches look like. `q` in stitches: x round, y up. Each is two legs of a V, and the one above comes out of it. */
const KNIT = `
float leg(vec2 q){
  // Along the leg and across it: it leans outwards, and is thicker in its middle.
  vec2 way=vec2(.342,.94), o=vec2(dot(q,way),dot(q,vec2(way.y,-way.x)));
  o/=vec2(.71,.245);
  return 1.-dot(o,o);
}
float stitch(vec2 q){
  float x=abs(fract(q.x)-.5)-.235, y=fract(q.y);
  float a=leg(vec2(x,y-.5)), b=leg(vec2(x,y+.5))-.1, c=leg(vec2(x,y-1.5));
  return max(max(a,max(b,c)),-.35);
}
`

export const TOY_FRAGMENT = `
${AIR}
${COMMON}
${PARTLY}
#if !AS_ALP
${CARDBOARD}
${KNIT}
#endif
${kinds}
#define PORT in
${share}
uniform highp sampler2D rig;
uniform sampler2D yarn;   // brushed fibres, craters, their shade and a grain (wool.ts)
uniform float ghost, his; // as for the mouse (felt.ts)
const int LIT=${LIT};
#if AS_ALP
const int MOUTH=${EYES + 2};
vec3 la_, lb_, lc_; // its paints as light: written out wherever a branch asks for one of them it had been there forty times
#endif
out vec4 color;
float sat(float x){ return clamp(x,0.,1.); }
float sq(float x){ return x*x; }
/** Which way on the skin a number grows, and how fast, from how it changes from pixel to pixel. */
vec3 px_,py_; float turn_;
vec3 slope(float dx, float dy){ return (px_*dx+py_*dy)*turn_; }
vec4 fleece(vec3 q, vec3 d){
  vec3 a=d*d; a*=a; a/=max(a.x+a.y+a.z,1e-4);
  return texture(yarn,q.yz)*a.x+texture(yarn,q.zx)*a.y+texture(yarn,q.xy)*a.z;
}
/** A brush stroke of a line, \`wide\` metres, soft by a pixel. */
float stroke(float d, float wide, float px){ return 1.-smoothstep(wide-px,wide+px,abs(d)); }

/** An eye, seen from before, q from -1 to 1 across it: its paint, and in a how much of it is there. \`face\`: shut, wide, mouth, smile; \`more\`: looks left, up, brow, seed. */
float bare_; // 1 where one looks at the eye itself, 0 on its lids
${STUFFED}${ODD_WAYS}${FINERY_WAYS}${COATS}
vec4 eyed(vec2 q, float side, vec4 face, vec4 more, vec3 lid, bool drawn, float px){
  float shut=face.x, wide=face.y, seed=more.w;
  // Whoever painted them never got two of them alike.
  float odd=side*.05+.04*sin(seed*7.+side*3.);
  q=mat2(cos(odd),sin(odd),-sin(odd),cos(odd))*q;
  if(drawn){ q.x*=1.+.045*side; q+=.03*vec2(sin(q.y*5.+seed),sin(q.x*6.+seed*2.)); }
  float r=length(q), in_=1.-smoothstep(1.-px,1.+px,r);
  if(in_<=0.) return vec4(0.);
  vec3 white_=vec3(1.,.965,.88), ink_=vec3(.028,.018,.035);
  float big=drawn?.75-.16*wide:.60-.1*wide, tiny=drawn?min(big/.59,1.):1.;
  vec2 look=more.xy*(drawn?vec2(.38,.26)*(2.-tiny):vec2(.32,.25));
  float pupil=length(q-look);
  vec3 c=mix(ink_,white_,smoothstep(big-px,big+px,pupil));
  vec2 g=((q-look*1.06)/tiny-vec2(-.26,.34))/vec2(.23,.27);
  c=mix(c,white_,1.-smoothstep(1.-px*4.,1.+px*4.,length(g)));
  g=((q-look*1.06)/tiny-vec2(.27,-.33))/.11;
  c=mix(c,white_,(1.-smoothstep(1.-px*8.,1.+px*8.,length(g)))*.8);
  // Lids: the upper one is an arch that comes down, the lower one a smaller one that comes up. Shut they meet, and hang as one bow.
  float closed=smoothstep(.72,1.,shut), x2=q.x*q.x;
  float up=mix(1.14,-.3,shut)+mix(-.42,.46,closed)*x2, low_=mix(-1.16,-.3,smoothstep(.35,1.,shut))+mix(.4,.46,closed)*x2;
  // Half shut they droop at their outer ends: tired, and not cross.
  up+=.5*q.x*side*shut*(1.-shut);
  float over=max(q.y-up,low_-q.y);
  float edge_=stroke(over,drawn?.11:.075,px);
  bare_=1.-smoothstep(-px,px,over);
  c=mix(c,lid*mix(1.,.82,sat(q.y*.5+.5)*float(!drawn)),smoothstep(-px,px,over));
  c=mix(c,ink_,edge_*smoothstep(.04,.3,shut));
  return vec4(c,in_);
}

/** Two dots, and that is all of an eye: ink, and a light in it. Where he looks, there the dot goes. */
vec4 dotted(vec2 q, float side, vec4 face, vec4 more, float px){
  float shut=face.x;
  q-=more.xy*vec2(.95,.34);
  q/=1.+.28*face.y;
  q+=.045*vec2(sin(q.y*2.3+more.w+side),sin(q.x*2.7+more.w*2.+side));
  // Its lid comes down as an arch, and shut there is only the arch.
  float edge=mix(1.2,-.5,shut)+(.42-.75*q.x*q.x)*smoothstep(0.,.45,shut), lid_=stroke(q.y-edge,.15,px)*(1.-smoothstep(1.02,1.02+px*2.,abs(q.x)))*smoothstep(.06,.25,shut);
  // And from below something comes to meet it: a lid that is half down is tired, one that is down is asleep.
  float low_=mix(-1.3,edge,smoothstep(.45,.97,shut));
  vec2 g=(q-vec2(-.24,.4))/vec2(.3,.24);
  vec3 c=mix(vec3(.105,.07,.12),vec3(1.,.965,.88),(1.-smoothstep(1.-px*4.,1.+px*4.,length(g)))*(1.-lid_));
  return vec4(c,max(lid_,(1.-smoothstep(1.-px,1.+px,length(q)))*(1.-smoothstep(-px,px,q.y-edge))*smoothstep(-px,px,q.y-low_)));
}
#if !AS_ALP
/** A mouth, painted: a stroke; open there is something behind it. m from -1 to 1 across it. */
vec4 lips(vec2 m, float gape, float smile, float seed, float px, bool marker){
  // Less than -.6 he purses them.
  float purse=(1.-smoothstep(-1.,-.6,smile));
  float y=m.y-smile*.5*(1.-purse)*(m.x*m.x-.35)+.32*gape+.03*sin(m.x*4.+seed), w=mix(mix(1.,.86,gape),.4,purse);
  float half_=(.07+.98*gape)*sqrt(max(1.-sq(m.x/w),0.)), d=abs(y)-half_;
  float in_=(1.-smoothstep(-px,px,d))*(1.-smoothstep(w-px,w+px,abs(m.x)));
  if(marker) return vec4(vec3(.13,.09,.15),in_);
  vec3 c=vec3(.42,.09,.11), open_=mix(vec3(.21,.03,.06),vec3(.87,.33,.36),(1.-smoothstep(-.62,-.2,(y+.25*m.x*m.x)/max(half_,.1))));
  open_=mix(open_,vec3(1.,.95,.86),step(abs(m.x),w*.7)*smoothstep(-px,px,y-half_*.42));
  return vec4(mix(c,open_,smoothstep(.1,.2,gape)*(1.-smoothstep(-.13-px,-.13+px,d))),in_);
}
#endif

void main(){
  bool odd_=K>=Cotton&&K<Cloth, cut_=also>99.5, kept_=mod(also,100.)>49.5, storm_=cut_&&kept_; // the storm itself is never eaten by the storm
  LEAVES_OUT(his<.5&&!cut_&&cutaway(P))
#if !AS_ALP
  if((K==Soap||K==Glass)&&dot(N,P-eye)>0.) discard; // one sees only the near side of a bowl or a bubble, of water in a bowl only the far one, and its top
  if(K==Water&&M.y<.5&&dot(N,P-eye)<0.) discard;
#endif
  float cover=1.;
  if(gone_>0.){
    // Out of his way as a whole, in four steps and never in dots (surface.ts).
    if(film.y<.5||SOLID<.5){ if(gone_>.5) discard; }
    else { cover=fourth(1.-gone_); if(cover<=0.) discard; }
  }
  vec3 n=N/max(length(N),1e-6), way=P-eye;
#if AS_ALP
  la_=lin(A); lb_=lin(B); lc_=lin(C);
#endif
  float far=length(way);
  way/=max(far,.001);
#if AS_ALP
  // A hair has no back: seen from there it looks to the side.
  if(K>=Hide&&K<Flesh&&marks_.y<8.){ float b_=dot(n,way); if(b_>0.) n=normalize(n-way*b_*1.02); }
  else
#endif
  if(!gl_FrontFacing&&dot(n,way)>0.) n=-n;
#if !AS_ALP
  // A bubble is as round as can be, however coarse its net: that is only the box it lies in. film_: where on it one looks, from -1 to 1 across and up, and how much of it a pixel is.
  vec3 film_=vec3(0.);
  if(K==Soap){
    vec4 a=texelFetch(rig,ivec2(${BONES},row_),0), b=texelFetch(rig,ivec2(${BONES}+1,row_),0), c_=texelFetch(rig,ivec2(${BONES}+2,row_),0);
    vec3 to=vec3(a.w,b.w,c_.w)-eye, beside=normalize(vec3(-way.z,0.,way.x)+1e-5);
    float R=length(vec3(a.x,b.x,c_.x)), t=dot(to,way);
    vec3 o=way*t-to;
    film_=vec3(dot(o,beside),dot(o,cross(beside,way)),sizes.z*far)/max(R,1e-4);
    float in_=1.-dot(film_.xy,film_.xy);
    if(in_<-2.5*film_.z) discard;
    n=normalize(o-way*R*sqrt(max(in_,0.)));
  }
#endif
  px_=dFdx(P); py_=dFdy(P);
  vec3 dQx=dFdx(Q), dQy=dFdy(Q);
  float size_=max(length(px_),1e-7)/max(length(dQx),1e-6); // so many times as large as he was made
  { vec3 a=cross(py_,n), b=cross(n,px_); float det=dot(px_,a); turn_=1./(abs(det)<1e-12?1e-12:det); px_=a; py_=b; }
  float px=max(length(abs(dQx)+abs(dQy)),1e-5), fine=1.-smoothstep(.006,.03,px), fineness=log2(160.*px);
  vec4 f0=texelFetch(rig,ivec2(0,row_),0), f1=texelFetch(rig,ivec2(1,row_),0);
  // A pattern lies on it as it was made; a limb was made nowhere, and has its own measures.
  vec3 lies_=Q.y==0.||K<Cloth?W:Q;
  vec4 nap=fleece(lies_*1.9,M), tuft=fleece(lies_*.43+f1.w*.137,M);
  vec3 paint=A;
  float aa=max(fwidth(marks_.x),1e-4);
#if AS_ALP
  const float large=1.;
#else
  // Garden plastic comes in all sizes: it is as large as its eyes say.
  float large=K==Blown?max(texelFetch(rig,ivec2(${EYES + 1},row_),0).x/${FLAMINGO_EYE},.05):1.;
  if(K==Blown) aa=max(aa,.022*large); // the colour of its beak was sprayed on
#endif
  // A patch is cut out by hand.
  float patch_=marks_.x+(K==Plush||K==Knit?.012*(tuft.r-.5):K==Blown?.03*large*(tuft.g-.5):0.);
  if(K!=Sheen) paint=mix(paint,B,1.-smoothstep(-aa,aa,patch_));
  aa=max(fwidth(marks_.z),1e-4);
  if(K!=Blown&&K!=Sheen) paint=mix(paint,C,1.-smoothstep(-aa,aa,marks_.z));
  // \`relief\`: how far it stands out here, in metres; \`metal_\`: what it mirrors has its colour; \`dull\`: so little of its colour it gives back by itself.
  float worn=marks_.w, open=open_, shine=0., tight=20., mirror_=0., napped=0., soft=.3, relief=0., rough_=0., wavy=0., metal_=0., dull=1.;
  // What shines out of it by itself. Paint above white is a light of its own.
  vec3 own_=max(paint-1.,0.); own_*=.7+.9*own_;${PLUMAGE_ASKS}
  vec3 c=lin(min(paint,1.));
  float seam=marks_.y, sx=dFdx(seam), sy=dFdy(seam);
  vec3 across_=slope(sx,sy);
  float glint=1.;
  vec4 burns=vec4(0.); // light of its own, and how much of what is there it is
${COMBS}
#if !AS_ALP
  if(K==Rubber){
    // Vinyl out of a mould: smooth, a little cloudy, with the ridge where the two halves met, and here and there a scuff.
    soft=.85; shine=.42; tight=22.; mirror_=.55;
    float w=.0115, ridge=exp(-sq(seam/w));
    n=normalize(n+across_*seam/(w*w)*2.*ridge*.0032*(1.-smoothstep(.004,.02,px)));
    c*=1.+.16*ridge*fine;
    c*=.965+.07*tuft.r;
    c=mix(c,c*vec3(1.08,.9,.62),(1.-smoothstep(.2,.75,open))*.55);
    float scuff=smoothstep(.66,.9,tuft.g)*smoothstep(.4,.75,nap.r)*fine;
    // Rubbed pale; less than nothing: tyres have been along it, and left some of themselves. Not every one of many has met as many of them.
    float black_=max(-worn,0.)*(.45+.75*fract(sin(f1.w*12.98+2.)*437.5));
    worn=max(worn,0.);
    vec4 skid=fleece(vec3(W.x*.42+f1.w*.31,W.y*3.4+.5*W.x+f1.w,W.z*.42+f1.w*.17),M);
    c=mix(c,c*vec3(.3,.19,.12)+vec3(.01,.004,.0),.85*smoothstep(.98-.62*black_,1.12-.62*black_,skid.r*.62+tuft.g*.42+.18*nap.g)*step(.02,black_));
    c=mix(c,vec3(bright(c))*1.12+.02,.16*scuff+.62*worn);
    glint=1.-.55*smoothstep(.35,.75,tuft.b)-.4*worn-.3*black_;
    // Dimples as deep as a hair is thick: they break the shine up.
    vec3 g=nap.rgb-.5;
    n=normalize(n+(g-n*dot(g,n))*.018*fine);
  }else if(K==Beech){
    // Beech off a lathe: its grain runs along it, the paint ran round it while it turned, and where hands have been one sees the wood. Worn less than nothing: it was never painted.
    soft=.12; shine=.3; tight=26.; mirror_=.42;
    vec4 fibre=fleece(vec3(W.x*5.,W.y*.45,W.z*5.),M), brush=fleece(vec3(W.x*.5,W.y*4.6,W.z*.5),M);
    float bent=.05*sin(W.y*2.1+W.x*1.7+f1.w*3.)+.028*sin(W.y*4.7+W.z*3.1+f1.w), year=fract(length(W.xz*vec2(1.,.72)+vec2(.42+bent,.17-bent))*23.), late=smoothstep(.45,.93,year)*(1.-smoothstep(.93,1.,year))*fine;
    vec3 bare=worn<0.?c:lin(vec3(.95,.745,.52));
    bare*=mix(vec3(1.1,1.07,1.03),vec3(.74,.58,.47),.55*late+.6*smoothstep(.45,.95,fibre.r)*fine);
    float chip=worn<0.?1.:smoothstep(-.03,.03,worn*1.3-.66+.95*(tuft.g-.5)+.5*(nap.r-.5));
    c*=(.94+.16*brush.r*fine)*(1.-.17*late);
    c=mix(c,bare,chip);
    glint=mix(1.-.4*smoothstep(.4,.8,brush.b),.5,chip);
    vec3 g=mix(brush.rgb,fibre.rgb,.3+.7*chip)-.5;
    n=normalize(n+(g-n*dot(g,n))*.05*fine);
    // A groove the chisel left.
    float ridge=exp(-sq(seam/.012));
    n=normalize(n-across_*seam/(.012*.012)*2.*ridge*.004*(1.-smoothstep(.004,.02,px)));
    c*=1.-.45*ridge*fine;
  }else if(K==Blown){
    // Garden plastic, blown into a mould like a bottle: hollow, waxy, a little uneven, and chalky and pale wherever the sun has stood on it for years.
    soft=.55; shine=.6; tight=20.; mirror_=.7;
    vec3 q=Q/large;
    float age=fract(sin(floor(f1.w+.5)*12.9898+4.1)*43.7585), kind=fract(age*7.31+.37); // how many summers; and out of which sack of colour
    float pink=sat((c.b-c.g)*7.);
    c*=mix(vec3(1.),mix(vec3(.84,.62,1.14),vec3(1.,1.6,.76),kind),pink)*.92;
    c*=.93+.14*tuft.r;
    // The feathers: rows of round ends, each lying over the next one behind it.
    float in_=-marks_.z/large, deep_=0., lip_=0.;
    if(in_>0.){
      vec2 o=q.xy-vec2(-.1,1.17);
      float u=-o.x*.984+o.y*.179+.62, h=o.x*.179+o.y*.984, U=u*5.6-1.6*max(u-.72,0.)*max(u-.72,0.)-4.2*max(u-1.12,0.), V=atan(abs(q.z),h)*1.75; // the last ones are long
      float du=max(fwidth(U),fwidth(V)), seen=(1.-smoothstep(.22,.7,du))*smoothstep(0.,.07,in_)*smoothstep(.12,.26,length(vec2(h,q.z))); // they go round an axis: where that comes out of it there are none
      float i=floor(U), f=U-i, x1=fract(V+.5*mod(i+1.,2.))-.5, end_=.62*sqrt(max(1.-3.6*x1*x1,0.));
      bool over=f<end_;
      float x=over?x1:fract(V+.5*mod(i,2.))-.5, e=over?end_-f:f-end_;
      lip_=over?exp(-e/.09):0.;
      deep_=over?0.:exp(-e/.13);
      float rib=exp(-sq(x/.045))*(over?1.:smoothstep(.05,.3,e));
      float hu=.12-1.1*lip_, hv=x*(11.*rib-1.5);
      n=normalize(n-slope(hu*dFdx(U)+hv*dFdx(V),hu*dFdy(U)+hv*dFdy(V))*.05*large*seen);
      deep_*=seen; lip_*=seen;
      c*=1.-.42*deep_-.12*rib*seen;
      open*=1.-.45*deep_;
    }
    // Bleached from above, where it stood; edges that stand out first, and the grooves last.
    float bleach=sat((.05+1.3*age)*smoothstep(-.25,.95,M.y+.35*(tuft.g-.5))+.25*lip_*M.y-.5*deep_+worn);
    vec3 pale=mix(vec3(bright(c)),vec3(1.,.6,.68),.62);
    c=mix(c,mix(c,pale,.62),bleach*mix(.35,1.,pink));
    shine*=1.-.6*bleach; mirror_*=1.-.55*bleach; glint=1.-.3*smoothstep(.4,.8,tuft.b);
    // What the rain has washed down its sides.
    float ran=texture(yarn,vec2((q.x+q.z)*.62+f1.w*.31,q.y*.075)).g;
    c*=1.-(.1+.3*age)*smoothstep(.5,.85,ran)*(1.-smoothstep(.1,.75,M.y));
    vec3 g=tuft.rgb-.5;
    n=normalize(n+(g-n*dot(g,n))*.045+(nap.rgb-.5)*.02*fine);
    // Where the two halves of the mould met: a ridge, trimmed off with a knife.
    float w=.0105*large, ridge=exp(-sq(seam/w))*(.55+.45*smoothstep(.35,.6,tuft.b));
    n=normalize(n+across_*seam/(w*w)*2.*ridge*.0034*large*smoothstep(.03*large,.006*large,px));
    c*=1.+.3*ridge*smoothstep(.03*large,.006*large,px);
    vec4 e0=texelFetch(rig,ivec2(${EYES},row_),0), e1=texelFetch(rig,ivec2(${EYES + 1},row_),0);
    float side=sign(Q.z), out_=e1.z;
    vec3 o=Q-vec3(e0.x,e0.y,e0.z*side), ahead=vec3(cos(out_),0.,sin(out_)*side), right_=vec3(ahead.z,0.,-ahead.x);
    // Its eyes: two dabs of white and two of black, by somebody who had four hundred more to do before the evening.
    if(dot(o,ahead)>-1.6*e1.x&&length(o)<3.*e1.x&&marks_.x>8.){
      vec2 u=vec2(dot(o,right_),o.y)/vec2(e1.x,e1.y);
      float p_=max(px/e1.x,.015), r=length(u*(1.+.03*sin(atan(u.y,u.x)*3.+f1.w)));
      c=mix(c,vec3(.012,.006,.012),(1.-smoothstep(1.11-p_,1.11+p_,r))*(1.-smoothstep(.3,.8,f0.x)));
      vec4 p=eyed(u,side,f0,f1,paint*.96,true,p_);
      c=mix(c,lin(p.rgb)*.84,p.a);
      float dull_=1.-smoothstep(1.1,1.15,r);
      glint=mix(glint,.4,dull_); shine=mix(shine,.12,dull_); mirror_*=1.-.75*dull_; soft*=1.-.8*dull_;
      burns=vec4(2.5,.2,.08,texelFetch(rig,ivec2(LIT,row_),0).a*p.a*bare_);
    }
  }else
#endif
  if(K==Hard){
    soft=.35; shine=.9; tight=60.; mirror_=.95;
    c*=.97+.05*tuft.r;
    // Rubbed off here more and there less.
    float rub=sat(worn)*(.45+.55*smoothstep(-.12,.12,worn-.45+.9*(tuft.g-.5)+.5*(nap.r-.5)));
    shine*=sat(1.+worn); mirror_*=sat(1.+.5*min(worn,0.));
    c=mix(c,mix(vec3(bright(c)),vec3(1.,.8,.5),.35)*1.05+.07,rub*.72);
    glint=mix(1.-.35*smoothstep(.4,.8,tuft.b),.35,rub);
    float scratch=smoothstep(.72,.95,nap.r)*smoothstep(.5,.8,tuft.r)*fine;
    c+=.035*scratch;
    vec3 g=tuft.rgb-.5;
    n=normalize(n+(g-n*dot(g,n))*.02);
    float ridge=exp(-sq(seam/.01));
    n=normalize(n+across_*seam/1e-4*2.*ridge*.0026*(1.-smoothstep(.004,.02,px)));
  }else if(K==Knit||K==Yarn){
    soft=.55; napped=.85; shine=.05; tight=8.;
    float r=max(length(W.xz),1e-4), a=atan(W.z,W.x+1e-5);
#if !AS_ALP
    if(K==Knit){
      // So many stitches go round it from its foot to its top: they get narrower where it does. How many, and after the point how wide they are.
      float many=floor(marks_.w+.001), wide=marks_.w-many;
      vec2 q=vec2(a*many/6.2831853,W.y/(wide*.86));
      vec2 dx=vec2((W.x*dFdx(W.z)-W.z*dFdx(W.x))/(r*r)*many/6.2831853,dFdx(W.y)/(wide*.86));
      vec2 dy=vec2((W.x*dFdy(W.z)-W.z*dFdy(W.x))/(r*r)*many/6.2831853,dFdy(W.y)/(wide*.86));
      float e=.05, h=stitch(q), hx=(stitch(q+vec2(e,0.))-h)/e, hy=(stitch(q+vec2(0.,e))-h)/e;
      float seen=1.-smoothstep(.16,.5,max(length(dx),length(dy)));
      vec3 up_=slope(hx*dx.x+hy*dx.y,hx*dy.x+hy*dy.y);
      n=normalize(n-up_*wide*.34*seen);
      float deep=smoothstep(-.3,.75,h);
      // Between them it is dark, but in the colour of the wool: a face must not look dirty.
      c*=mix(vec3(.94),mix(pow(max(c,vec3(.01)),vec3(.5))*.72+.1,vec3(1.1),deep),seen);
      open*=mix(1.,.62+.38*deep,seen);
      // The thread is twisted out of thinner ones.
      float ply=sin((q.y*2.1+abs(fract(q.x)-.5)*5.2)*6.2831853);
      c*=1.+.09*ply*seen*fine;
      vec4 e0=texelFetch(rig,ivec2(${EYES},row_),0), e1=texelFetch(rig,ivec2(${EYES + 1},row_),0), e2=texelFetch(rig,ivec2(${EYES + 2},row_),0);
      if(e2.w!=0.&&Q.x>e2.x-.35&&abs(Q.y-e2.y)<.6){
        float side=sign(Q.z), w=abs(e2.w);
        // Rouge under her eyes, and a mouth: a pocket, and a thread sewn round it.
        vec2 b=(vec2(abs(Q.z)-e0.z*1.12,Q.y-e0.y)+vec2(0.,e1.y))/(e1.x*vec2(1.,.7));
        c=mix(c,c*vec3(1.05,.42,.45),.85*exp(-dot(b,b)*1.1));
        vec2 m=vec2(Q.z,Q.y-e2.y)/w;
        float gape=f0.z, smile=f0.w, bow_=smile*.42*(m.x*m.x-.5), half_=(.05+.62*gape)*sqrt(max(1.-m.x*m.x,0.));
        float y=m.y-bow_+.18*gape, edge_=abs(y)-half_, on=1.-smoothstep(.96,1.02,abs(m.x));
        float p_=max(px/w,.01);
        c=mix(c,mix(vec3(.05,.008,.014),vec3(.62,.09,.1),(1.-smoothstep(-.5,-.1,y/max(half_,.1)))*.8),on*(1.-smoothstep(-p_,p_,edge_))*smoothstep(.02,.1,gape));
        // Her teeth are one piece of felt.
        c=mix(c,vec3(.9,.82,.68),on*step(abs(m.x),.62)*smoothstep(-p_,p_,y-half_*.35)*(1.-smoothstep(-p_,p_,edge_))*smoothstep(.15,.3,gape));
        float lip=(1.-smoothstep(.06-p_,.06+p_,abs(edge_)))*on, dash=smoothstep(-.9,-.6,sin(m.x*17.));
        c=mix(c,vec3(.33,.02,.035)*(.75+.5*dash),lip*mix(.55,1.,dash));
      }
    }else
#endif
    if(marks_.w!=0.){
      // Hair of it, combed along its axis, or a ball that has been wound.
      bool wound=marks_.w<0.;
      float many=floor(marks_.w), wide=wound?-marks_.w:marks_.w-many;
      float s=wound?W.y/wide+.35*sin(a*2.):a*many/6.2831853+.6*sin(W.y*5.+a*3.)*.5, l=wound?a*r/wide:W.y/wide;
      vec2 g=wound?vec2(dFdx(W.y),dFdy(W.y))/wide:vec2(W.x*dFdx(W.z)-W.z*dFdx(W.x),W.x*dFdy(W.z)-W.z*dFdy(W.x))/(r*r)*many/6.2831853;
      float u=fract(s)-.5, seen=1.-smoothstep(.3,.8,length(g));
      n=normalize(n+slope(g.x,g.y)*u*2.*wide*.85*seen);
      c*=mix(.9,.48+.62*(1.-4.*u*u),seen)*(1.+.14*sin((l*.9+u*1.3)*6.2831853)*seen*fine);
      c*=.94+.12*fract(sin(floor(s)*12.9)*437.5);
      open*=mix(1.,1.-1.6*u*u,seen);
    }else{
      float ply=sin(W.y*190.+a*2.);
      c*=.86+.16*ply*(1.-smoothstep(.004,.012,px));
    }
    c*=.86+.3*nap.r;
    c=mix(c,c*vec3(.93,.95,1.06),tuft.r-.5);
    float fuzz=smoothstep(.62,.95,nap.r)*fine;
    c=mix(c,c*1.22+.02,fuzz*.5);
    float pinch=exp(-sq(seam/.022));
    n=normalize(n+across_*sign(seam)*pinch*.35);
    c*=1.-.35*pinch;
  }else if(K==Plush||K==Felt||K==Sheen){
    // Velvet that has been stroked for years: it lies this way here and that way there, and where it is thin one sees the cloth.
    soft=.5; napped=K==Plush?1.25:.6; shine=K==Plush?.06:.02; tight=9.;
    float lie=tuft.r+.5*tuft.b-.75;
    vec3 g=nap.rgb-.5;
    n=normalize(n+(g-n*dot(g,n))*(K==Plush?.34:.2)*(.35+.65*fine));
    c*=(K==Plush?.8:.88)+.34*nap.r*fine+.17*(1.-fine)+.32*lie*(K==Plush?1.:.4);
    float thin=sat(worn*1.5-.55+.9*(tuft.g-.5));
    vec2 t=(abs(n.y)>.6?Q.xz:abs(n.x)>.6?Q.zy:Q.xy)*vec2(74.);
    float cloth_=(.5+.5*sin(t.x))*(.5+.5*sin(t.y));
    vec3 bare=mix(vec3(bright(c)),c,.55)*1.5+.035;
    c=mix(c,bare*(1.-.3*cloth_*(1.-smoothstep(.005,.02,px))),thin*.8);
    napped*=1.-.6*thin;
#if !AS_ALP
    if(K==Sheen){
      // Changeable silk, let in: one colour of thread along and another across, and which of them one sees depends on where one stands.
      float in_=1.-smoothstep(-aa,aa,marks_.z), h_=dot(n,normalize(key-way+vec3(0.,1e-4,0.)));
      vec2 w=vec2(atan(W.z,W.x+1e-5)*.21,W.y)*150.;
      vec3 silk=mix(lin(B),lin(C),.5-.5*cos(7.2*h_+1.1*(tuft.r-.5)+2.4*M.y))*(1.1+.5*(.5+.5*sin(w.x))*(.5+.5*sin(w.y))*(1.-smoothstep(.003,.012,px)));
      c=mix(c,silk,in_); shine=mix(shine,.6,in_); tight=mix(tight,14.,in_); mirror_=.35*in_; napped*=1.-.5*in_;
      if(abs(marks_.z)<abs(seam)){ seam=marks_.z; sx=dFdx(seam); sy=dFdy(seam); across_=slope(sx,sy); }
    }
#endif
  }else if(K==Wire){
    soft=0.; shine=1.3; tight=40.; mirror_=1.; metal_=1.;
    c*=.9+.2*tuft.r;
    // Where it is worn it rusts.
    float rust=sat(worn)*smoothstep(-.25,.25,worn-.5+.9*(tuft.g-.5)+.4*(nap.r-.5));
    c=mix(c,vec3(.3,.095,.03)*(.6+.8*nap.g),rust); shine*=1.-.85*rust; mirror_*=1.-.9*rust;
  }else if(K==Eye&&texelFetch(rig,ivec2(${EYES + 1},row_),0).y<0.){
    // Half a table tennis ball, and a dot on it with a marker. The marker was nearly dry.
    soft=.6; shine=.22*step(.05,W.z); tight=30.; mirror_=.25;
    c*=.97+.06*tuft.r;
    float p_=max(length(fwidth(W)),.012);
    vec4 p=dotted(W.xy/.52,sign(Q.z),f0,vec4(f1.x*.86,f1.y*2.2,f1.zw),p_*2.);
    if(W.z>.05){ c=mix(c,lin(vec3(.13,.09,.15))*(1.+1.1*smoothstep(.6,.9,nap.r)),p.a); glint=1.-.6*p.a; }
  }else if(K==Eye){
    // A button of glass or a bead of horn with a face of its own: lids of the stuff that is round it.
    vec4 p=eyed(W.xy*1.04,sign(Q.z),f0,f1,A,false,max(length(fwidth(W)),.012));
    // The white of it may be of another colour: its second paint.
    vec3 iris=distance(A,B)>.004?B:vec3(1.);
    c=W.z<.05?lin(A):lin(p.a>0.?p.rgb*mix(vec3(1.),iris,bare_):A);
    float glass_=bare_*step(.05,W.z)*step(.01,p.a);
    shine=glass_; tight=120.; mirror_=.8*glass_; soft=.3; napped=1.-glass_;
${ODD_STUFFS}${FINERY}${GROWN}${PLUMAGE}${COAT_STUFFS}${STUFFING}
  else{ c=vec3(.012,.008,.012); }
  n=normalize(n-slope(dFdx(relief),dFdy(relief)));
#if AS_ALP
  if(K>=Hide){ cover=fourth(cover); if(cover<=0.) discard; }
#endif
  { vec3 g=(nap.rgb-vec3(.5,.53,.31))*rough_*fine+(tuft.rgb-vec3(.5,.53,.31))*wavy; n=normalize(n+g-n*dot(g,n)); }
  if(K==Plush||K==Felt||K==Sheen||K==Cloth||K==Silk||K==Leather){
    // Two pieces of it are sewn together, a patch as well: the edges sink in, and stitches go across from one to the other.
    if(abs(marks_.x)<abs(seam)){ seam=marks_.x; sx=dFdx(seam); sy=dFdy(seam); across_=slope(sx,sy); }
    float w=K==Plush?.034:K==Felt?.02:.015, pinch=exp(-sq(seam/w)), clear_=1.-smoothstep(.008,.03,px);
    if(pinch>.002){
      n=normalize(n+across_*sign(seam)*pinch*.75*clear_);
      c*=1.-.5*exp(-sq(seam/(w*.5)))*(1.-.5*smoothstep(.006,.03,px));
      vec3 run=dFdy(Q)*sx-dFdx(Q)*sy, ax=abs(run);
      float l=(ax.x>ax.y&&ax.x>ax.z?Q.x:ax.y>ax.z?Q.y:Q.z)/(w*2.9), u=fract(l)-.5, o=sq(u/.27)+sq((seam+.012*sin(floor(l)*7.))/(w*1.25));
      float on=(1.-smoothstep(.8,1.05,o))*clear_*(K==Plush?1.:.7);
      // Thread as thick as string: it lies on the cloth, throws a small shade and is twisted.
      c*=1.-.45*(1.-smoothstep(1.,1.7,o))*clear_;
      vec3 thread_=mix(vec3(.86,.68,.42),c*2.2+.04,K<Cloth?.22:.5)*(.62+.5*sqrt(max(1.-o,0.)))*(1.+.13*sin((u*5.+seam/w*1.6)*6.2831853));
      c=mix(c,thread_,on*.94);
      n=normalize(n+across_*seam/w*.8*on);
    }
  }
#if !AS_ALP
  if(K==Rubber||K==Beech){
    vec4 e0=texelFetch(rig,ivec2(${EYES},row_),0), e1=texelFetch(rig,ivec2(${EYES + 1},row_),0), e2=texelFetch(rig,ivec2(${EYES + 2},row_),0);
    if(e1.x>0.){
      bool dots=e1.y<0.;
      e1.y=abs(e1.y);
      float side=sign(Q.z), out_=e1.z;
      vec3 o=Q-vec3(e0.x,e0.y,e0.z*side), ahead=vec3(cos(out_),0.,sin(out_)*side), right_=vec3(ahead.z,0.,-ahead.x);
      float before_=dot(o,ahead)/e1.x;
      if(before_>-1.6&&e2.w>=0.){
        vec2 q=vec2(dot(o,right_),o.y);
        // Rouge, blown on; on wood it was dabbed.
        vec2 b=(q+vec2(side*e1.x*.5,e1.y*1.62))/(e1.x*vec2(1.75,.92));
        float red_=K==Beech?1.-smoothstep(.55,1.1,length(b*vec2(1.25,.95))+.35*(tuft.r-.5)):exp(-dot(b,b)*1.3);
        if(!dots||e2.w>0.) c=mix(c,lin(vec3(1.,.36,.33)),.62*red_*(.8+.4*tuft.r)*smoothstep(-1.6,-.7,before_));
        vec2 u=q/vec2(e1.x,e1.y);
        vec4 p=dots?dotted(u,side,f0,f1,max(px/e1.x,.02)):eyed(u,side,f0,f1,dis(c)*.97,true,max(px/e1.x,.02));
        c=mix(c,lin(p.rgb),p.a);
        // The paint is duller than the vinyl: a black eye stays black in the sun.
        glint=mix(glint,.1,p.a*(1.-smoothstep(.02,.25,bright(c))));
        if(f1.z<5.){
          // A brow: one stroke of a brush, thinner at its end.
          float t=q.x*side/e1.x, y=q.y-e1.y*1.36-f1.z*t*e1.y*.42+t*t*.03-f0.y*.03;
          float wide=e1.y*(dots?.26:.17)*(1.-.55*smoothstep(-.6,1.1,-t));
          c=mix(c,vec3(.02,.012,.02),stroke(y,wide,px)*(1.-smoothstep(.95,1.02,abs(t))));
        }
      }
    }
    float w_=abs(e2.w);
    if(w_>0.&&Q.x>e2.x-w_&&abs(Q.y-e2.y)<w_*2.){
      // On rubber it is a marker that drew it.
      vec4 p=lips(vec2(Q.z,Q.y-e2.y)/w_,f0.z,f0.w,f1.w,max(px/w_,.02),K==Rubber);
      c=mix(c,lin(p.rgb),p.a);
      glint=mix(glint,.2,p.a);
    }
  }
#endif
  c=mix(c,vec3(bright(c)),.04)+.004;
  // Velvet is dark where one looks straight into it and light where one looks along it: so one knows it from afar.
  if(K==Plush) c*=mix(.8,1.22,smoothstep(.2,.85,1.-sat(dot(n,-way))))*(1.+.22*(fleece(W*.13+f1.w*.07,M).b-.5));
  // Where nobody has finished the place yet he is a plan as well; and what the storm has eaten is grey, and then nothing.
#if !AS_ALP
  float ahead=his>.5||kept_||cut_?99.:finished(P,D), left=storm_?99.:before(P);
#if AS_GREY
  if(his<.5&&!kept_) ahead=-99.;
#endif
  if(left<0.){ if(his<.5&&dropped(P-n*.02,left)>0.) discard; ahead=-99.; }
  if(ahead<0.&&(his<.5||left<0.)){ c=lin(plan(P,n,dot(dis(c),GREY3)-.5)); shine=0.; mirror_=0.; napped=.1; soft=0.; if(odd_) own_=vec3(0.); }
#endif
#if AS_GREY
  if(his>.5){ c=vec3(bright(c))*.6+.25; }
#endif
#if AS_CARD
  c=lin(cardboard(K<Cloth?dis(c):paint,flatten(Q,n),0.)); shine=0.; mirror_=0.; if(odd_) own_=vec3(0.);
#endif
#if AS_ALP
  if(his<.5&&K<Hide) c=yields(c,P); // an ox does not turn grey where he rides on him
#else
  if(his<.5) c=yields(c,P);
#endif
  if(WET>0.){ shine=max(shine,WET*smoothstep(.2,.8,n.y)); tight=mix(tight,70.,WET); c*=1.-.22*WET*max(n.y,0.); }
  // The sun gets into wool that has a lamp in it before it is stopped: so its shadow, thrown by a coarser net of itself, does not lie on it in corners.
#if AS_ALP
  // The great ones throw their shadow with a coarser net than one sees, and it would lie on them in blotches: they ask a hand's breadth nearer to the sun (Plan.deep).
  float ahead_=K>=Hide?texelFetch(rig,ivec2(${EYES + 2},row_),0).x*size_:0.;
  float sun=sunbeam(P+(key+n*.5)*ahead_,n);
#else
  float sun=K==Cotton&&marks_.w>0.?woolsun(P+n*.12*size_,n):sunbeam(P,n);
#endif
  vec4 r=about(P,n);
  vec3 toEye=-way;
  float e=sat(dot(n,toEye)), l=dot(n,key);
  vec2 lies=inwards(sat(dot(N/max(length(N),1e-6)*(gl_FrontFacing?1.:-1.),toEye)));
  // A fold is darker, and redder: the light in it has come through the stuff.
  if(his>.5) r.rgb=mix(r.rgb,vec3(bright(r.rgb)),.45)*.75; // whatever colour the roof over them has (surface.ts)
  r.a*=open; r.rgb*=.4+.6*open;
#if AS_ALP
  flamesAt(P);
#endif
  vec3 lit=painted(c,n,sun,r,soft)*dull;
#if !AS_ALP
  // Yellow vinyl does not go green under a blue sky where it is rubbed pale either (what is pure yellow: \`golden\` in shade.ts).
  if(K==Rubber){
    float warm_=smoothstep(.05,.3,(min(c.r,c.g)-c.b)/max(c.r,.01))*(1.-.7*sun);
    lit=mix(lit,c*dot(lit/max(c,vec3(.004)),vec3(.45,.45,.1))*vec3(1.3,.95,.6),.8*warm_);
  }
#endif
  lit*=mix(pow(max(c,vec3(.02)),vec3(.32)),vec3(1.),smoothstep(.1,.85,open));
  // Whoever sits on him stands in the lamp that is held for him, at its edge.
#if AS_ALP
  float held_=1.-alpOwn[0].w;
#else
  const float held_=1.;
#endif
  if(his>.5) lit=lit*1.04+c*(glow*.2+shade*.42)*held_*(1.-.8*sun*smoothstep(-.05,.4,l))*(.35+.65*max(dot(n,normalize(toEye+vec3(0.,.55,0.))),0.));
#if AS_ALP
  // (From the last of the sun on in the light that is meant for him, own.ts.)
  if(his>.5&&held_<1.) lit+=c*ownLight(n)*(.8-.8*held_);
#endif
  else lit*=besideHisFeet(P,sun)*underHim(P);
  // Rubber and wax let the light in at their edges and out again on the other side.
  if(K==Rubber||K==Hard) lit+=c*c*glow*soft*(.2+.8*sun)*(.34*pow(1.-e,2.)*sat(.6-l)+.16*sat(-l));
#if AS_ALP
  // The sun on its other side, and the sky it mirrors: asked for once for everybody who wants to know it.
  bool blade_=K==Wing||((K==Plume||K==Pelt||K==Quill)&&worn>1.5);
  float beyond_=blade_||passes>0.?sunbeam(P+key*(blade_?.12:.7),key):0.;
  vec3 over_sky=vec3(0.), up_to=reflect(way,n);
  if(shine>0.||K==Silver||K==Brass||K==Eyeball) over_sky=airAt(vec3(up_to.x,max(up_to.y,0.),up_to.z));
#endif
${GROWN_LIGHT}
#if !AS_ALP
  if(K==Blown){
    // Hollow, and its wall no thicker than a cup's: what the sun throws in on one side comes out on the other, and is pinker for it. Whoever looks towards the sun sees it glow.
    float in_=sunbeam(P+key*large*2.3,key), facing=pow(1.-e,2.);
    vec3 dyed=c*sqrt(max(c,vec3(.004)))*1.25;
    lit+=glow*in_*dyed*((.03+.66*sat(.22-l)*(.4+.6*sat(.75+.5*n.y)))*(1.-.6*facing)+1.15*pow(max(dot(way,key),0.),3.)*sat(.45-l));
  }
#endif
${FINERY_LIGHT}
  lit+=lamplight(c,P,n);
  float edge=pow(1.-e,3.), back=max(dot(way,key)*.6+.4,0.);
  lit+=(c*.8+.045)*edge*napped*(shade*1.5*r.a+glow*back*back*1.1*(.25+.75*sun));
  if(shine>0.){
    vec3 h=halfway(way);
    float k=pow(max(dot(n,h),0.),tight)*(tight*.045+.25);
    lit+=glow*shine*k*sun*glint*mix(vec3(.36),c*1.4,metal_);
#if !AS_ALP
    if(K==Rubber) lit+=glow*sun*glint*.16*pow(max(dot(n,h),0.),150.)*6.;
#endif
    float fresnel=.045+.955*pow(1.-e,5.);
#if AS_ALP
    lit+=mirrors(up_to.y,over_sky,r,.2)*mirror_*glint*mix(vec3(fresnel*.8),c*1.3,metal_)*mix(1.,open,.8);
#else
    lit+=mirrored(reflect(way,n),r,K==Rubber?.45:.2)*mirror_*glint*mix(vec3(fresnel*.8),c*1.3,metal_)*mix(1.,open,.8);
#endif
  }
${COMBED}#if !AS_ALP
  if(K==Water){
    // A ball of water is a lens: the world stands on its head in it.
    vec3 aside=n*sign(dot(n,way)), to_=normalize(way-1.5*(aside-way*dot(aside,way)));
    float thick=pow(abs(dot(aside,way)),.7);
    vec3 through=mirrored(to_,vec4(r.rgb+shade*.3,1.),.22)*mix(vec3(1.),dis(c)*1.25,.35+.5*thick);
    lit=M.y>.5?mix(through,lit,.25)+glow*.12:through+c*(glow*.22+shade*.12);
    lit+=glow*vec3(.9,1.,.85)*pow(max(dot(aside,-key),0.),18.)*1.1;
  }
#endif
  lit+=own_;
  if(his<.5){
#if AS_ALP
    // When the sun is down the last light in the sky takes their fur as it takes the grass round them: on every hair at once it had been a lamp, and a sleeper lay there orange in a grey meadow (an art director, 2027-01-02).
    if(K==Pelt||K==Quill||K==Down){ float late_=smoothstep(.02,.1,discNight.w)*(1.-moonlight); lit=mix(lit,mix(vec3(bright(lit))*vec3(1.03,.97,1.),lit,.66)*.66,late_); }
    // Under the collar of the ox, where that comes off his neck as he looks round, it is dim and not black: one had looked into a hole there (two art directors, 2027-01-02).
    if(K==Leather) lit=max(lit,c*(shade*.5+glow*.07));
#endif
    lit=beamed(lit,c,P,n);
  }else{
    lit+=(c*1.1+vec3(.05,.03,.012))*pow(1.-e,2.6)*(glow*(.18+.75*max(dot(way,key),0.)*(1.-worn_()))+shade*.6)*(.55+.45*n.y)*.6;
    // Whoever is his wears the sun as he does (shade.ts); an eye is glass, and stays dark.
    if(K!=Eye&&K!=Glass&&K!=Water){
      vec3 to=sunward(n,toEye);
      lit=turnedAway(lit,n,to,r,K==Jelly?0.:.6);
#if AS_ALP
      // By the form he has and not by every fibre on it, or it is a scribble; and a ribbon that is sewn round him, and what is pinned to it, has no edge of its own.
      if(ghost<=0.&&K!=Wire&&K!=Hatfeather&&!(K==Felted&&worn<-.5)){
        vec3 form=N/max(length(N),1e-6)*(gl_FrontFacing?1.:-1.), side_=sunward(form,toEye);
        lit+=skyOver(sat(dot(form,toEye)),lies,side_,sun)*(.85+.3*nap.r)+edgeOfLight(lies,side_,sun,7.);
      }
#else
      if(ghost<=0.) lit+=edgeOfLight(lies,to,sun,napped>.4?4.+5.*nap.r:7.)*mix(vec3(1.),dis(c)*1.1+.12,.5);
#endif
    }
  }
#if AS_OLD
  lit=c*(shade+glow*step(.1,l)*sun);
#endif
  if(his<.5&&!cut_) lit=marked(lit,P);
  lit=mix(lit,burns.rgb/film.x,burns.a);
#if !AS_ALP
  if(his<.5) lit=running(lit,ahead);
#endif
  float dived=0.;
  if(his>.5){
    float under=tide.x-P.y+.035*sin(P.x*5.+time*2.6)+.03*sin(P.z*6.-time*2.1);
    dived=smoothstep(0.,.12,under);
    lit=mix(lit,mix(vec3(.06,.45,.5),top,.35)*(shade+glow*.3),dived*(ghost>0.?.3:.62));
    lit=mix(lit,(glow+shade)*.9,(1.-smoothstep(.03,.055,abs(under-.02)))*.9);
  }else lit=hazy(lit,storm_?far*.4:far,way,P.y);
#if !AS_ALP
  if(K==Glass||(K==Water&&M.y>.5)){
    // Its rim, thick and green, and a window with a cross in it that hangs where the sky is.
    float rim_=pow(1.-e,2.6);
    vec3 up_=reflect(way,n);
    vec2 pane_=vec2(dot(up_,normalize(vec3(key.z,0.,-key.x)+1e-4)),up_.y-.42)/vec2(.34,.26)+vec2(.5,0.);
    float window_=(1.-smoothstep(.86,1.,max(abs(pane_.x),abs(pane_.y))))*smoothstep(.05,.12,min(abs(pane_.x),abs(pane_.y)));
    float hot=pow(max(dot(n,normalize(key+toEye+vec3(0.,1e-4,0.))),0.),200.);
    if(K==Glass){
      cover=sat(1.15*rim_+.62*window_+hot*3.+.03);
      lit=mix(lit*.5+c*(shade*.55+glow*.25),(shade*1.15+glow*.55),sat(window_+hot*2.));
    }else{
      // Of its top one sees where it climbs up the glass, and what glitters.
      cover=.9*smoothstep(.88,.93,length(W.xz)/.56)+hot*3.;
      lit=mix(lit,shade*1.1+glow*.5,.6);
    }
    // No dots: it is there or it is not, softer by as much as the picture has samples.
    if(his>.5||film.y<.5){ if(cover<.5) discard; cover=1.; }
    else { cover=fourth(cover); if(cover<=0.) discard; }
  }
#endif
${GROWN_COVER}
#if !AS_ALP
  if(K==Soap){
    // One looks through it: there is only its thin rim, in all colours, a window that shines in it, and that window once more, small and upside down, on its far side. No dots.
    float r=length(film_.xy), way_=atan(film_.y,film_.x), rim_=smoothstep(.8,.97,r);
    vec2 q=mat2(.76,.65,-.65,.76)*(film_.xy-vec2(-.42,.46))/vec2(.24,.13), p=mat2(.76,.65,-.65,.76)*(film_.xy-vec2(.46,-.48))/vec2(.13,.07);
    float bright_=max(1.-smoothstep(.7,1.,length(q)),.8*(1.-smoothstep(.6,1.,length(p))));
    vec3 hue=.72+.28*cos(vec3(0.,2.1,4.2)+way_*1.5+r*7.+time*.6);
    lit=mix((glow*.45+shade*1.1)*hue,glow*.9+shade*1.6,bright_);
    cover=max(max(rim_*.95,bright_),.3*smoothstep(.55,.8,r))*(1.-smoothstep(1.-1.2*film_.z,1.+1.2*film_.z,r));
    if(his<.5){
      if(film.y<.5){ if(cover<.5) discard; cover=1.; }
      else { cover=fourth(cover); if(cover<=0.) discard; }
    }else if(cover<.5) discard;
  }
#endif
#if AS_ALP
  // Whoever is as large as an ox has the lens in him when he falls off his neck: what is nearer to it than two and a half metres is not there (the lead, 2027-01-01). kin.ts does the same for what is drawn by hand.
  if(his<.5) cover*=smoothstep(.9,2.6,far);
#endif
  // The picture knows by its fourth number where he is, and whoever belongs to him (surface.ts).
#if AS_OLD
  color=vec4(packed(lit),his>.5?1.:0.);
#else
  color=his<.5?vec4(packed(lit),partly(cover)):ghost>0.?vec4(packed(lit*1.15+glow*(.12+.25*dived)*(1.-e)*(1.-e)),mix(ghost,.86,dived)+(1.-ghost)*.45*smoothstep(.45,.85,1.-e)*(1.-dived)):vec4(packed(lit),0.);
#if AS_ALP
  // He has a thin dark line round him (film.ts); round every hair of a dandelion clock it made a black ball of it.
  if(K==Down&&his>.5&&ghost<=0.) color.a=SOLID;
  // Whoever else has a coat is written as he is: the soft dark leaves it alone then (alp/contact.ts), between the tufts of the ox it had drawn stripes, and across three chicks (an art director, 2027-01-02).
  if(his<.5&&color.a>.95&&(K==Hide||K==Coat||K==Pelt||K==Down||K==Leather)) color.a=0.;
#endif
#endif
}`
