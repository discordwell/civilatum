// What water in the air looks like from near by (spray.ts): a skin that tears, and drops one can look through. Both show what is behind them, out of a copy of the picture, bent as water bends it; a drop has it upside down.
import { G, STANDS } from '../../fx/alp/thrown'
import { NEAR } from '../eye'
import { AIR } from '../light'
import { HEAVEN, LIGHT } from '../shade'

/** What all that flies is told. */
export const FLIES = `
uniform mat4 vp;
uniform vec3 right, up;
uniform float tick;      // it is
uniform vec3 goes;       // how fast the eye goes, in metres a second: what goes along with it leaves no streak
const float G=${G};
`
/** How much sun there is at a point in the air, asked once for a whole drop. */
export const SUNNY = `
uniform highp sampler2DShadow nearShade;
float sunny(vec3 p){
  vec3 s=(sunNear*vec4(p,1.)).xyz;
  return max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?texture(nearShade,s*.5+.5):1.;
}
const vec4 GONE=vec4(2.,2.,2.,1.);
/** One always sees his face: how much there may be of something at a point between it and the eye. */
float clears(vec3 p){
  vec3 u=foot.xyz+vec3(0.,2.75,0.)-eye, v=p-eye;
  float t=dot(v,u)/max(dot(u,u),.01);
  return t<=0.?1.:mix(smoothstep(.75,1.25,length(v-u*t)/max(t,.1)),1.,smoothstep(.93,1.02,t));
}
`
export const SEES = `
uniform sampler2D behind;       // the picture as it is without them, a piece of it round him
uniform vec4 known;             // from where to where that goes
uniform highp sampler2D depth;
uniform vec2 size;
uniform mat4 vp;
uniform vec3 right, up;
float metres(vec2 q){ return ${NEAR}/max(1.-textureLod(depth,q,0.).r,1e-6); }
/** How far off what hides it is. Of what goes thin right before the lens only every other point is there: whoever asked for one of them alone got a screen of dots. */
float hides(vec2 q){ vec2 e=1./size; return max(max(metres(q),metres(q+vec2(e.x,0.))),max(metres(q+vec2(0.,e.y)),metres(q-vec2(e.x,0.)))); }
/** What lies in a direction: what the picture shows there, if it is in it, and else sky, or the colour of the ground. */
vec3 there(vec3 from, vec3 way){
  vec4 q=vp*vec4(from+way*30.,1.);
  vec2 at=q.xy/max(q.w,.01)*.5+.5;
  vec2 e=smoothstep(known.xy,known.xy+.05,at)*(1.-smoothstep(known.zw-.05,known.zw,at));
  float in_=q.w>.5?e.x*e.y:0.;
  vec3 far_=way.y>0.?airAt(way):mix(airAt(vec3(way.x,.05,way.z))*.5,glow*vec3(.07,.1,.05)+shade*vec3(.1,.16,.1),1.-smoothstep(-.25,0.,way.y));
  return in_>0.?mix(far_,min(unpacked(textureLod(behind,at,0.).rgb),vec3(8.)),in_):far_;
}
`

/** Seconds after which a skin has holes, and after which there is nothing left of it. */
const TEARS = { from: 0.08, gone: STANDS }

