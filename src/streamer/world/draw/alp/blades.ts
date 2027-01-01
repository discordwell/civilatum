// The grass of the alp, blade by blade: turf where it is mown, and high grass in stands. Nobody keeps a list of them: each comes from its place on the map alone, so it is always the same one there (as draw/tufts.ts does it on the island).
import { AIR } from '../light'
import { COVER_DEEP } from '../cover'
import { COMMON } from '../shade'
import { WIND } from '../wind'
import { BLOTS } from '../marks'
import { MOVED, SHADES, SOWN } from './glsl'

/** What a vertex of the meadow needs before it knows what it is: where in the picture's rings it stands, and on what. */
export const PLACED = `
${AIR}
uniform mat4 vp;
uniform vec2 corner;
uniform int across;
uniform vec4 ring;    // metres apart, from, to; a number of its own for each ring
uniform highp sampler2D heights;
uniform sampler2D bed;
uniform highp sampler2D cover;
uniform vec4 covered; // its middle, half a side, the lowest height it knows
${COMMON}
${WIND}
${SOWN}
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
float ground(vec2 p){
  vec2 g=clamp((p+lay.x)/lay.y,vec2(0.),vec2(lay.z-1.001)), u=fract(g);
  ivec2 i=ivec2(g);
  return mix(mix(texelFetch(heights,i,0).r,texelFetch(heights,i+ivec2(1,0),0).r,u.x),mix(texelFetch(heights,i+ivec2(0,1),0).r,texelFetch(heights,i+ivec2(1,1),0).r,u.x),u.y);
}
/** How high it may be there: not through what lies on it. */
float room(vec2 p, float y){
  vec2 v=(p-covered.xy)/covered.z*.5+.5;
  if(max(abs(v.x-.5),abs(v.y-.5))>.49) return 99.;
  vec2 w=vec2(.16,-.1)/covered.z;
  return min(textureLod(cover,v,0.).r,min(textureLod(cover,v+w,0.).r,textureLod(cover,v-w,0.).r))*${COVER_DEEP}.+covered.w-y;
}
/** How much light of the sky is left between so many metres of grass over a point. */
float under_(float over, float thick){ return .4+.6*exp(-max(over,0.)*.23*thick); }
`

