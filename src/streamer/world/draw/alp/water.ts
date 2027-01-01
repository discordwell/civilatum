// What clear, cold, fast water looks like, for draw/alp/brook.ts. It comes after everything else is in the picture, and gets that picture as it is without it: so one sees through it what is really there, bent. The numbers of the brook come from
// alp/places/brook/water.ts, as pictures from above.
import { SAYS } from '../../alp/places/brook/says'
import { FOAM, FOAMS_WITHIN } from '../foam'
import { NEAR } from '../eye'
import { AIR } from '../light'
import { COMMON } from '../shade'

/** The tile that all of it is drawn with, made once: how a ripple leans (red, green), the lace of foam (blue), and the net that light throws through waves (alpha). */
export const TILE = `
in vec2 uv;
out vec4 color;
const float TAU=6.2831853;
vec2 hash2(vec2 p, float n){ p=mod(p,n); return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
/** Bubbles that lie against each other: how far the walls between them are, n of them along a side. */
vec3 cells(vec2 p, float n){
  p*=n;
  vec2 i=floor(p), f=p-i, near_=vec2(0.);
  float a=9., b=9., own=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y), o=hash2(i+g,n), r=g+o-f;
    float d=dot(r,r);
    if(d<a){ b=a; a=d; own=o.x; } else if(d<b) b=d;
  }
  return vec3(sqrt(a),sqrt(b)-sqrt(a),own);
}
void main(){
  vec2 slope=vec2(0.);
  // Waves of all lengths that fit into the tile, more of the short ones, none in a row.
  for(int i=0;i<46;i++){
    float f=float(i), r=fract(sin(f*12.9898)*43758.5453), s=fract(sin(f*78.233+1.3)*24634.6345), long_=2.+11.*pow(r,1.25), a=s*TAU;
    vec2 k=floor(vec2(cos(a),sin(a))*long_+.5);
    float l=max(length(k),1.), w=TAU*dot(k,uv)+f*2.399;
    // Sharp at the crest and round in the trough.
    float c=cos(w), sharp=exp(1.1*(sin(w)-1.));
    slope+=k/l*c*sharp*pow(l,-.32);
  }
  vec2 warp=.018*vec2(sin(TAU*(uv.y*3.+uv.x)),cos(TAU*(uv.x*2.-uv.y*2.)));
  vec3 big=cells(uv+warp,7.), mid=cells(uv+warp*1.7+.31,17.), small_=cells(uv+.7,41.);
  float wall=1.-smoothstep(.0,.34,big.y), walls=1.-smoothstep(0.,.4,mid.y), fine=1.-smoothstep(0.,.5,small_.y);
  float lace=clamp(wall*(.55+.45*mid.z)+.42*walls*(1.-.4*big.x)+.24*fine+.12*(big.z-.5),0.,1.4)/1.4;
  vec2 p=uv*TAU-2.5, q=p;
  float net=1.;
  for(int n=0;n<5;n++){
    float t=3.7*(1.-(3.5/float(n+1)));
    q=p+vec2(cos(t-q.x)+sin(t+q.y),sin(t-q.y)+cos(t+q.x));
    net+=1./max(length(vec2(p.x/(sin(q.x+t)/.005),p.y/(cos(q.y+t)/.005))),1e-4);
  }
  net=1.17-pow(net/5.,1.4);
  net=clamp(pow(abs(net),8.),0.,1.);
  color=vec4(clamp(slope*.085+.5,0.,1.),lace,net);
}`

/** What every part of it is told. */
export const TOLD = `
uniform sampler2D runs, lies, tile;     // the brook from above (alp/places/brook/water.ts), and the tile
uniform sampler2D behind;               // the picture without the water
uniform highp sampler2D deep;           // and how far off everything in it is
uniform vec4 lay_;                      // where the pictures from above begin, and how large they are
uniform vec2 size;                      // the picture, in points
uniform mat4 vp;
uniform float plain;                    // 1: the machine is weak, and there is no picture of what is behind
/** How far off what is behind it is. The weak machine's card compares that itself, and here it is far away. */
float metres(vec2 at){ return plain>.5?1e5:${NEAR}/max(1.-textureLod(deep,at,0.).r,1e-6); }
vec2 over(vec2 p){ return (p-lay_.xy)/lay_.zw; }
/** The light net on whatever lies under moving water, or over it: two of them that slide over each other, and bright only where both are. */
float netted(vec2 p){ return min(texture(tile,p/5.3+vec2(time*.021,-time*.013)).a,texture(tile,p.yx/4.4+vec2(-time*.017,time*.024)).a); }
`

