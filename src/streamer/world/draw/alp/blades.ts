// The grass of the alp, blade by blade: turf where it is mown, and high grass in stands. Nobody keeps a list of them: each comes from its place on the map alone, so it is always the same one there (as draw/tufts.ts does it on the island).
import { AIR } from '../light'
import { COVER_DEEP } from '../cover'
import { COMMON } from '../shade'
import { WIND } from '../wind'
import { BLOTS } from '../marks'
import { MOVED, PATCHES, SHADES, SOWN } from './glsl'

/** The nearest distance at which a plant changes its net, as a part of the farthest (`handed`). */
export const HANDS = 0.84
/**
 * On a weaker machine there are fewer tufts far off, and each blade of those is broader (meadow.ts, `THINS`). Every tuft has a number of its own, from 0 to 1, and those with the highest go first, one after the other over a tenth of the way: so the thinner meadow is the same one with less in it. In high grass that is the
 * first of its dice; in the turf it comes from the square it stands in, in whole numbers, which come out the same here and on the card: there `ordered` is `order`.
 */
export function ordered(a: number, b: number, ring: number): number {
  let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(ring, 83492791)
  h ^= h >>> 13
  h = Math.imul(h, 1540483477)
  h ^= h >>> 15
  return (h & 1023) / 1024
}
/** As many times as many as there are to be are looked at: the last tenth of them is on its way. */
export const SHARED = 1.1
/** What a vertex of the meadow needs before it knows what it is: where in the picture's rings it stands, and on what. */
export const PLACED = `
${AIR}
uniform mat4 vp;
uniform vec2 corner;
uniform int across;
uniform vec4 ring;    // metres apart, from, to; of blades a number of its own for each ring, of plants whether it is their last net
uniform highp sampler2D heights;
uniform sampler2D bed;
uniform highp sampler2D cover;
uniform vec4 covered; // its middle, half a side, the lowest height it knows
${COMMON}
${WIND}
${SOWN}
${PATCHES}
${MOVED}
#ifndef DARK
${SHADES}
#endif
vec4 roll(vec2 p){ vec4 q=fract(vec4(p.xyx,p.x+p.y)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
/** One ring goes over into the next one by one: each has a distance of its own at which it is gone. */
float ringed(float d, float own){
  float in_=ring.y<=0.?1.:smoothstep(ring.y*(.84+.3*own)-.02,ring.y*(.94+.3*own),d);
  return in_*(1.-smoothstep(ring.z*(.62+.3*own),ring.z*(.74+.3*own),d));
}
/**
 * A plant has three nets, and one takes over from the other at a distance of the plant's own, whole and at once: they stand in the same place petal by petal. (As a ring of blades does it, which lies over the next one, a flower had sunk into the ground for a metre and come up again: 2027-01-01.) The last one shrinks away. \`ring.w\`: 1 for
 * that. Which plants have to be there for it, meadow.ts \`plants\` says with the same number.
 */
float handed(float d, float own){
  float k=mix(${HANDS},1.,own);
  if(d<ring.y*k||(ring.w<.5&&d>=ring.z*k)) return 0.;
  return ring.w<.5?1.:1.-smoothstep(ring.z*(.62+.3*own),ring.z*(.74+.3*own),d);
}
/** How high the land lies there as it is drawn, on the one or the other triangle of a square (ground.ts): what lies flat on it would else be half buried or hang over it. */
float ground(vec2 p){
  vec2 g=clamp((p+lay.x)/lay.y,vec2(0.),vec2(lay.z-1.001)), u=fract(g);
  ivec2 i=ivec2(g);
  float a=texelFetch(heights,i,0).r, c=texelFetch(heights,i+ivec2(1,1),0).r, b=texelFetch(heights,i+(u.x>u.y?ivec2(1,0):ivec2(0,1)),0).r;
  return u.x>u.y?a+(b-a)*u.x+(c-b)*u.y:a+(b-a)*u.y+(c-b)*u.x;
}
/** How high it may be there: not through what lies on it. */
float room(vec2 p, float y){
  vec2 v=(p-covered.xy)/covered.z*.5+.5;
  if(max(abs(v.x-.5),abs(v.y-.5))>.49) return 99.;
  vec2 w=vec2(.16,-.1)/covered.z;
  return min(textureLod(cover,v,0.).r,min(textureLod(cover,v+w,0.).r,textureLod(cover,v-w,0.).r))*${COVER_DEEP}.+covered.w-y;
}
/** At how much of its way up, from foot to tip, a blade has bent so far: nearly straight at its foot, and the more the thinner it gets. In high grass most of it in the upper third, as its own weight does it (an art director, 2027-01-02: "a wall of little straight edges"). */
#ifdef HIGH
const vec2 BOWS=vec2(.333,.0444); // the middle of it from 0 to u, and half of how far it strays from that, squared: of u to the second
float curls(float u){ return u*u; }
#else
const vec2 BOWS=vec2(.444,.044);  // and of u to the 1.25th
float curls(float u){ return u*sqrt(sqrt(u)); }
#endif
/**
 * Where a blade is \`u\` of its way up, along and up, for one a metre long: it leans \`a\` at its foot and has turned \`b\` more at its tip (radians). It is as long however much it bends, and it bends along all of itself: it had gone up like a stick and broken over in its last two pieces (an art director: "bends at elbows", 2027-01-01).
 */
vec2 arched(float a, float b, float u){
  float k=curls(u), c=a+b*k*BOWS.x, l=u*(1.-BOWS.y*b*b*k*k);
  return vec2(sin(c),cos(c))*l;
}
/** How much light of the sky is left between so many metres of grass over a point. */
float under_(float over, float thick){ return .4+.6*exp(-max(over,0.)*.23*thick); }
`