export const BLADE_VERTEX = `
layout(location=0) in vec4 blade; // from side to side, up, which one of its tuft, 0
#ifdef HIGH
layout(location=4) in vec4 plant; // where its tuft stands, and two dice of that (alp/flora/stands.ts)
#endif
uniform vec4 shape;   // how broad, how tall, how many of them there are, how far they stand round their middle
${PLACED}
out vec4 P_u, N_v, S_s, C_a;
flat out vec2 own_;
void none(){ gl_Position=vec4(2.,2.,2.,1.); P_u=N_v=S_s=C_a=vec4(0.); own_=vec2(0.); }
void main(){
#ifdef HIGH
  vec4 r=roll(plant.zw*811.), k=roll(plant.wz*577.+blade.z*13.);
  vec2 mid=plant.xy,
#else
  vec2 cell=corner+vec2(gl_InstanceID%across,gl_InstanceID/across);
  vec4 r=roll(cell+ring.w*91.), k=roll(cell*1.7+blade.z*13.+ring.w*37.);
  vec2 mid=(cell+.5+(r.xy-.5)*.96)*ring.x,
#endif
  at=mid+(k.xy-.5)*shape.w;
  float d=length(at-eye.xz), size=ringed(d,r.z);
  if(size<.02||max(abs(at.x),abs(at.y))>lay.x-2.) { none(); return; }
  vec4 g=sown(at);
  vec3 big=textureLod(marks,vec3(at/61.,${BLOTS}.),0.).rgb, small=textureLod(marks,vec3(at/9.,${BLOTS}.),0.).rgb;
  float tall, broad, bends, px=DRAWN*d;
#ifdef HIGH
  if(g.x<1.05||k.z>shape.z*g.y) { none(); return; }
  // A few stand over the others; most are lower, and the lowest make it dense at its foot.
  float over=k.w*k.w;
  tall=g.x*mix(.42,1.,1.-over)*mix(.86,1.12,r.w)*smoothstep(1.05,2.,g.x);
  broad=mix(.036,.082,k.z*k.z)*(.8+.35*small.r);
  bends=.18+.62*k.x*k.x+.2*over;
#else
  // Under a stand there is none of it but at its edge. And towards the path it thins out in bays.
  float worn=smoothstep(-.9,.9,g.w+2.1*smoothstep(.42,.7,small.r*.6+textureLod(marks,vec3(at/17.,${BLOTS}.),0.).g*.4)+(small.g-.5)*2.4+(small.b-.5)*1.2);
  // Where there is little of it whole tufts are missing, and not blades out of each: a blade alone on the bare path looked like litter.
  float tuft=tufty(at);
  if(g.y*worn*shape.z*(.62+.7*tuft)<k.z*.3+.7*fract(r.z*7.3+r.w*3.1)||g.x>3.6+k.x) { none(); return; }
  tall=min(g.x,1.05)*mix(.6,1.15,k.w*k.w*.7+.3*r.w)*mix(.6,1.,worn)*rises(tuft);
  broad=mix(.022,.046,k.x);
  bends=.2+.7*k.y*k.y;
  // Where the snow has gone only now most of it still lies as that had pressed it, brown, and here and there a fresh one comes up through it.
  float old_=thawed(g)*step(fract(k.x*9.1+r.z*5.3),.78);
  tall=mix(tall,mix(.22,.6,k.w),old_);
  broad*=1.+.7*old_;
#endif
  tall*=size*shape.y;
  float y=ground(at);
  // In the way of whoever looks at him, and right before the lens.
  vec3 seen=sight(at);
  vec4 st=stirred(at);
  vec2 b2=textureLod(bed,((at+lay.x)/lay.y+.5)/lay.z,0.).xy;
  tall*=smoothstep(.62,.74,sqrt(max(1.-dot(b2,b2),0.)));
#ifdef HIGH
  tall*=mix(1.,.16,seen.z)*smoothstep(.6,1.4+.17*tall,d);
#else
  tall*=mix(1.,.6,seen.z);
#endif
  if(tall<.05||room(at,y)<min(tall,.8)*1.1) { none(); return; }
  float turn=k.y*6.2832+r.w*3., up=blade.y, side=blade.x;
  vec2 way=vec2(cos(turn),sin(turn));
  vec2 wind=blown(at,k.w)+rung_(at);
  float flat_=clamp(st.z,0.,1.)*.93;
#ifndef HIGH
  flat_=max(flat_,old_*mix(.72,.94,k.y));
#endif
  // What stands right beside the lens leans away from it, or its tips hang into the picture from above.
  vec2 push=st.xy*1.25+seen.xy*.9+(at-eye.xz)/max(d,.3)*(1.-smoothstep(1.,5.,d))*.75;
#ifdef HIGH
  vec2 lean=way*(.07+.2*k.z)+wind*.62+push;
#else
  // (That lies every way, and more of it down the slope.)
  vec2 lean=way*mix(.32,.8,old_)+wind*.5*(1.-old_)+push*.8+b2*1.1*old_;
#endif
  lean/=max(1.,length(lean)*.72);
#ifdef HIGH
  // A blade that stands beside the line to him and hangs over it lies down as a whole: from joint to joint it is longer than he is broad.
  vec2 hangs=(lean*1.15+way*bends*.62)*tall;
  tall*=mix(1.,.14,max(sight(at+hangs).z,max(sight(at+hangs*.62).z,sight(at+hangs*.3).z)));
#endif
  // It goes up, over, and its tip hangs.
  float u2=up*up, hang=bends*(.34+.66*u2);
  vec2 out_=(lean*(.35+.65*up)*up*1.15+way*bends*u2*.62)*tall;
  float high=tall*(up-(.2*dot(lean,lean)+.36*bends*bends)*u2*up-.12*bends*u2)*(1.-flat_);
  out_*=1.+.45*flat_;
  // The way it goes there: by its own rule once more, a little further.
  vec3 T=normalize(vec3((lean*(.35+1.3*up)*1.15+way*bends*up*1.24),1.)*vec3(1.,1.,(1.-flat_)*max(1.-3.*(.2*dot(lean,lean)+.36*bends*bends)*u2-.24*bends*up,.06))).xzy;
  // Its face turns a little as it goes up.
  float t2=turn+1.57+(k.w-.5)*2.2*up+(r.x-.5)*1.4;
  vec3 S=vec3(cos(t2),0.,sin(t2));
  S=normalize(S-T*dot(S,T));
  // Seen from its edge a blade would be nothing, and its tip a needle that hangs in the air: it turns a little to whoever looks.
  vec3 V=eye-vec3(at.x+out_.x,y+high,at.y+out_.y), F=cross(T,V);
  F/=max(length(F),1e-3);
  float thin_=1.-smoothstep(0.,.45,abs(dot(cross(S,T),V))/max(length(V),.01));
  S=mix(S,F*(dot(F,S)<0.?-1.:1.),thin_*.75);
  S/=max(length(S),1e-3);
  vec3 N=cross(S,T);
  float slim=min((1.-up)*2.6,1.)*mix(.62,1.,min(up*3.5,1.));
  // Where a pixel has one sample (../steady.ts) half a blade is never less than what none of them can miss, but at its very tip: far stalks had been rows of dots.
  float w=again.z>.5?max(broad*shape.x*slim,px*.71*min((1.-up)*7.,1.)):max(broad*shape.x,px*.62)*slim;
  vec3 P=vec3(at.x+out_.x,y-.03+high,at.y+out_.y)+S*side*w*.5;
#ifdef DARK
  P=cleared(P,y);
  P_u=N_v=S_s=C_a=vec4(0.); own_=vec2(0.);
  gl_Position=vp*vec4(P,1.);
  return;
#else
  P=cleared(P,y);
  // What light there is: the sun past houses and trees, then through the grass; the sky between the blades.
  // Where it is pressed down, and where it makes way, the sky looks in.
  float free=max(flat_,seen.z), over_=max(g.x*.9-high,0.)*(1.-.7*free);
#ifdef HIGH
  float through=mix(through_(P.xz,high,b2),1.,.3*free), sun=through*mix(.5,1.,stemmy(P+key*.5,.7))*sunbeam(P,vec3(0.,1.,0.)), open_=under_(over_,1.);
#else
  // Each throws a shadow on the next one: near by that is the picture of them from the sun, and everywhere the tufts on each other, and its own foot stands in the dark.
  float deep_=mix(.46,1.,smoothstep(0.,.8,high/max(min(g.x,1.05),.2))), through=min(stemmy(P+key*.12,flecks(at,through_(P.xz,high,b2))),between_(P.xz,high,min(g.x,1.05)))*mix(deep_,1.,.25), sun=through*sunbeam(P+vec3(0.,.1,0.),vec3(0.,1.,0.)), open_=deep_*mix(.5,1.,(1.-smoothstep(.8,2.5,g.x)));
#endif
  // Fresh or parched, blue or yellow in its green, straw of last year. All of it close together: what is bright in a picture is he, and a flower (the art director, 2027-01-01).
  float dry=(1.-smoothstep(.2,.62,g.z))*.5+(big.r-.5)*.7, own=fract(k.z*7.3+r.x*3.1);
#ifdef HIGH
  vec3 c=mix(vec3(.3,.44,.14),vec3(.41,.525,.17),clamp(own*.8+dry*.5,0.,1.));
  c=mix(c,vec3(.27,.425,.18),step(.8,fract(own*5.7))*.6);
  float straw=step(.94-.06*clamp(dry,0.,1.),fract(own*11.3+k.x));
#else
  vec3 c=mix(vec3(.285,.435,.135),vec3(.395,.515,.165),clamp(own*.7+dry*.6,0.,1.));
  float straw=step(.94-.06*clamp(dry,0.,1.),fract(own*11.3+k.x));
#endif
  c=mix(c,vec3(.72,.6,.36),straw*.85);
#ifdef HIGH
  // Deep and blue at its foot, warm and light at its tip: that is what gives a meadow its depth, from the hill too (Codex's meadow had it, 2026-12-31).
  // (Its lowest third is not half as light as its tip, or a stand of it glows from top to bottom.)
  c*=mix(vec3(.46,.6,.7),vec3(1.28,1.18,1.02),smoothstep(.12,.95,up));
#else
  c=mix(c,mix(vec3(.5,.41,.25),vec3(.37,.31,.2),own)*(.8+.4*k.w),old_);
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
  // The last hand's breadth of the tip is often dry.
  c=mix(c,vec3(.68,.56,.3),smoothstep(.86,1.,up)*step(.6,fract(own*3.3))*.6);
  c*=1.+mix(.3,.46,smoothstep(20.,60.,d))*gusts(at)*up;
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
  vec3 l=lin(c), t=sieved(l);
  vec3 lit=leafed(l,t,n,way,S_s.w,C_a.a,mix(.95,.6,rib*near_),.16);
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
#ifdef TURF
  // Far off a blade goes less than a point with the wind: where it was one knows, as of the ground it stands on, and it need not be new in each picture (steady.ts). Without that the slopes shimmered. One by one, or there would be a line.
  float still_=step(24.+22.*fract(own_.y*.37),far);
#else
  const float still_=0.;
#endif
  color=vec4(packed(hazy(lit,far,way,P.y)),mix(SWAYS,SOLID,still_));
}`