/** A piece of skin between two of its feet, from the water up to its rim. */
export const SKIN_VERTEX = `
${AIR}
layout(location=0) in vec4 atA;    // a foot of it, and the tick it stood up in
layout(location=1) in vec4 outA;   // how fast its rim goes out of there, and how much there is of it
layout(location=2) in vec4 goA;    // how fast all of it goes along, and its number: the next one hangs on to it
layout(location=3) in vec4 atB;
layout(location=4) in vec4 outB;
layout(location=5) in vec4 goB;
layout(location=6) in float nth;
${FLIES}
${SUNNY}
uniform float rows;
out vec3 P;
out vec3 T;            // along its rim, and up to it
out vec3 S;
out vec3 U;            // how far along, how far up, seconds
out float much;
out float over;        // metres over the water it came out of
flat out float lit;
vec3 stands(vec4 at, vec3 out_, vec3 go, float w, float t){
  // Flat where it leaves the water and steeper above that: it bends over outwards like a leaf.
  vec3 v=vec3(out_.x*pow(w,1.35),out_.y*pow(w,.8),out_.z*pow(w,1.35))+go*(1.-.25*w);
  return at.xyz+v*t-vec3(0.,.5*G*t*t,0.);
}
void main(){
  float i=floor(nth*.5), x=nth-2.*i, w=i/rows, t=(tick-mix(atA.w,atB.w,x))/60.;
  if(goB.w-goA.w!=1.||length(atB.xyz-atA.xyz)>.7||t<0.||t>${TEARS.gone.toFixed(2)}){ gl_Position=GONE; return; }
  vec3 a=stands(atA,outA.xyz,goA.xyz,w,max((tick-atA.w)/60.,0.)), b=stands(atB,outB.xyz,goB.xyz,w,max((tick-atB.w)/60.,0.));
  vec3 up_=stands(x<.5?atA:atB,x<.5?outA.xyz:outB.xyz,x<.5?goA.xyz:goB.xyz,w+.06,t);
  P=mix(a,b,x);
  T=b-a; S=up_-P;
  U=vec3(goA.w+x,w,t);
  much=mix(outA.w,outB.w,x);
  over=P.y-mix(atA.y,atB.y,x);
  lit=sunny(mix(a,b,.5));
  gl_Position=vp*vec4(P,1.);
}`
export const SKIN = `
${AIR}
in vec3 P;
in vec3 T;
in vec3 S;
in vec3 U;
in float much;
in float over;
flat in float lit;
out vec4 color;
${LIGHT}
${HEAVEN}
${SEES}
vec2 die2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
/** Holes open in it at points of their own and grow until they meet: how far from the nearest one this is, how far the second one is, and the way from it. */
vec4 holes(vec2 p){
  vec2 i=floor(p), f=p-i, way=vec2(0.);
  float a=9., b=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y), r=f-g-(.12+.76*die2(i+g));
    float d=dot(r,r);
    if(d<a){ b=a; a=d; way=r; } else if(d<b) b=d;
  }
  return vec4(sqrt(a),sqrt(b),way);
}
void main(){
  float at_=1./gl_FragCoord.w, t=U.z, torn=clamp((t-${TEARS.from.toFixed(2)})/${(TEARS.gone - TEARS.from).toFixed(2)},0.,1.);
  vec2 here=gl_FragCoord.xy/size;
  float room=hides(here)-at_;
  if(room<0.) discard;
  // Up at the rim it tears first. What is left is drawn out the way it flies.
  float high=U.y, open_=pow(torn,1.15)*(.5+.95*high)*mix(1.4,1.,much);
  vec2 q=vec2(U.x*.36,high*(3.1+1.2*much)+.6*t);
  vec4 h=holes(q);
  float hole=.95*open_*open_+.35*open_-.06, left_=h.x-hole;
  // And its rim goes up and down from the start.
  float rim_=(1.-high-.05-.05*sin(U.x*1.27+2.*sin(U.x*.41)))*1.4;
  bool edge_=rim_<left_;
  left_=min(left_,rim_);
  // (Right before the lens there is none of it.)
  float edge=fwidth(left_)+1e-4, a=smoothstep(-edge,edge,left_)*smoothstep(1.4,3.4,at_);
  // Once it has let go of the water it has no foot any more: it thins out towards it, and nobody sees the water cut it off.
  a*=mix(1.,smoothstep(.03,.34,over),smoothstep(.05,.2,t))*smoothstep(0.,.3,much);
  if(a<.02) discard;
  vec3 way=normalize(P-eye), t_=T/max(length(T),1e-4), s_=S/max(length(S),1e-4), n=normalize(cross(t_,s_)+1e-5);
  if(dot(n,way)>0.) n=-n;
  // Round each hole it has drawn together into a thick hem, round as a cord.
  float hem=1.-smoothstep(0.,.1+.22*torn,left_), bend=(1.-hem)*.0+hem;
  vec2 from=h.zw/max(h.x,1e-3);
  vec3 in_=edge_?-s_:t_*from.x+s_*from.y;
  // Else it is a skin that shivers.
  vec2 w=vec2(U.x*.9,high*6.), ripple=vec2(sin(w.x*2.1+w.y*1.5-t*31.)+.8*sin(w.x*4.7-w.y*2.9+t*23.)+.6*sin(w.x*9.1+w.y*6.3-t*19.),cos(w.x*1.4-w.y*2.2+t*27.)+.8*sin(w.x*3.4+w.y*3.6-t*35.)+.6*sin(w.x*7.7-w.y*7.9+t*29.))*.12;
  vec3 m=normalize(n-in_*bend*(1.-2.*smoothstep(0.,.5,hem))*1.15+t_*ripple.x+s_*ripple.y);
  if(dot(m,way)>-.04) m=normalize(m-way*(dot(m,way)+.05));
  // What is behind it, bent: a little by the skin, and much by its hem.
  vec3 through=normalize(way-(m-way*dot(m,way))*(.1+.55*hem));
  vec3 off=(through-way)*min(room,2.5);
  vec2 to=clamp(here+vec2(dot(off,right),dot(off,up))*vec2(size.y/size.x,1.)/max(at_,.3),known.xy+.002,known.zw-.002);
  if(metres(to)<at_) to=here;
  vec3 c=min(unpacked(textureLod(behind,to,0.).rgb),vec3(8.));
  float against=max(dot(way,key),0.);
  c*=mix(vec3(.93,.98,.97),vec3(.72,.86,.86),hem);
  // What lies on it: the sky, and the sun in each of its ripples.
  float flat_=clamp(-dot(m,way),0.,1.), fresnel=.02+.98*pow(1.-flat_,5.);
  vec3 back=reflect(way,m);
  c=mix(c,there(P,normalize(vec3(back.x,back.y,back.z))),clamp(fresnel+.06,0.,1.));
  vec3 half_=normalize(key-way+1e-5);
  c+=glow*lit*pow(max(dot(m,half_),0.),320.)*14.;
  // Against the sun its hems are lit from behind; and there are small bubbles in it.
  c+=glow*lit*(hem*(.08+.42*against*against*against)+.05*much)+shade*(hem*.1+.06*much);
  float foot_=1.-smoothstep(0.,.22,high-.2*torn);
  c=mix(c,(glow*lit*.55+shade*.6)*vec3(.93,.97,.97),foot_*.5*much);
  color=vec4(packed(c),a);
}`