export const SKIN_VERTEX = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 how;
#ifdef RACE
layout(location=2) in vec3 goes;
out vec3 V;
#endif
uniform mat4 vp;
out vec3 P;
out vec3 H;
void main(){
  P=pos; H=how;
#ifdef RACE
  V=goes;
#endif
  // Down a step it is never still.
  P.y+=how.z*(.13*sin(time*7.3+pos.x*2.1+pos.z*1.3)+.09*sin(time*11.7-pos.x*1.7+pos.z*2.9));
  gl_Position=vp*vec4(P,1.);
}`

export const SKIN = `
${AIR}
in vec3 P;
in vec3 H;
#ifdef RACE
in vec3 V;   // in a channel (Stream.races): which way it goes, and how much foam there is
#endif
out vec4 color;
${COMMON}
${TOLD}
${FOAM}
/** What a ray from here in that direction meets of what is in the picture; how much of it is true (a). */
vec4 seen_(vec3 from, vec3 way, float px){
  float step_=.5+.02*length(from-eye), t=step_*(.4+.6*grainy());
  vec2 at=vec2(0.);
  float last=0.;
  int many=film.y>1.5?22:10;
  float grows=film.y>1.5?1.22:1.5;
  for(int i=0;i<22;i++){
    if(i>=many) break;
    vec4 q=vp*vec4(from+way*t,1.);
    if(q.w<.3) return vec4(0.);
    at=q.xy/q.w*.5+.5;
    // Past the side of the picture there goes on what is before it: the sky instead stood as a pale block between the reeds.
    at.x=at.x<0.?-at.x:at.x>1.?2.-at.x:at.x;
    if(at.x<0.||at.y<0.||at.x>1.||at.y>1.) return vec4(0.);
    float there=metres(at), gap=q.w-there;
    if(gap>0.&&gap<step_*2.2+.6){
      // Half way back, and half of that.
      float a=last, b=t;
      for(int k=0;k<4;k++){
        float m=(a+b)*.5;
        vec4 r=vp*vec4(from+way*m,1.);
        vec2 u=r.xy/r.w*.5+.5;
        u.x=u.x<0.?-u.x:u.x>1.?2.-u.x:u.x;
        if(r.w-metres(u)>0.){ b=m; at=u; } else a=m;
      }
      return vec4(min(unpacked(textureLod(behind,at,0.).rgb),vec3(6.)),smoothstep(0.,.09,at.y)*(1.-smoothstep(.91,1.,at.y)));
    }
    last=t; step_*=grows; t+=step_;
  }
  return vec4(0.);
}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  float px=sizes.z*far/max(abs(way.y),.1);
  vec2 from=over(P.xz);
  vec4 r_=texture(runs,from), l_=texture(lies,from);
#ifdef RACE
  vec2 v=V.xy, lean=vec2(0.);
  float quick=length(v), foam=V.z, wild=H.z, depth=.7;
#else
  vec2 v=(r_.xy*255.-128.)/${SAYS.fast.toFixed(1)};
  float quick=length(v), foam=r_.z*1.275, wild=max(r_.w,H.z*.9), depth=l_.z*255./${SAYS.deep.toFixed(1)};
  vec2 lean=(l_.xy*255.-128.)/${SAYS.steep.toFixed(1)};
