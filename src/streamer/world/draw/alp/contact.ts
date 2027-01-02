// The soft dark where two things meet, on the alp: the foot of a stone in the turf, the joint between two boards, under a leaf, where his soles are on the rind. It is found in the picture itself, out of how far off each point
// is: in a few directions one looks how high what lies round about stands over the face of a point, and how much of the sky is left between. What lies within a hand counts most, what lies within a metre a little. It takes
// from the light of the sky and from what comes back, and less where the sun falls: there a foot as dark as in the shade is a stain. The passes it goes along with are those of film.ts (CORNERS, EVEN, SOFT, the first half of the film).
import { ALP } from './block'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : `${n}`)

/**
 * Two reaches out of the same looks, in metres: what lies nearer than the first counts whole, and beyond the second nothing does. A hand puts a thing on the ground; a metre does for logs, beams and his belly what that does for a
 * stone. The power says how dark it gets. (Half a metre instead of the whole one left the wood pile flat, 2027-01-01.)
 */
const HAND = { near: 0.03, far: 0.21, power: 3 }, ROUND = { near: 0.3, far: 1.2, power: 2.2 }
/** So many metres off both reach twice as far. He rides low, and sees the ground before a stone foreshortened: eight metres away a hand of it was three points deep, and no stone had a foot. */
const WIDENS = 9
/** How much blades count that stand before a blade: grass is nothing but edges, and would turn to soot. A stone among them, or his wheel, counts whole: that is its foot in the turf. */
const BLADES = 0.5
/** How much weaker it is in full sun. By 0.45, and nothing that stood in the sun had a foot (2027-01-01). */
const SUN = 0.25
/** Metres: from here on it goes, and there it has gone. */
const GOES = [50, 90] as const
/** The pinch where his cheese stands, for its edge is round and the light got in under it: on a path in the sun the ground was as bright right under the red as beside it, and one could not say whether he stood or flew (two art directors, 2027-01-02). From the middle of the spot it is `much` dark as far as `in`, in metres, and gone at `out`, whatever the
 * sun does there; and only on what lies as high as he stands. In the air there is none (alpStands.w): then his shadow waits on the ground for him (hero/mark.ts). */
const PINCH = { in: 0.34, out: 0.78, much: 0.72, high: [0.1, 0.45] } as const
/** His coat is full of bumps: how many metres over it one looks round, and how much of what one finds he gets. */
const COAT = { over: 0.016, much: 0.7 }