export const BLADE_VERTEX = `
layout(location=0) in vec4 blade; // from side to side, up, which one of its tuft, 0
#ifdef HIGH
layout(location=4) in vec4 plant; // where its tuft stands, and two dice of that (alp/flora/stands.ts)
#else
layout(location=4) in vec2 cell;  // the square of its ring it stands in (meadow.ts, \`lawn\`)
#endif
uniform vec4 shape;   // how broad, how tall, how many of them there are, how far they stand round their middle
uniform vec4 thins;   // from how many metres on there are fewer, and from where on no fewer than how many; and how much broader they are there
${PLACED}
#ifndef HIGH
float order(ivec3 c){
  uint h=uint(c.x*73856093)^uint(c.y*19349663)^uint(c.z*83492791);
  h^=h>>13; h*=1540483477u; h^=h>>15;
  return float(h&1023u)/1024.;
}
#endif
out vec4 P_u, N_v, S_s, C_a;
flat out vec2 own_;
void none(){ gl_Position=vec4(2.,2.,2.,1.); P_u=N_v=S_s=C_a=vec4(0.); own_=vec2(0.); }
// How far over a blade goes at the most, radians: no more than 18 degrees from one of its joints to the next, of which it has six in the high grass near by and four in the turf (meadow.ts).
// And how broad it still is towards its tip, of what it would be (what stands before the sky ends in a hair), and at its foot (where one sees that on a path it comes out of the earth, and was not cut off over it).
#ifdef HIGH
const float MOST_=1.55, SHARP_=.66, FOOT_=.7;
#else
const float MOST_=1.25, SHARP_=1., FOOT_=.42;
#endif
void main(){
#ifdef HIGH
  vec4 r=roll(plant.zw*811.), k=roll(plant.wz*577.+blade.z*13.);
  vec2 mid=plant.xy,
#else
  vec4 r=roll(cell+ring.w*91.), k=roll(cell*1.7+blade.z*13.+ring.w*37.);
  vec2 mid=(cell+.5+(r.xy-.5)*.96)*ring.x,
#endif
  at=mid+(k.xy-.5)*shape.w;
  vec4 g=sown(at);
#ifndef HIGH
  // Along a path it gathers to tufts, each from one root (\`rootAt\`); as far off as one sees single blades.
  // (Not every one of them: between the tufts short turf goes on for a step, or they stood there like something somebody has planted.)
  vec4 root_=vec4(0.,0.,0.,1.);
  if(ring.x<.5&&g.w<5.5&&g.x<3.6){
    vec4 grows_;
    root_=rootAt(floor(mid/ROOTS),grows_);
    if(fract(k.y*9.7+k.w*2.3)<root_.w) root_.z=0.;
    else if(root_.z<0.) { none(); return; }
    if(root_.z>0.){ at=root_.xy+(k.xy-.5)*mix(.3,.13,root_.w)*root_.z; g=grows_; }
  }
#endif
  float d=length(at-eye.xz), size=ringed(d,r.z), fewer_=smoothstep(thins.x,thins.y,d), left_=mix(1.,thins.z,fewer_)*${SHARED.toFixed(2)};
#ifdef HIGH
  size*=1.-smoothstep(left_-.1,left_,plant.z);
#else
  size*=1.-smoothstep(left_-.1,left_,order(ivec3(cell,ring.w)));
#endif
  if(size<.02||max(abs(at.x),abs(at.y))>lay.x-2.) { none(); return; }
  vec3 big=textureLod(marks,vec3(at/61.,${BLOTS}.),0.).rgb, small=textureLod(marks,vec3(mid/9.,${BLOTS}.),0.).rgb;
  float tall, broad, bends, px=DRAWN*d;
#ifdef HIGH
  if(g.x<1.05||k.z>shape.z*g.y) { none(); return; }
  // A few stand over the others; most are lower, and the lowest make it dense at its foot.
  float over=k.w*k.w;
  tall=g.x*mix(.42,1.,1.-over)*mix(.86,1.12,r.w)*smoothstep(1.05,2.,g.x);
  broad=mix(.046,.088,k.z*k.z)*(.8+.35*small.r);
  // What is thin stays low: against the sky stand the broad ones, and a third fewer of them.
  tall*=mix(.7,1.,smoothstep(.1,.5,k.z));
  bends=.25+.75*k.x*k.x+.25*over;
  // It stands in fans, two to four metres across: in the middle of one they stand close and up, and the farther out the more they lean away from it, all of them one way, and bend over the last third. Each blade for itself it had been a wall of crossing strokes
  // (two art directors, 2027-01-02). Where two fans meet it is open and dark down to the root. A third of those in the middle, the straight ones, are not there.
  vec2 fan_=mat2(.83,.56,-.56,.83)*at/2.9+.35*vec2(sin(at.y*.71),sin(at.x*.63)), cell_=floor(fan_);
  vec4 f_=roll(cell_*3.7+19.);
  vec2 from_mid=transpose(mat2(.83,.56,-.56,.83))*(fan_-cell_-.5-.3*(f_.xy-.5))*2.;
  float rim_=clamp(length(from_mid),0.,1.3), pocket_=smoothstep(.62,1.05,rim_);
  if(k.y*k.y+rim_<.26) { none(); return; }
  tall*=mix(1.08,.84,rim_*rim_)*mix(.9,1.12,f_.z);
  bends*=mix(.8,1.45,smoothstep(.2,.9,rim_));
#else
  // Under a stand there is none of it but at its edge. And towards the path it thins out in bays.
  float hem_=g.w+2.1*smoothstep(.42,.7,small.r*.6+textureLod(marks,vec3(at/17.,${BLOTS}.),0.).g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2, worn=smoothstep(-.9,.9,hem_);
  // Where there is little of it whole tufts are missing, and not blades out of each: a blade alone on the bare path looked like litter.
  float tuft=tufty(at);
  bool rooted_=root_.z>0.;
  // (Of all the blades that gather at one root some twenty stay, in whatever ring: so many there are in \`ring.x\` squared.)
  if(rooted_?fract(k.z*5.3+k.x*3.7)*(1.-root_.w)>7.6*ring.x*ring.x*(.4+.7*root_.z):(ring.x<.5?hem_<1.05||g.w<.5:hem_<-.1)||g.y*worn*shape.z*(.62+.7*tuft)<k.z*.3+.7*fract(r.z*7.3+r.w*3.1)||g.x>3.6+k.x) { none(); return; }
  tall=rooted_?clamp(g.x,.62,1.05)*(.25+.85*root_.z)*mix(1.3,.66,k.w*k.w)*mix(.62,1.12,k.z):min(g.x,1.05)*mix(.6,1.15,k.w*k.w*.7+.3*r.w)*mix(.6,1.,worn)*rises(tuft);
  broad=mix(.022,.046,k.x)*(rooted_?.74:1.);
  // Of a tuft one blade in five is last year's, and lies low.
  float dead_=rooted_?step(.8,fract(k.x*13.3+k.z*5.1)):0.;
  bends=.25+.85*k.y*k.y;
  // Where the snow has gone only now most of it still lies as that had pressed it, brown, and here and there a fresh one comes up through it.
  float old_=thawed(g)*step(fract(k.x*9.1+r.z*5.3),.78);
  tall=mix(tall,mix(.35,1.05,k.w),old_);
  broad*=1.+.1*old_;
#endif
  tall*=size*shape.y;
  float y=ground(at);
  // In the way of whoever looks at him, and right before the lens.
  vec3 seen=sight(at);
  vec4 st=stirred(at);
  vec2 b2=textureLod(bed,((at+lay.x)/lay.y+.5)/lay.z,0.).xy;
  float up_=sqrt(max(1.-dot(b2,b2),0.));
  // (Right before an edge it is still level: land.ts.)
  if(up_<.86){ vec2 rise_=vec2(ground(at+vec2(.3,0.))-ground(at-vec2(.3,0.)),ground(at+vec2(0.,.3))-ground(at-vec2(0.,.3)))/.6; up_=max(up_,1./sqrt(1.+dot(rise_,rise_))); }
  // Where the ground is so steep that it is rock (land.ts, bare_ there: the same sum) none of it stands but along the hem: it had gone on there for five degrees more, as cut slivers on what looked like concrete (an art director, 2027-01-01).
  // (And it does not end there as if cut with scissors: the last of it is short and yellow, and a few stand out on the bare earth.)
  float bares_=0.;
  if(up_<.9){
    float bare_=.775-up_+.22*(textureLod(marks,vec3(at/17.,${BLOTS}.),0.).r-.5)+.12*(textureLod(marks,vec3(at/71.,${BLOTS}.),0.).b-.5);
    if(bare_>.012+.07*k.z*k.z*k.z) { none(); return; }
    bares_=smoothstep(-.06,.02,bare_);
  }
  tall*=mix(.55,1.,smoothstep(.62,.74,up_))*(1.-.5*bares_);
#ifdef HIGH
  // On the line to him a blade is gone or lies there whole, one in twenty-five, and one in ten where his wheel has just been: cut down to a stub it had been a small leaf printed on the ground (an art director, 2027-01-01).
  float die_=fract(k.z*37.1+k.y*11.7), share_=.04+.06*clamp(st.z,0.,1.), lies_=1.-smoothstep(share_-.008,share_,die_), down_=lies_*smoothstep(.15,.7,seen.z);
  tall*=mix(1.-smoothstep(die_*.5,die_*.5+.3,seen.z),mix(1.,min(1.,2.8/tall),down_),lies_)*smoothstep(.6,1.4+.17*tall,d);
#else
  tall*=mix(1.,.6,seen.z);
#endif
  // (As much room as it is high, up to three metres: asked for no more than one of them, all that is taller had come up through the top of every boulder and stood there on bare stone. What hangs higher than that is a rail or a bough, and it grows on under those.)
  if(tall<.05||room(at,y)<min(tall,3.)*1.1) { none(); return; }
  // A tuft bends one way, and the tuft beside it nearly so; one in eight goes its own.
  float own_way=step(.87,fract(k.y*7.7+r.w*3.3)), turn=small.b*12.57+big.g*6.28+(k.y-.5)*mix(1.5,6.28,own_way), up=blade.y, side=blade.x;
  vec2 way=vec2(cos(turn),sin(turn));
#ifdef HIGH
  // All of it has grown up under one wind, and each fan is a sweep of its own in that: whoever stands in it goes the way of his neighbours. (A few seed stems stand through it as they like: with one in ten of them, and each fan out to all its sides, the strokes crossed wherever one looked.)
  way=normalize(mix(vec2(.84,.54)*1.25+from_mid*.8+1.3*(f_.zw-.5),way,mix(.13,.8,step(.965,k.w)))+1e-4);
#endif
  vec2 wind=blown(at,k.w)+rung_(at);
  float flat_=clamp(st.z,0.,1.)*.93;
#ifdef HIGH
  flat_=max(flat_,.95*down_);
#else
  flat_=max(flat_,old_*mix(.72,.94,k.y));
#endif
  // What stands right beside the lens leans away from it, or its tips hang into the picture from above.
  vec2 push=st.xy*1.25+seen.xy*.9+(at-eye.xz)/max(d,.3)*(1.-smoothstep(1.,5.,d))*.75;
#ifdef HIGH
  // (What lies there lies criss-cross.)
  float beside_, quiet_=quiet(vec3(at.x,y+.6*tall,at.y),beside_);
  vec2 parts_=quiet_>0.?parted(vec3(at.x,y+.6*tall,at.y),beside_):vec2(0.);
  bends*=1.-.5*length(parts_);
  vec2 lean=mix(way*(.2+.1*k.z+.3*smoothstep(.1,1.,rim_)+.25*f_.y)*(1.-.7*length(parts_))+wind*.62+push+parts_*.42,vec2(cos(k.w*41.),sin(k.w*41.)),down_);
#else
  // (That lies every way, and more of it down the slope.)
  vec2 lean=way*mix(.32,.8,old_)+wind*.5*(1.-old_)+push*.8+b2*1.1*old_;
  // Where a path begins it hangs over its edge, tuft by tuft: nothing holds it up on that side. (That is for what stands too far off to have a root of its own.)
  // So far it leans out: ten to twenty-five degrees over the ground, and longer than the rest of it, for nobody mows there.
  // The last row all of it, or a single one stood up on the way; behind that four out of five.
  float last_=root_.w<1.?0.:1.-smoothstep(.5,1.7,hem_), hangs_=last_*(1.-smoothstep(1.2,2.6,g.w))*mix(smoothstep(.1,.4,r.w)*step(k.x,.8),1.,smoothstep(.6,.95,last_));
  vec2 off_way=vec2(0.);
  if(hangs_>0.){ off_way=vec2(g.w-sown(at+vec2(.7,0.)).w,g.w-sown(at+vec2(0.,.7)).w); off_way*=hangs_/max(length(off_way),.15); tall*=1.+hangs_*(.35+1.1*k.y); }
#endif
  lean/=max(1.,length(lean)*.72);
  // All that moves it and its own weight bend it one way together: it stands in one plane, as a blade does.
  vec2 bent=lean*.95+way*bends*1.15;
  float much=max(length(bent),1e-3), from_=min(.38*length(lean),.6), more=min(much,MOST_-from_);
  bent/=much;
  // Where it is pressed down it leans from its foot on, and keeps its length. But not all of them one way: that was combed hair.
  from_=mix(from_,1.52,flat_);
  // (Most of them the way he went: that is a track (stir.ts). Each its own way they were cuttings that somebody had dropped.)
  if(flat_>.05){
    float a_=(k.y-.5)*.9*flat_, went_=length(st.xy);
    if(went_>.15) bent=normalize(mix(bent,st.xy/went_,.75*flat_)+1e-4);
    bent=mat2(cos(a_),sin(a_),-sin(a_),cos(a_))*bent;
  }
#ifndef HIGH
  if(rooted_){
    // Up and out from its root to all sides, the inner ones nearly upright and the outer ones forty degrees over the ground, a little more of them towards the path, where nothing stands beside them; and each bends over along all of itself.
    // Nor is it a star: what grew on one side had the light, or the better ground.
    vec2 own_=fract(root_.xy*vec2(7.31,5.77)+root_.yx*vec2(3.1,1.7));
    float way_=own_.x*6.2832+(k.y-.5)*mix(2.6,6.2832,own_.y);
    vec2 off_=clamp(vec2(g.w-sown(at+vec2(.7,0.)).w,g.w-sown(at+vec2(0.,.7)).w),-1.,1.);
    // (What moves it is added to how far it leans: so it goes over through the upright, and does not turn round where it stands.)
    float leans_=mix(.06,.78,k.w)+(1.-root_.w)*.3*k.w+.55*dead_, bows_=mix(.25,1.05,k.x*k.x+.2*k.z)*mix(1.,.6,k.w);
    vec2 over_=normalize(vec2(cos(way_),sin(way_))+off_*.5)*(leans_+bows_)+wind*.5+push*1.1;
    float all_=max(length(over_),1e-3);
    bent=over_/all_;
    all_=min(all_,1.7);
    from_=mix(all_*leans_/(leans_+bows_),1.5,flat_); more=min(all_-all_*leans_/(leans_+bows_),MOST_);
  }
  if(hangs_>0.){ bent=normalize(mix(bent,off_way+bent*.6,clamp(hangs_*1.4,0.,1.))+1e-4); from_=mix(from_,max(from_,mix(.95,1.2,k.w)),hangs_); more=mix(more,min(more,.4),hangs_); }
#endif
  more*=1.-flat_;
#ifdef HIGH
  // A blade that stands beside the line to him and hangs over it lies down as a whole: from joint to joint it is longer than he is broad.
  // (Or is not there, as above.)
  tall*=1.-(1.-flat_)*smoothstep(0.,.8,max(sight(at+bent*arched(from_,more,1.).x*tall).z,max(sight(at+bent*arched(from_,more,.62).x*tall).z,sight(at+bent*arched(from_,more,.3).x*tall).z)));
  if(tall<.3) { none(); return; }
#endif
  // And whatever of it is still over that line lowers all of it, and never single corners: pressed down one by one they had been knees.
  float lower=1.;
  for(int i=1;i<4;i++){
    vec2 q=arched(from_,more,float(i)/3.)*tall;
    vec3 Q=vec3(at.x+bent.x*q.x,y+q.y,at.y+bent.y*q.x);
    lower=min(lower,(cleared(Q,y).y-y)/max(q.y,.06));
  }
  lower=clamp(lower,.05,1.);
  vec2 arc=arched(from_,more,up)*tall;
  vec2 out_=bent*arc.x;
  float high=arc.y*lower, leans=from_+more*curls(up);
  // The way it goes there.
  vec3 T=vec3(bent.x*sin(leans),cos(leans)*lower,bent.y*sin(leans));
  T/=max(length(T),.05);
  // Its face turns a little as it goes up; it bends over its flat side.
  float t2=atan(bent.y,bent.x)+1.57+(k.w-.5)*1.5*up+(r.x-.5)*.9;
  vec3 S=vec3(cos(t2),0.,sin(t2));
  S-=T*dot(S,T);
  S/=max(length(S),.05);
  // Seen from its edge a blade would be nothing, and its tip a needle that hangs in the air: it turns a little to whoever looks.
  vec3 V=eye-vec3(at.x+out_.x,y+high,at.y+out_.y), F=cross(T,V);
  F/=max(length(F),1e-3);
  float thin_=1.-smoothstep(0.,.45,abs(dot(cross(S,T),V))/max(length(V),.01));
  S=mix(S,F*(dot(F,S)<0.?-1.:1.),thin_*.75);
  S/=max(length(S),1e-3);
  vec3 N=cross(S,T);
  // (What lies there shows its foot too: torn and not cut, or it was a ribbon.)
  float slim=(1.-up*up)*(1.+.35*up)*mix(1.,SHARP_,smoothstep(.45,.9,up))*mix(mix(FOOT_,.12,flat_),1.,min(up*mix(3.5,5.,flat_),1.));
  // Where a pixel has one sample (../steady.ts) half a blade is never less than what none of them can miss, but at its very tip: far stalks had been rows of dots.
  broad*=mix(1.,thins.w,fewer_);
  float w=again.z>.5?max(broad*shape.x*slim,px*.71*min((1.-up)*7.,1.)):max(broad*shape.x,px*.62)*slim;
  vec3 P=vec3(at.x+out_.x,y-.03+high,at.y+out_.y)+S*side*w*.5;
  // What lies on the ground goes up and down with it, and one over the other.
  if(flat_>.3) P.y=mix(P.y,ground(P.xz)+.03+.14*fract(k.z*5.3+r.w*7.7)*up*(1.3-up)+.25*high,smoothstep(.3,.85,flat_));
#ifdef DARK
  P_u=N_v=S_s=C_a=vec4(0.); own_=vec2(0.);
  gl_Position=vp*vec4(P,1.);
  return;
#else
  // What light there is: the sun past houses and trees, then through the grass; the sky between the blades.
  // Where it is pressed down, and where it makes way, the sky looks in.
  float free=max(flat_,seen.z), over_=max(g.x*.9-high,0.)*(1.-.7*free);
#ifdef HIGH
  float through=mix(through_(P.xz,high,b2),1.,.3*free), past_=sunbeam(P,vec3(0.,1.,0.)), sun=through*mix(.5,1.,stemmy(P+key*.5,.7))*past_, open_=under_(over_,1.);
  // Dark at the root between two fans, and as light as before higher up.
  float root_=pocket_*(1.-smoothstep(.12,.62,up))*(1.-.7*free);
  open_*=1.-.62*root_; sun*=1.-.7*root_;
#else
  // Each throws a shadow on the next one: near by that is the picture of them from the sun, and everywhere the tufts on each other, and its own foot stands in the dark.
  float deep_=mix(.46,1.,smoothstep(0.,.8,high/max(min(g.x,1.05),.2))), through=min(stemmy(P+key*.12,flecks(at,through_(P.xz,high,b2))),between_(P.xz,high,min(g.x,1.05)))*mix(deep_,1.,.25), past_=sunbeam(P+vec3(0.,.1,0.),vec3(0.,1.,0.)), sun=through*past_, open_=deep_*mix(.5,1.,(1.-smoothstep(.8,2.5,g.x)));
#endif
  float gust_=gusts(at), side_, calm=quiet(P,side_);
  vec2 lies=patched(at,gust_,d);
  // In the quiet no blade throws its shadow on the next: it is one even light, little darker at its foot than at its tip. (Dark altogether it was a wall, and the meadow gloomy: what a stranger saw.)
  // (Less of it where one looks into the sun, for there it comes through them.)
  float into_=max(dot(normalize(P-eye),key),0.);
  into_*=into_*into_;
  sun=mix(sun*patchy(lies),past_*mix(.21,.42,up)/(1.+2.6*into_),calm);
  // When the sun has gone the grass goes out, and he does not: by the moon only one tuft in five still has silver on its tips, and behind him none.
  if(discNight.w>.02) sun*=1.-GRASS_DUSK*afterglow-moonlight*(1.-mix(GRASS_MOON.x,GRASS_MOON.y,step(.8,fract(r.x*7.3+r.w*3.9))*(1.-min(calm*1.6,1.))));
  // And the dark side of a clump has less of the sky.
  open_=mix(open_*mix(.78,1.,lies.x),.84-.2*into_,calm);
  // Fresh or parched, blue or yellow in its green, straw of last year. All of it close together: what is bright in a picture is he, and a flower (the art director, 2027-01-01).
  float dry=(1.-smoothstep(.2,.62,g.z))*.5+(big.r-.5)*.7, own=fract(k.z*7.3+r.x*3.1);
#ifdef HIGH
  vec3 c=mix(vec3(.3,.44,.14),vec3(.41,.525,.17),clamp(own*.8+dry*.5,0.,1.));
  c=mix(c,vec3(.27,.425,.18),step(.8,fract(own*5.7))*.6);
  float straw=step(.94-.06*clamp(dry,0.,1.),fract(own*11.3+k.x));
#else
  vec3 c=mix(vec3(.285,.435,.135),vec3(.395,.515,.165),clamp(own*.7+dry*.6,0.,1.));
  float straw=max(step(.94-.06*clamp(dry,0.,1.),fract(own*11.3+k.x)),dead_);
#endif
  // (Behind him one blade is nearly the green of the next, or the wall of them is as full of lines as he is; and a yellow one would be a needle.)
  c=mix(c,vec3(.335,.465,.155),.55*calm);
  straw*=1.-.8*calm;
  // (It dries from its tip down, and its foot is the last to go: as gold from top to bottom they had been paper.)
  c=mix(c,vec3(.69,.58,.37),straw*.85*smoothstep(-.05,.75,up));
#ifdef HIGH
  // Deep and blue at its foot, warm and light at its tip: that is what gives a meadow its depth, from the hill too (Codex's meadow had it, 2026-12-31).
  // (Its lowest third is not half as light as its tip, or a stand of it glows from top to bottom.)
  c*=mix(mix(vec3(.41,.53,.62),vec3(.62,.69,.71),calm),mix(vec3(1.28,1.18,1.02),vec3(1.15,1.09,1.),calm),smoothstep(.12,.95,up));
#else
  c=mix(c,mix(vec3(.55,.42,.28),vec3(.4,.3,.21),own)*(.8+.4*k.w),old_);
  // Before it ends at a bare spot it is thin and yellow.
  c=mix(c,vec3(.47,.47,.215),max(.55*(1.-smoothstep(.12,.55,tuft)),.7*bares_));
  // Pale at its foot, where no light comes; and each tuft has a green of its own, the more of it the farther off, where one sees them and no longer their blades.
  c=mix(mix(c,vec3(.5,.5,.27),.35),c,smoothstep(0.,.3,up));
  // (From still farther all of that is less again: light tufts on dark are camouflage from the roof.)
  float off_=smoothstep(9.,42.,d), calm_=smoothstep(85.,150.,d);
  c*=mix(mix(mix(.7,.56,off_),mix(1.42,1.86,off_),smoothstep(.1,.95,up))*mix(1.,mix(.7,1.22,fract(r.x*5.3+r.w*2.7)),off_),mix(.82,1.12,up),calm_);
  // And the colour of its field, where that has no single flowers any more (sward.ts).
  if(d>45.){ vec4 field_=fielded(at); c=mix(c,field_.rgb,field_.a*smoothstep(45.,150.,d)*step(fract(k.z*17.3+r.x*5.1),.65)*smoothstep(.3,.75,up)); }
  // Cool at its foot, warm at its tip, as the high grass.
  c*=mix(vec3(.88,1.,1.1),vec3(1.05,1.,.93),smoothstep(.1,.95,up));
#endif
  // The sun makes the tips and not the whole blade: pale where it gets to them, and as they were where the next one stands before it. The greens of the game beside ours go up to 0.83 of full light and ours had ended at 0.55, from the same dark (an art
  // director, 2027-01-01). From afar it is less again, or the hill flickers.
  // (At night it is the moon's silver, and that is no paint: a candle beside it shows the blade as it is. So it comes below.)
  c=mix(c,vec3(.92,.94,.64),.76*smoothstep(.42,.95,up)*clamp(sun,0.,1.)*mix(1.,.45,smoothstep(60.,140.,d))*(1.-moonlight));
  // The last hand's breadth of the tip is often dry.
  c=mix(c,vec3(.68,.56,.3),smoothstep(.86,1.,up)*step(.6,fract(own*3.3))*.6*(1.-.7*calm));
  // And when the sun has gone the bright sky over there still lies on the tips that look that way, straw on moss: of the tufts one in four, in patches, and none behind him. So one sees on the meadow too where the light comes from (two art directors, 2027-01-02).
  if(afterglow>0.){
    vec2 there_=normalize(discNight.xz);
    float last_=afterglow*step(.75,fract(r.x*7.3+r.w*3.9))*smoothstep(.4,.95,up)*smoothstep(-.5,.3,dot(out_,there_)/max(length(out_),1e-3))*mix(.35,1.,lies.x)*(1.-min(calm*1.6,1.));
    c=mix(c,vec3(.97,.74,.45),.9*last_); sun=max(sun,1.7*last_);
  }
  c*=1.+mix(.3,.46,smoothstep(20.,60.,d))*gust_*up;
  P_u=vec4(P,up);
  N_v=vec4(N,side);
  S_s=vec4(S,sun);
  C_a=vec4(c,open_);
  own_=vec2(tall,k.z*61.+r.y*17.);
  gl_Position=vp*vec4(P,1.);
#endif
}`