#endif
  // It runs: the same ripples again and again, each time from a little farther up, and never all of them begin at once.
  const float TURN=1.15;
  float own=blots(P.xz/11.).r*1.7, a=fract(time/TURN+own), b=fract(a+.5), k_=abs(2.*a-1.);
  vec2 pa=P.xz-v*(a-.5)*TURN, pb=P.xz-v*(b-.5)*TURN+vec2(3.7,1.9);
  vec2 dir=quick>.05?v/quick:vec2(0.,1.), across=vec2(-dir.y,dir.x);
  vec2 wide_=mix(texture(tile,pa/6.1).rg,texture(tile,pb/6.1).rg,k_)-.5, small_=mix(texture(tile,pa/2.05+.37).rg,texture(tile,pb/2.05+.37).rg,k_)-.5;
  float lively=.10+.34*smoothstep(.4,3.6,quick)+.42*wild, calm_=1.-smoothstep(.08,.5,px);
  vec2 ripple=(wide_*1.15+small_*.95*calm_)*lively;
  // Rings round him where he swims.
  float r0=length(P.xz-foot.xz), sinks=tide.x-foot.y, wet_=smoothstep(.1,.5,sinks)*(1.-smoothstep(1.4,2.6,sinks))*step(abs(tide.x-P.y),.6);
  float ring=wet_*sin(r0*4.2-time*7.)*exp(-r0*.33)*smoothstep(.6,1.4,r0);
  vec2 slope=H.xy+lean+ripple*2.+ring*.2*(P.xz-foot.xz)/max(r0,.3);
  vec3 up=normalize(vec3(-H.x-lean.x*.5,1.,-H.y-lean.y*.5)), n=normalize(vec3(-slope.x,1.,-slope.y));
  if(dot(n,way)>-.02) n=normalize(n-way*(dot(n,way)+.02));
  float sun=sunbeam(P+vec3(0.,.05,0.),up);
  vec4 r=about(P,up);
  vec3 light_=glow*sun*(.35+.65*max(dot(up,key),0.))+shade*r.a+r.rgb*.4;
  // ---- what one sees through it
  vec2 here=gl_FragCoord.xy/size;
  vec3 c;
  float thick=depth, alpha=1.;
  if(plain<.5){
    float there=metres(here), at_=gl_FragCoord.w>0.?1./gl_FragCoord.w:far;
    thick=max((there-at_)*far/max(at_,.01),0.);
    // Bent: the deeper the more, and never what stands before it.
    vec2 bend=vec2(dot(n.xz-up.xz,normalize(vec2(-way.z,way.x)+1e-5)),dot(n.xz-up.xz,normalize(way.xz+1e-5)))*min(thick,1.8)*vec2(size.y/size.x,.7)*.42/max(at_*.35,1.);
    vec2 to=clamp(here+bend,.001,.999);
    float other=metres(to);
    if(other<at_+.02) to=here, other=there;
    thick=max((other-at_)*far/max(at_,.01),0.);
    c=min(unpacked(texture(behind,to).rgb),vec3(8.));
    // Where the light that comes through the waves falls on the ground, it lies in a net.
    vec3 ground_=eye+way*(far+thick);
    float down=max(P.y-ground_.y,0.);
    vec2 q=ground_.xz+key.xz/max(key.y,.2)*down*.6;
    float net=netted(q)*(1.-smoothstep(.05,.4,px));
    c*=1.+sun*(2.6*net-.32)*smoothstep(.06,.5,down)*exp(-down*.28)*(1.-.75*clamp(foam,0.,1.));
    // A wet stone is a dark one.
    c*=mix(1.,.72,smoothstep(0.,.12,down));
  } else c=vec3(0.);
  // Each metre of it takes the red first; and it has a colour of its own, where it is deep and where it is full of air.
  float path=min(thick,8.);
  vec3 left_=exp(-path*vec3(.44,.115,.155));
  // Bubbles that have gone down with it come up again in clouds: there it is pale, and beside that it is deep.
  vec2 milk=mix(blots(pa/9.).rg,blots(pb/9.).rg,k_);
  vec3 own_=mix(vec3(.014,.1,.088),vec3(.07,.3,.27),clamp(foam*.8+wild*.5+.5*smoothstep(.52,.8,milk.x*.6+milk.y*.4),0.,1.))*light_*1.2;
  if(plain>.5){ alpha=1.-dot(left_,vec3(.3,.5,.2)); c=own_; }
  else c=c*left_+own_*(1.-left_);
  // The sun comes through a crest that stands against it.
  float against=max(dot(way,key),0.);
  c+=glow*sun*vec3(.07,.34,.2)*against*against*clamp(length(H.xy)*.8+wild*.6,0.,1.)*.55;
  // ---- what lies on it
  float straight=max(-dot(n,way),0.), fresnel=.02+.98*slanted(straight,5.);
  vec3 back=reflect(way,n);
  back.y=abs(back.y)+.015;
  back=normalize(back);
  vec3 sky=airAt(back)*(.25+.75*r.a)*mix(1.,.8,wild);
  if(film.y>.5&&plain<.5&&fresnel>.035){
    vec4 there=seen_(P+up*.05,back,px);
    sky=mix(sky,there.rgb,there.a);
  }
  c=mix(c,sky,fresnel);
  alpha=max(alpha,fresnel);
  // The sun, in as many pieces as there are ripples; far off they run together.
  vec3 half_=halfway(way);
  float far_=smoothstep(.05,.7,px), shine=pow(max(dot(n,half_),0.),mix(900.,70.,far_))*mix(26.,2.6,far_);
  c+=glow*sun*shine*(1.-discNight.w*.6);
  // ---- foam: where it is made there is no water to be seen; carried off it tears into lace, and the lace into threads
  vec2 qa=vec2(dot(pa,dir),dot(pa,across)), qb=vec2(dot(pb,dir),dot(pb,across));
  float draws=smoothstep(1.6,4.5,quick)*.75;
  vec2 fa=mix(pa,pa*.0+dir*qa.x*.42+across*qa.y,draws), fb=mix(pb,dir*qb.x*.42+across*qb.y,draws);
  float lace=mix(texture(tile,fa/4.3).b,texture(tile,fb/4.3).b,k_), fine=mix(texture(tile,fa/1.37+.2).b,texture(tile,fb/1.37+.2).b,k_);
  float hem=plain<.5?(1.-smoothstep(.0,.16+.22*smoothstep(1.,4.,quick),thick))*smoothstep(.25,1.6,quick+wild*2.):0.;
  float patches=blots(P.xz/7.3-v*.0).g*.6+blots(P.zx/3.1).b*.4;
  // Down a step it hangs in strands along its way, with dark water between them; and wherever it is white there is more of it here and less there.
  vec2 qs=vec2(dot(P.xz,dir)*.16-time*.55,dot(P.xz,across)*.52);
  float strand=texture(tile,qs*vec2(1.,1.)+wide_*.12).b*.6+texture(tile,qs*vec2(1.7,2.3)+.4).b*.5;
  float much=clamp(foam*(.42+.78*patches)*(1.-.38*H.z)+wild*.16+hem*.75,0.,1.12);
  float w=.13+.5*far_, body=mix(lace*.62+fine*.44,strand*.9+fine*.2,.75*clamp(H.z*1.4,0.,1.));
  float white=smoothstep(.96-much-w,1.12-much+w,body+.1)*smoothstep(.02,.16,much);
  if(foams>0.&&r0<${FOAMS_WITHIN}.) white=max(white,foamed(P.xz+ripple*.5,body));
  white=max(white,wet_*smoothstep(.35,.9,ring*1.6+.6*(body-.5))*.7);
  // It has lumps, and between them it is green.
  vec3 bump=normalize(up+vec3(small_.x,0.,small_.y)*2.6+vec3(wide_.x,0.,wide_.y)*1.6);
  float thick_=smoothstep(.1,.95,body*.9+.3*much-.12);
  vec3 lit=glow*sun*(.12+.88*max(dot(bump,key),0.)+.4*against*(1.-.5*thick_))+shade*(.42+.5*bump.y)*r.a+r.rgb*.5;
  vec3 snow=mix(vec3(.3,.56,.55),vec3(.93,.96,.95),thick_)*lit;
  c=mix(c,snow,clamp(white,0.,1.)*.95);
  alpha=max(alpha,white);
  // Where it is no deeper than a leaf it is only wet.
  if(plain<.5) c=mix(min(unpacked(texture(behind,here).rgb),vec3(8.))*.8,c,smoothstep(0.,.05,thick));
  c=hazy(c,far,way,P.y);
  color=vec4(packed(c),plain>.5?alpha:SWAYS);
}`

/** A sheet of water in the air (Stream.leaps). u: across, 0 to 1; s: seconds since it left, 0 to 1 of all of them. */
export const LEAP_VERTEX = `
${AIR}
layout(location=0) in vec4 where;     // the point of the edge it left from, and across
layout(location=1) in vec4 what;      // how fast it went, and how much of its time is over
layout(location=2) in vec4 how;       // seconds it takes, how torn, how far it sways, how thick
layout(location=3) in vec2 more;      // metres its edge is wide, and a number of its own
uniform mat4 vp;
out vec3 P;
out vec3 N;
out vec4 U;                           // metres across, the second it left, seconds since, how far across 0 to 1
flat out vec3 W;                      // torn, thick, own
const float G=14.5;
void main(){
  float s=how.x*what.w, x=where.w*2.-1.;
  vec3 v=what.xyz, side=normalize(vec3(v.z,0.,-v.x)), ahead=normalize(vec3(v.x,0.,v.z));
  float blow=sin(time*.9+more.y*5.+s*1.7)*.6+sin(time*1.7+s*3.1+more.y)*.4, gust=how.z*s*s;
  // It draws together as it gets faster, and then the air pulls it apart.
  float pull=1.-.26*smoothstep(0.,.5,s)+.62*smoothstep(.55,1.9,s);
  vec3 p=where.xyz+v*s-vec3(0.,.5*G*s*s,0.);
  p-=side*x*more.x*.5*(1.-pull);
  p+=side*blow*gust*.55+ahead*(blow*.35+.12*sin(x*5.+time*1.3+s*4.))*gust;
  p+=ahead*(.16*sin(x*7.+more.y*3.)+.1*sin(x*17.+more.y))*min(s*2.,1.);
  P=p;
  vec3 down=normalize(v-vec3(0.,G*s,0.));
  N=normalize(cross(side,down)+side*(.5*cos(x*7.+more.y*3.)+.35*cos(x*17.+more.y)));
  U=vec4(x*more.x*.5,time-s,s,where.w);
  W=vec3(how.y,how.w,more.y);
  gl_Position=vp*vec4(p,1.);
}`

export const LEAP = `
${AIR}
in vec3 P;
in vec3 N;
in vec4 U;
flat in vec3 W;
out vec4 color;
${COMMON}
${TOLD}
void main(){
  float at_=1./gl_FragCoord.w, room=metres(gl_FragCoord.xy/size)-at_;
  if(room<0.) discard;
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  // Threads: what left the edge together stays together, and as it falls faster and faster it is drawn out.
  vec2 q=vec2(U.x,U.y*3.1)+W.z*3.7;
  float s=U.z;
  float a=texture(tile,q/vec2(3.1,5.9)).b, b=texture(tile,q/vec2(1.05,3.3)+.3).b, c_=blots(vec2(U.x*.55,U.y*.62)+W.z).g, d=blots(vec2(U.x*1.9,U.y*1.1)+W.z*2.).r;
  // Further down there are only threads, side by side, each from the edge to the foot.
  float e=texture(tile,vec2(U.x/.83,U.y*.21)+W.z*1.3).b, f=texture(tile,vec2(U.x/.37,U.y*.33)+W.z*2.9).b, low_=smoothstep(.35,1.2,s);
  float body=mix(a*.42+b*.3,e*.46+f*.34,low_)+c_*.42+d*.2;
  // It does not come down evenly: it goes over the edge in gushes, and each of them falls as a cloud with a tail, and the air is seen between two of them.
  vec3 gush=blots(vec2(U.x*.19+W.z*.7,U.y*.55+W.z*2.3)), puff=blots(vec2(U.x*.42-W.z,U.y*1.15+W.z));
  float falls_=smoothstep(.25,1.1,s);
  body+=falls_*((gush.g-.5)*.95+(puff.r-.5)*.5);
  // Whole at the edge, and in rags at the foot.
  float torn=W.x*(.35+.75*smoothstep(.1,1.5,s)), edge=abs(U.w*2.-1.);
  float hold=body-torn*.78-.46*smoothstep(.38,1.,edge+falls_*(puff.g-.5)*.7)*(.5+s*.55)+.2*exp(-s*5.);
  float alpha=smoothstep(.0,.36,hold)*(1.-smoothstep(.8,1.,edge+.16*(d-.5)))*W.y;
  alpha*=smoothstep(0.,.5,room+.1)*smoothstep(.3,1.4,at_);
  if(alpha<.01) discard;
  vec3 n=normalize(N+vec3(0.,.001,0.));
  if(dot(n,way)>0.) n=-n;
  float sun=sunbeam(P,n), against=max(dot(way,key),0.), l=dot(n,key);
  vec4 r=about(P,vec3(0.,1.,0.));
  float white=smoothstep(.1,.8,hold+.22*smoothstep(.2,1.2,s)+falls_*(gush.g-.5)*.6);
  // It is full of air: the light goes in on one side and comes out on the other.
  vec3 lit=glow*sun*(.3+.5*max(l,0.)+.28*max(-l,0.)+.3*pow(against,3.)*(1.-.6*white))*(1.-.45*against*against)+shade*(.62+.3*r.a)*(1.-.35*against);
  vec3 c=mix(vec3(.42,.7,.68),vec3(.94,.97,.97),white)*lit;
  // At the edge it is still clear, and bends over like glass.
  float glass=1.-smoothstep(.02,.34,s);
  vec3 back=reflect(way,n);
  c=mix(c,airAt(normalize(vec3(back.x,abs(back.y)+.02,back.z)))*.5+vec3(.03,.13,.11)*lit,glass*.7);
  c+=glow*sun*pow(max(dot(n,halfway(way)),0.),60.)*2.2*(.3+.7*b);
  c=hazy(c,far,way,P.y);
  color=vec4(packed(c),min(alpha*mix(.9,.72,glass)*(1.-.3*against*against),1.));
}`

/** Drops and spray: each on a way of its own, over and over again. */
const FLIGHT = `
layout(location=0) in vec4 from;      // where it begins; how long it is on its way
layout(location=1) in vec4 fast;      // how fast; where in its time it is
layout(location=2) in vec4 what;      // how large; how much one time differs from the next; two of its own
layout(location=3) in float nth;
uniform mat4 vp;
uniform vec3 right, up;
vec4 dice4(float n){ return fract(sin(vec4(n,n+1.7,n+3.1,n+5.3)*vec4(12.9898,78.233,39.425,93.989))*43758.5453); }
`
export const DROP_VERTEX = `
${AIR}
${FLIGHT}
out vec2 q;
out vec3 P;
flat out vec4 B;   // how much of it there is, how bright, how many points it is wide, and how much of a streak it is
void main(){
  float turn=time/from.w+fast.w, u=fract(turn);
  vec4 d=dice4(floor(turn)*.37+fast.w*91.);
  vec3 v=fast.xyz*(1.+(d.xyz-.5)*what.y*2.), o=from.xyz+(d.zxy-.5)*what.y*1.4*vec3(1.,.15,1.);
  float t=u*from.w;
  // What only glints stays where it is (what.w), and is brighter than a drop (what.z).
  vec3 p=o+v*t-vec3(0.,7.25*t*t*(1.-what.w),0.), go=(v-vec3(0.,14.5*t,0.))*(1.-what.w);
  int i=int(nth+.5);
  q=vec2(i&1,i>>1)*2.-1.;
  float far=max(dot(p-eye,cross(up,right)),.1), least=DRAWN*far*.75, big=max(what.x*(.7+.6*d.w),least);
  // As long as the way it goes while the shutter is open.
  vec3 along=go*.017, side=cross(along,p-eye);
  float l=length(along);
  side=l>1e-4?side/max(length(side),1e-5):right;
  vec3 a=l>big?along:(l>1e-4?along/l:up)*big;
  P=p+a*q.y+side*q.x*big;
  B=vec4(min(1.,what.x*(.7+.6*d.w)/least)*smoothstep(0.,.05,u)*(1.-smoothstep(.94,1.,u)),(.35+.65*d.y*d.y*1.6)*(1.+what.z),big/max(DRAWN*far,1e-5),smoothstep(1.2,3.,l/big));
  gl_Position=vp*vec4(P,1.);
}`
export const DROP = `
${AIR}
in vec2 q;
in vec3 P;
flat in vec4 B;
uniform float flits;   // 1: only the mark that it flits (../steady.ts)
out vec4 color;
${COMMON}
${TOLD}
void main(){
  float r=dot(q,q), at_=1./gl_FragCoord.w;
  if(r>1.||metres(gl_FragCoord.xy/size)<at_) discard;
  vec3 way=normalize(P-eye);
  vec3 s=(sunNear*vec4(P,1.)).xyz;
  float sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?texture(nearShade,s*.5+.5):1., against=max(dot(way,key),0.), with_=max(-dot(way,key),0.);
  // A drop is a lens: against the sun it is a spark, and with the sun behind one a pale bead.
  float spark=(.55+7.5*pow(against,5.)+1.1*pow(with_,8.))*B.y;
  // Bright at its rim and in one point of it, and through its middle one sees what is behind.
  float rim=smoothstep(.2,.75,r), glint=1.-smoothstep(.0,.16,dot(q-vec2(-.25,.3),q-vec2(-.25,.3)));
  vec3 c=glow*sun*spark*(.45+.75*glint+.35*rim)+shade*(.55+.35*rim)+airAt(vec3(way.x,.3,way.z))*.2;
  float small_=1.-smoothstep(1.2,5.,B.z), bead=(1.-smoothstep(.55,1.,r))*mix(.38+.35*rim+.5*glint,.85,small_);
  // As fast as it falls it is no bead but a thread of light, thick in its middle and gone at both ends.
  float thread_=(1.-q.x*q.x)*(1.-q.x*q.x)*(1.-q.y*q.y)*mix(.62,.9,small_), a=mix(bead,thread_,B.w)*B.x*smoothstep(.5,1.6,at_);
  if(flits>.5&&a<.1) discard;
  color=vec4(packed(c),flits>.5?FLITS:a);
}`
export const MIST_VERTEX = `
${AIR}
${FLIGHT}
uniform highp sampler2DShadow nearShade;
out vec2 q;
out vec3 P;
flat out vec4 B;   // how thick, how much of a rainbow, its own number, how much sun
flat out float R;
void main(){
  float turn=time/from.w+fast.w, u=fract(turn);
  vec4 d=dice4(floor(turn)*.37+fast.w*91.);
  float t=u*from.w;
  // It slows down in the air, and the air takes it along.
  vec3 p=from.xyz+(d.zxy-.5)*what.y*3.*vec3(1.,.2,1.)+fast.xyz*(1.-exp(-t*.9))*1.6+vec3(sin(time*.31+d.x*6.),0.,cos(time*.27+d.y*6.))*.5*t;
  int i=int(nth+.5);
  q=vec2(i&1,i>>1)*2.-1.;
  R=what.x*(.6+1.1*u);
  P=p+(right*q.x+up*q.y)*R;
  vec3 s=(sunNear*vec4(p,1.)).xyz;
  float sun=max(max(abs(s.x),abs(s.y)),abs(s.z))<.97?.3+.7*texture(nearShade,s*.5+.5):1.;
  B=vec4(what.z*smoothstep(0.,.16,u)*(1.-smoothstep(.35,1.,u)),what.w,d.w,sun);
  gl_Position=vp*vec4(P,1.);
}`
export const MIST = `
${AIR}
in vec2 q;
in vec3 P;
flat in vec4 B;
flat in float R;
out vec4 color;
${COMMON}
${TOLD}
uniform vec3 right, up;
/** The colours of a bow, so many degrees from the point that lies opposite the sun: red outside; and the second one, weaker, the other way round. */
vec3 bow(float deg){
  vec3 at_=vec3(42.2,41.2,40.1), k=(deg-at_)/.62, two=(deg-vec3(50.4,51.9,53.3))/.95;
  return exp(-k*k)+.28*exp(-two*two)+vec3(.07)*(1.-smoothstep(36.,41.,deg));
}
void main(){
  float r=dot(q,q);
  if(r>=1.) discard;
  float at_=1./gl_FragCoord.w, room=metres(gl_FragCoord.xy/size)-at_;
  vec3 n=blots(q*.21+vec2(B.z*5.7+time*.012,B.z*3.3-time*.02)), m=blots(q.yx*.47+vec2(B.z*2.1-time*.02,B.z*7.3));
  float body=(1.-smoothstep(.1,1.,sqrt(r)+(n.r-.5)*.75+(m.g-.5)*.3));
  // Whatever its lumps do, at its rim there is nothing of it.
  body*=1.-smoothstep(.45,1.,r);
  // Whoever stands right behind it looks through it.
  float a=body*B.x*clamp(room/(R*.8)+.1,0.,1.)*smoothstep(1.,4.,at_)*(1.-.88*smoothstep(.25,.8,dot(normalize(P-eye),key)));
  if(a<.003) discard;
  vec3 way=normalize(P-eye);
  float against=max(dot(way,key),0.);
  // Against the sun it would be one white wall: there it is thinner (above) and no brighter than elsewhere.
  vec3 lit=glow*B.w*(.3+.12*max(dot(normalize(right*q.x+up*q.y-way*.6),key),0.))*(1.-.6*against*against)+shade*(.8-.3*against);
  vec3 c=vec3(.93,.96,.97)*lit;
  // Where the sun is behind whoever looks, there is a bow in it.
  float deg=degrees(acos(clamp(-dot(way,key),-1.,1.)));
  c+=bow(deg)*glow*B.w*B.y*1.9*(1.-discNight.w);
  color=vec4(packed(hazy(c,at_,way,P.y)),a);
}`

/** What stands in the water or beside it is wet: dark, and it shines. And from below the water throws its light net on whatever is over it. For every point of the picture near the brook, out of how far off it is. */
export const WETTED = `
${AIR}
out vec4 color;
${COMMON}
${TOLD}
uniform mat3 rays;
uniform sampler2D wets;   // how high the brook stands there, how far up things are wet, how lively it is (Stream.wets)
void main(){
  vec2 here=gl_FragCoord.xy/size;
  float there=metres(here);
  if(there>90.) discard;
  vec3 ray=rays*vec3(here*2.-1.,1.), p=eye+ray*there;
  vec2 q=over(p.xz);
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) discard;
  vec3 h=texture(wets,q).xyz;
  float up_=p.y-h.x, reach=h.y;
  if(reach<=.01||up_>reach*2.+3.||up_<-3.) discard;
  // Which way it looks, out of its neighbours in the picture; at an edge the nearer one of two says it.
  vec2 e=1./size;
  float a=metres(here+vec2(e.x,0.)), b=metres(here-vec2(e.x,0.)), c_=metres(here+vec2(0.,e.y)), d=metres(here-vec2(0.,e.y));
  vec3 rx=rays*vec3(2.*e.x,0.,0.), ry=rays*vec3(0.,2.*e.y,0.);
  vec3 u=abs(a-there)<abs(b-there)?(ray+rx)*a-ray*there:ray*there-(ray-rx)*b, v=abs(c_-there)<abs(d-there)?(ray+ry)*c_-ray*there:ray*there-(ray-ry)*d;
  vec3 n=cross(u,v);
  n/=max(length(n),1e-6);
  if(dot(n,ray)>0.) n=-n;
  float fade=1.-smoothstep(55.,90.,there), rag=blots(p.xz/2.3+p.y*.3).g*.6+blots(p.zx/.8+p.y*.7).r*.4;
  // On the ground it goes up no higher than a finger, up a stone and a post as far as it splashes.
  float high_=mix(.28,1.,1.-smoothstep(.3,.85,n.y))*reach;
  float wet=(1.-smoothstep(high_*(.25+.35*rag),high_*(.6+rag),up_))*fade;
  vec3 old=min(unpacked(textureLod(behind,here,0.).rgb),vec3(8.)), c=old*mix(vec3(1.),vec3(.5,.53,.56),wet), way=normalize(ray);
  float sun=wet>.02||n.y<.2?sunbeam(p,n):0.;
  // It shines in small pieces: a film of water has as many slopes as the stone under it.
  vec2 on_=flatten(p,n), fine=texture(tile,on_/1.7).rg+texture(tile,on_.yx/.55+.3).rg-1.;
  vec3 s_=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), t_=cross(s_,n), m=normalize(n+(s_*fine.x+t_*fine.y)*1.3);
  float slip=slanted(max(-dot(m,way),0.),4.);
  c+=wet*(glow*sun*pow(max(dot(m,halfway(way)),0.),110.)*.55+airAt(normalize(vec3(way.x,abs(reflect(way,m).y)+.05,way.z)))*(.015+slip*.4));
  // And light that comes up from the water dances on the underside of whatever is over it, and on what stands beside it in the shade.
  float below_=(1.-smoothstep(-.25,.5,n.y))*smoothstep(.15,.7,up_)*(1.-smoothstep(1.2,reach*2.+2.9,up_))*smoothstep(.36,.8,h.z)*fade;
  if(below_>.01) c+=old*glow*netted(p.xz+vec2(p.y,-p.y)*.55)*below_*(1.-.8*sun)*1.5;
  color=vec4(packed(c),SWAYS);
}`