/** In CORNERS (film.ts), where depth, rays and the numbers of the air are. */
export const TOUCHES = `
${ALP}
uniform highp sampler2DShadow nearShade;
uniform sampler2D layer;   // the light as it was drawn; its fourth number says what sways, and where he is
uniform ivec2 looks;       // so many directions, and so many looks to each of their two sides
float lies_(ivec2 q){ return near/max(1.-texelFetch(depth,q,0).r,2e-6); }
vec3 at_(ivec2 q, vec2 s){ return rays*vec3((vec2(q)+.5)/s*2.-1.,1.)*lies_(q); }
/** By how many metres both of the two that lie so far to either side of a point are nearer than it is. */
float nearer_(ivec2 c, ivec2 o, vec3 p, vec3 to, vec2 s){ ivec2 most_=ivec2(s)-1; return min(dot(at_(clamp(c+o,ivec2(0),most_),s)-p,to),dot(at_(clamp(c-o,ivec2(0),most_),s)-p,to)); }
/** How much of the light from all round gets to this point, 0 to 1. */
float touched_(vec2 uv, float dither){
  ivec2 size_=textureSize(depth,0), most_=size_-1, c=min(ivec2(uv*vec2(size_)),most_);
  vec2 s=vec2(size_);
  vec3 p=at_(c,s);
  float far=lies_(c);
  if(far>${GOES[1]}.) return 1.;
  vec4 here=texelFetch(layer,c,0);
  // The face it lies on, out of those neighbours that go on with it.
  vec3 a=at_(min(c+ivec2(1,0),most_),s)-p, b=p-at_(max(c-ivec2(1,0),ivec2(0)),s), d=at_(min(c+ivec2(0,1),most_),s)-p, e=p-at_(max(c-ivec2(0,1),ivec2(0)),s);
  // (At the edge of the picture there is one on one side only.)
  vec3 n=cross(c.x==0||c.x<most_.x&&dot(a,a)<dot(b,b)?a:b,c.y==0||c.y<most_.y&&dot(d,d)<dot(e,e)?d:e);
  float much_=length(n);
  // No face, no dark: it would be black.
  if(!(much_>1e-12)) return 1.;
  n/=much_;
  float l=length(p);
  vec3 to=-p/l;
  if(dot(n,to)<0.) n=-n;
  // What goes thin is a sieve (shade.ts, partly): through the hem of old snow one sees the ground between its points, each of them a wall, and there it was black speckle. Who has something nearer on two opposite sides, one
  // point off, and two points off has not, lies in one: it begins again every other point. In a joint one point wide there is board on both sides then too.
  float point_=2.*length(rays[1])*far/s.y, least_=.35*point_;
  for(int i=0;i<4;i++){
    ivec2 o=i<2?ivec2(1-i,i):ivec2(1,i*2-5);
    if(nearer_(c,o,p,to,s)>least_&&nearer_(c,o*2,p,to,s)<=least_*2.) return 1.;
  }
  // A blade is lit as the turf it stands in, whichever way it happens to look.
  bool sways=here.a>.5&&here.a<.9;
  if(sways) n=normalize(n*.35+vec3(0.,1.,0.)+to*.2);
  // A hair off its face, or what is flat would be in its own way.
  p+=(to*.0008+n*.0006)*l;
  // And over him so far off that no bump of his coat shades the next: it was all soot.
  bool him_=here.a<.17;
  // (Nor does anybody else's coat get any: an ox has tufts as large as he is, and was striped.)
  if(him_&&length(eye+p-foot.xyz)>6.) return 1.;
  if(him_) p+=n*${COAT.over};
  float grows=1.+min(far,27.)/${WIDENS}., reach=min(${ROUND.far}*grows/point_,s.y*.16);
  if(reach<2.) return 1.;
  vec3 right=normalize(rays[0]), up_=normalize(rays[1]);
  float open_=0., wide_=0.;
  for(int i=0;i<looks.x;i++){
    float turn=(float(i)+dither)*3.14159265/float(looks.x);
    vec2 o=vec2(cos(turn),sin(turn));
    vec3 along=right*o.x+up_*o.y, flat_=along-to*dot(along,to), axis=normalize(cross(flat_,to)), m=n-axis*dot(n,axis);
    float ml=max(length(m),1e-4), lean_=sign(dot(flat_,m))*acos(clamp(dot(m,to)/ml,-1.,1.));
    // How high the face itself lets one look, to each side; and what stands over that, near by and round about.
    vec2 least=vec2(cos(lean_+1.5707963),cos(lean_-1.5707963)), high=least, higher=least;
    for(int j=0;j<looks.y;j++){
      float k=(float(j)+fract(dither*7.31+float(i)*.37+float(j)*.618))/float(looks.y);
      ivec2 by=ivec2(round(o*max(k*k*reach,1.2+float(j))));
      for(int w=0;w<2;w++){
        ivec2 q=c+(w==0?by:-by);
        if(any(lessThan(q,ivec2(0)))||any(greaterThan(q,most_))) continue;
        vec3 v=at_(q,s)-p;
        float dd=length(v), h=dot(v,to)/max(dd,1e-5), much=1.;
        dd/=grows;
        if(sways){ float who=texelFetch(layer,q,0).a; if(who>.5&&who<.9) much=${BLADES}; }
        high[w]=max(high[w],mix(least[w],h,much-much*smoothstep(${HAND.near},${HAND.far},dd)));
        higher[w]=max(higher[w],mix(least[w],h,much-much*smoothstep(${ROUND.near},${ROUND.far},dd)));
      }
    }
    for(int w=0;w<2;w++){
      vec2 h=w==0?high:higher;
      float h0=-acos(clamp(h.y,-1.,1.)), h1=acos(clamp(h.x,-1.,1.)), cn=cos(lean_), sn=sin(lean_);
      float arc=ml*.25*((cn+2.*h0*sn-cos(2.*h0-lean_))+(cn+2.*h1*sn-cos(2.*h1-lean_)));
      if(w==0) open_+=arc; else wide_+=arc;
    }
  }
  open_=clamp(open_/float(looks.x),0.,1.);
  wide_=clamp(wide_/float(looks.x),0.,1.);
  float dark=1.-pow(open_,${f(HAND.power)})*pow(wide_,${ROUND.power});
  vec3 P=eye+p;
  if(him_) dark*=${COAT.much};
  // Right under his cheese the ground is dark already (shade.ts, underHim).
  else{ vec2 o=(P.xz-touch.xz)/lay.w; dark*=1.-.12*touch.w*exp(-.5*dot(o,o)); }
  // What the sun gives it stays: how much of its light that is.
  float turned=max(dot(n,key),0.), lit=0.;
  if(turned>0.){
    vec3 q=(sunNear*vec4(P+n*sizes.x*(3.-2.*turned),1.)).xyz;
    if(max(max(abs(q.x),abs(q.y)),abs(q.z))<.97) lit=texture(nearShade,q*.5+.5-vec3(0.,0.,.00012));
    else { q=(sunFar*vec4(P+n*sizes.y*(2.5-1.8*turned),1.)).xyz; lit=max(max(abs(q.x),abs(q.y)),abs(q.z))>.98?1.:texture(wideShade,q*.5+.5-vec3(0.,0.,.0002)); }
  }
  float sky=bright(shade)*.8, sun=bright(glow)*turned*lit*sunny_(P);
  dark*=1.-${SUN}*sun/(sun+sky);
  // Nothing falls on what shines by itself (at night a lawn in the light of a lamp is brighter than moon and sky make it, and does not shine); and what is nearly black gets little more, or it is a hole: so it was in the straw under his wheel, and in the shade of a garden bed.
  // (His wheel itself has none of it.)
  float pinch_=him_?0.:${PINCH.much}*alpStands.w*(1.-smoothstep(${PINCH.in},${PINCH.out},length(P.xz-alpStands.xy)))*(1.-smoothstep(${PINCH.high[0]},${PINCH.high[1]},abs(P.y-touch.y)));
  float seen_=bright(unpacked(here.rgb));
  dark*=(1.-smoothstep(1.1,2.2,seen_/(sun+sky+bright(glow)*.15))*smoothstep(.2,.6,seen_*film.x))*mix(.45,1.,smoothstep(.0004,.007,seen_*film.x));
  return 1.-max(dark*(1.-smoothstep(${GOES[0]}.,${GOES[1]}.,far)),pinch_);
}
`

/** In whatever lays it over the light: what is dark goes towards its own colour, for the light down there has been thrown to and fro by the thing itself (Jimenez' many bounces). Brown on wood, green in grass, and never grey. */
export const DARKENS = `
vec3 darkened(vec3 c, float open_){
  // Not all of its colour: what lies between brown logs had looked burnt.
  vec3 own=c/max(max(c.r,max(c.g,c.b)),1e-4); own=mix(vec3(bright(own)),own,.55)*.7;
  vec3 a=2.0404*own-.3324, b=-4.7951*own+.6417, d=2.7552*own+.6903;
  return c*max(vec3(open_),((open_*a+b)*open_+d)*open_);
}
`
/** For whoever looks at it: \`off\`, and the alp has the shade of corners of the island, as it had until 2027-01-01 (\`world.contact(false)\`, \`&contact=0\`); \`alone\`, and one sees nothing else. */
export const CONTACT = { off: /[?&]contact=0/.test(globalThis.location?.search ?? ''), alone: false }
/** Directions, and looks to each of their two sides, by how weak the machine is. */
export const LOOKS: readonly (readonly [number, number])[] = [[2, 4], [1, 4], [1, 3]]