export const DROP_VERTEX = `
${AIR}
layout(location=0) in vec4 from;   // where it left, and in which tick
layout(location=1) in vec4 fast;   // how fast, and how many seconds it flies
layout(location=2) in vec4 what;   // how large, seconds until one sees it, what it is (fx/alp/thrown.ts DROP), its own number
layout(location=3) in float nth;
${FLIES}
${SUNNY}
out vec2 q;              // in halves of its width, along it and across
out vec3 P;
flat out vec3 X, Y;      // across it and along it
flat out vec4 B;         // how long it is for its width, how much of that is a streak, how many points it is wide, how much of it there is
flat out vec4 C;         // sun, seconds, what it is, its own number
void main(){
  float t=(tick-from.w)/60.;
  if(what.x<=0.||t<what.y||t>fast.w){ gl_Position=GONE; return; }
  vec3 p=from.xyz+fast.xyz*t-vec3(0.,.5*G*t*t,0.), v=fast.xyz-vec3(0.,G*t,0.), way=p-eye;
  float far=dot(way,cross(up,right)), age=t-what.y, least=DRAWN*max(far,.1)*.7, r=what.x*smoothstep(0.,.04,age)*clears(p), wide=max(r,least);
  // How long it is: a thread along its own way, drawn out the longer it flies; anything else as far as it goes past the eye while the shutter is open.
  bool thread=what.z>.5&&what.z<1.5;
  vec3 by=(v-goes)*(what.z>1.5&&what.z<2.5?.011:.0022), along=thread?v/max(length(v),.01)*what.x*(2.6+2.6*what.w)*(1.+1.2*age):by;
  float l=length(along);
  vec3 side=cross(along,way);
  X=length(side)>1e-5?normalize(side):right;
  Y=l>1e-4?along/l:up;
  // Never quite round: it swings from broad to long, the smaller the quicker.
  float swing=thread?0.:.3*exp(-age*2.2)*sin(t*(1.9/sqrt(max(what.x,.01)))+what.w*20.);
  float long_=max(l,wide)+(thread?0.:wide*(1.+swing)-wide);
  if(!thread) long_=wide*(1.+swing)+l;
  wide*=1.-.5*swing;
  q=vec2(mod(nth,2.)*2.-1.,(floor(nth*.5)*2.-1.)*long_/wide);
  P=p+X*q.x*wide+Y*q.y*wide;
  B=vec4(long_/wide,thread?0.:clamp(l/(r+1e-4)*.5-.25,0.,1.),wide/(DRAWN*max(far,.1)),what.z>2.5?clamp(r/least,0.,1.):clamp(r*r/(least*least),0.,1.));
  C=vec4(sunny(p),age,what.z,what.w);
  gl_Position=vp*vec4(P,1.);
}`
export const DROP = `
${AIR}
in vec2 q;
in vec3 P;
flat in vec3 X, Y;
flat in vec4 B;
flat in vec4 C;
out vec4 color;
${LIGHT}
${HEAVEN}
${SEES}
void main(){
  float at_=1./gl_FragCoord.w, room=hides(gl_FragCoord.xy/size)-at_;
  if(room<0.) discard;
  bool thread=C.z>.5&&C.z<1.5;
  // A cord with round ends, and how far from its middle line this is; a thread gets a neck between two beads, and breaks there.
  float over=max(abs(q.y)-(B.x-1.),0.)*sign(q.y), girth=1., bend_=0.;
  if(thread){
    float u=q.y/B.x, beads=q.y*.9+C.w*9., thin=clamp(C.y*5.5,0.,1.);
    girth=mix(.62,.18+.9*pow(.5+.5*cos(beads*(1.+.25*sin(C.w*40.))),1.4),thin)*sqrt(max(1.-u*u,0.));
    girth=thin>.7?girth-.5*(thin-.7):girth;
    if(girth<=.02) discard;
    over=0.;
  }
  if(thread) bend_=.55*sin(q.y*.55+C.w*30.)*(1.-.5*girth);
  vec2 k=vec2(thread?q.x*1.6-bend_:q.x,over)/girth;
  float d=length(k), soft_=1.2/max(B.z*girth,.6), a=1.-smoothstep(1.-soft_,1.+.15*soft_,d);
  if(a<.01) discard;
  vec3 way=normalize(P-eye), side=X*k.x+Y*k.y;
  float b=min(d,.985);
  side/=max(d,1e-3);
  vec3 n=side*b-way*sqrt(1.-b*b);
  // A ray that goes in so far from the middle comes out of a ball of water bent twice, each time towards it: what is above lies below in it.
  float turn=2.*(asin(b)-asin(b*.75));
  vec3 out_=way*cos(turn)-side*sin(turn);
  vec3 c=there(P,out_);
  // Small as it is it is not as black and white as a ball of glass.
  c=mix(c,there(P,way),.3);
  // So the sky lies at its foot, wherever one looks from.
  float low_=-dot(side,up)*b;
  c=mix(c,airAt(normalize(vec3(out_.x,abs(out_.y)+.2,out_.z))),.5*smoothstep(.12,.85,low_));
  float against=max(dot(way,key),0.), fresnel=.02+.98*pow(1.-sqrt(1.-b*b),5.);
  c=mix(c*.96,there(P,reflect(way,n)),fresnel*.85);
  // The sun: a spark on the side it comes from, and, where it has gone through, a second one opposite, which is the whole drop when one looks into it.
  float tight=mix(26.,420.,smoothstep(1.5,9.,B.z));
  // When the sun has gone down a drop is no lamp: it has no more light than the sky round it allows.
  vec3 most_=vec3(8.*bright(shade)+.1);
  c+=min(glow*C.x*(pow(max(dot(n,normalize(key-way+1e-5)),0.),tight)*mix(1.6,11.,smoothstep(1.5,9.,B.z))+pow(max(dot(out_,key),0.),mix(10.,70.,smoothstep(1.5,9.,B.z)))*(.45+2.6*against*against)),most_*(1.-.6*discNight.w));
  // So small that nobody sees into it, it is a point of light.
  float dot_=1.-smoothstep(1.,3.2,B.z*girth);
  c=mix(c,min(glow*C.x*(.5+.9*fract(C.w*7.3)+2.4*against*against*against),most_*.45)+shade*.9,dot_*.62);
  // Dew flashes, each at a moment of its own; and a spark of iron is a light, white first and then red.
  if(C.z>2.5) c+=glow*(.2+.8*C.x)*pow(.5+.5*sin(C.y*38.+C.w*40.),6.)*5.;
  else if(C.z>1.5) c=mix(vec3(22.,13.,5.),vec3(7.,1.5,.2),clamp(C.y*3.4,0.,1.));
  // Melted cheese is no water: one does not see through it, and the light that has gone in comes out of it gold.
  if(C.z<-.5) c=vec3(1.,.55,.09)*(glow*C.x*(.35+.65*max(dot(n,key),0.)+1.5*against*against*(1.-.5*b))+shade*(.8+.3*n.y))+airAt(reflect(way,n))*fresnel*.4+glow*C.x*pow(max(dot(n,normalize(key-way+1e-5)),0.),60.)*1.4;
  // As large as an eye, right before the lens, it would be all one sees.
  a*=mix(1.,.5,B.y)*B.w*smoothstep(1.8,4.2,at_);
  color=vec4(packed(c),a);
}`