/** How a leaf takes the light, for blades and for plants: \`c\` its paint as light, \`thin\` how much of it goes through, \`n\` the side one sees. */
export const LEAFLIGHT = `
/** The colour of the light that has been through it: what is green lets yellow green through and holds back the blue. */
vec3 sieved(vec3 c){ return pow(max(c,vec3(1e-4)),vec3(.72,.7,.95))*vec3(1.,1.06,.54); }
vec3 leafed(vec3 c, vec3 gone, vec3 n, vec3 way, float sun, float open_, float thin, float wax){
  float l=dot(n,key), into=max(dot(way,key),0.);
  vec3 front=c*max(l,0.)*(1.-.35*thin);
  // Against the sun most of it comes straight on: that is why grass burns when one looks into the light.
  float i2=into*into;
  vec3 back=gone*max(-l*.82+.18,0.)*thin*(.58+1.75*i2*i2);
  vec3 h=halfway(way);
  float shine=pow(max(dot(n,h),0.),34.)*wax*(.25+.75*pow(1.-max(dot(-way,n),0.),3.));
  vec3 lit=glow*sun*(front+back+vec3(shine));
  // The sky from above, and what the others throw back: green from all sides.
  // In the shade under an open sky it is day: green light goes to and fro between the blades.
  // (What comes to a green one has been through others, and is not blue any more.)
  vec3 sky=shade*mix(vec3(1.),vec3(1.2,1.,.6),smoothstep(0.,.25,1.-max(c.r,c.b)/max(c.g,1e-4)))*(.95+.45*n.y)*open_, round_=(glow*(.16*sun+.05)+shade*.3)*vec3(.55,.68,.24)*open_;
  return lit+c*(sky+round_)+gone*thin*shade*.42*open_+wax*.05*shade*pow(1.-max(dot(-way,n),0.),4.)*open_;
}
`

export const BLADE_FRAGMENT = `
${AIR}
in vec4 P_u, N_v, S_s, C_a;
flat in vec2 own_;
out vec4 color;
${COMMON}
${LEAFLIGHT}
void main(){
  vec3 P=P_u.xyz, way=P-eye, c=C_a.rgb;
  float far=length(way), u=P_u.w, v=N_v.w, px=sizes.z*far;
  way/=max(far,.001);
  // It is folded along its rib: one half looks a little this way, the other that.
  vec3 n=N_v.xyz+S_s.xyz*v*.55;
  n/=max(length(n),1e-3);
  if(dot(n,way)>0.) n=-n;
  float near_=1.-smoothstep(.004,.022,px);
  float rib=1.-smoothstep(.07,.2,abs(v));
  if(near_>0.){
    float a=abs(v), veins=.5+.5*cos(a*31.4);
    c*=1.+near_*(.2*rib-.1*(1.-veins)*(1.-rib)+.12*smoothstep(.86,1.,a));
  }
  if(moonlight>0.) flamesAt(P);
  vec3 own=lin(c), l=own;
  // The moon lies on the tips, as silver and not as paint: where a candle is near that outshines it, or the two of them had made pink straw.
  if(moonlight>0.) l=mix(l,vec3(.83,.87,.37),moonlight*.7*smoothstep(.42,.95,u)*clamp(S_s.w,0.,1.)*mix(1.,.45,smoothstep(60.,140.,far))*(1.-.85*smoothstep(0.,1.6,lamps_)));
  vec3 t=sieved(l);
  vec3 lit=leafed(l,t,n,way,S_s.w,C_a.a,mix(.95,.6,rib*near_),.16);
#ifndef FALLEN
  // Most of them stand edge-on to a low sun and had hardly any of it, each by itself; a meadow throws it to and fro between its tips, so where it gets to at all it is light whatever way a blade looks. (Paler paint alone had brought the
  // tips from 0.65 to 0.71 of full light; in the game beside ours they are at 0.83. Measured, 2027-01-01.)
  // Right before the lens much less of it: what is bright in a picture is he.
  lit+=l*glow*S_s.w*.54*smoothstep(.2,.9,u)*mix(.4,1.,smoothstep(4.,16.,far));
  // Where the moon does not get to a meadow is blue, down to its foot, and no hole: by the wall, in the high grass, one had seen nothing at all.
  lit+=l*shade*moonlight*1.1*(.45+.55*u)*(1.-.75*clamp(S_s.w,0.,1.));
  // Dew: here and there a drop hangs on it, and in one of them stands the sun.
  if(far<16.){
    float at=u*own_.x*3.1+own_.y, id=floor(at);
    vec2 h=fract(sin(vec2(id*12.99+own_.y,id*78.2+own_.y*3.))*43758.5);
    if(h.x>.8&&u>.2){
      vec2 o=vec2((fract(at)-.5)/3.1,(v-(h.y-.5)*1.1)*.035);
      float R=.011+.012*h.y, q=length(o)/R;
      float in_=1.-smoothstep(1.-px/R*.5,1.+px/R*.5,q);
      vec2 s=o/R;
      float up_=s.x, spark=exp(-dot(s-vec2(.35,.3),s-vec2(.35,.3))*26.), low_=(1.-smoothstep(-.8,.1,up_));
      vec3 drop=mix(lit*.85,airAt(vec3(way.x,.4,way.z))*.6,.1+.25*S_s.w)+glow*S_s.w*(t*2.4*low_+vec3(9.)*spark);
      lit=mix(lit,drop,in_*(1.-smoothstep(9.,16.,far)));
    }
  }
#endif
  if(moonlight>0.){
    float silver=dot(lit,vec3(.12,.79,.09));
    vec3 blue=silver*mix(vec3(.52,.8,1.08),vec3(.84,1.13,1.42),u*u);
    // Where a lamp burns an eye has got used to that, and the silver under it is a breath: with all of it the two of them had made pink straw.
    lit=mix(lit,blue*(1.-.8*colours_),moonlight);
  }
  // In the pool of a lantern it is green and gold again, for a lamp shows what a thing is (lamps.ts). Between the others its foot stands in the dark there too.
  // (As bright as all the rest in there it was lemon, for what is very bright goes to yellow on a film, and it outshone him: it is honey, and the brightest thing is he; with more red in it it was the dry grass of October (a stranger, 2027-01-02). And it ends sooner than on the path: a breath of orange over blue is mauve.)
  if(lamps_>0.) lit+=lanterned(own,sieved(own)*.45,n)*vec3(.62,.61,.54)*smoothstep(0.,.9,lamps_+.6*worm_.w)*mix(.2+.4*C_a.a,.88,smoothstep(.1,.85,u));
#ifndef FALLEN
  // Right under his wheel it is dark at night too, or he had hovered over a silver meadow.
  if(moonlight>0.) lit*=mix(1.,underHim(P),moonlight);
#endif
#ifdef TURF
  // Far off a blade goes less than a point with the wind: where it was one knows, as of the ground it stands on, and it need not be new in each picture (steady.ts). Without that the slopes shimmered. One by one, or there would be a line.
  float still_=step(24.+22.*fract(own_.y*.37),far);
#elif defined(FALLEN)
  const float still_=1.;
#else
  const float still_=0.;
#endif
  color=vec4(packed(hazy(lit,far,way,P.y)),mix(SWAYS,SOLID,still_));
}`
