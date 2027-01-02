// From light to a picture. Between the two: the small dark where things meet (shade of corners), the light that hangs in the dusty air, the glow round what is
// very bright, a lens that is sharp where he is, rain, and at the end the film: a curve that never burns out, and the colours somebody chose.
import { LESS_BEFORE } from './focus'
import { AIR, RAYS } from './light'
import { DARKENS, TOUCHES } from './alp/contact'
import { ALP } from './alp/block'
import { ALP_FILM, MOONLEAF } from './alp/film'
import { HALOS } from './alp/lamps'
import { SHAFT, SHAFT_SEEN } from './alp/shaft'
import { HEAVEN, LIGHT } from './shade'
import { FLITTED, NOWHERE, WENT } from './went'

const DEEP = `
uniform highp sampler2D depth;
uniform mat3 rays;    // to the right edge, to the upper edge, ahead
uniform float near;   // the nearest there is
float metres(vec2 q){ return near/max(1.-texture(depth,q).r,2e-6); }
`

/**
 * At half the size: r the shade of corners, g how much of the air on the way there is in the sun, b how far it is, a what lamps light up of it. Eight looks round a point, eight along the way; what is
 * uneven about it goes in the next pass.
 */
/** By how many pixels the lens blurs what is so far away. */
const SOFTLY = (before: number): string => `float softly(float far){ return clamp(lens.x*max(far-lens.y,(lens.w-far)*${before.toFixed(2)})/far,0.,lens.z); }`
export const CORNERS = `
${AIR}
in vec2 uv;
out vec4 color;
uniform vec2 size;    // of this picture
uniform highp sampler2DShadow wideShade;
${DEEP}
${RAYS}
#ifdef TOUCH
${LIGHT}
${TOUCHES}
#endif
const vec2 RING[8]=vec2[8](vec2(.35,.1),vec2(-.2,.45),vec2(-.6,-.15),vec2(.1,-.68),vec2(.74,-.3),vec2(.5,.66),vec2(-.62,.68),vec2(-.7,-.7));
/** The middle of a dot of the picture. At half its size one is always right between two of them, and would get now the one and now the other: that drew dark level lines over the water. */
vec2 middle(vec2 q){ vec2 s=vec2(textureSize(depth,0)); return (floor(q*s+.25)+.5)/s; }
vec3 there(vec2 q){ q=middle(q); return rays*vec3(q*2.-1.,1.)*metres(q); }
void main(){
  vec2 e=1./size;
  float far=metres(middle(uv));
  vec3 p=there(uv);
  float dither=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+again.x);
  float shut=0.;
#ifdef TOUCH
  shut=1.-touched_(uv,dither);
#else
  if(far<130.){
    // The face it lies on: from the neighbours that are nearer to it in depth.
    vec3 a=there(uv+vec2(e.x,0.))-p, b=p-there(uv-vec2(e.x,0.)), c=there(uv+vec2(0.,e.y))-p, d=p-there(uv-vec2(0.,e.y));
    vec3 u=dot(a,a)<dot(b,b)?a:b, v=dot(c,c)<dot(d,d)?c:d, n=cross(u,v);
    n/=max(length(n),1e-9);
    if(dot(n,p)>0.) n=-n;
    float turn=dither*6.2832, reach=clamp(.62*size.y/(2.*length(rays[1])*far),3.,size.y*.075);
    vec2 cs=vec2(cos(turn),sin(turn));
    mat2 spin=mat2(cs.x,cs.y,-cs.y,cs.x);
    float wide=reach*2.*length(rays[1])*far/size.y;
    for(int i=0;i<8;i++){
      vec3 q=there(uv+spin*RING[i]*reach*e)-p;
      float dd=dot(q,q);
      shut+=max(dot(q,n)-.012-.0025*far,0.)/(dd+.02*wide)*wide*max(1.-dd/(wide*wide*2.2),0.);
    }
    shut=min(shut*.21,1.)*(1.-smoothstep(70.,130.,far));
  }
#endif
  float open_=1., lamps=0.;
  if(well.w>0.){
    // Through the basket he is in: the way from where one looks into it to where one looks out or meets something. The light comes in shafts, as broad as the gaps between
    // what lies on it, and dust hangs in them.
    vec3 way=rays*vec3(uv*2.-1.,1.);
    float l=length(way);
    way/=l;
    float a=max(dot(way.xz,way.xz),1e-4), b=dot(eye.xz,way.xz), d=b*b-a*(dot(eye.xz,eye.xz)-well.x*well.x);
    float s0=0., s1=0.;
    if(d>0.){ d=sqrt(d); s0=max((-b-d)/a,0.); s1=min((-b+d)/a,far*l); }
    if(way.y>0.) s1=min(s1,(well.z+9.-eye.y)/way.y);
    // It hangs behind him and not before him: he stands out against it.
    s0=max(s0,length(heart.xyz-eye)+.6);
    float sum=0.;
    if(s1>s0){
      vec3 right=normalize(vec3(key.z,1e-4,-key.x)), up=cross(key,right);
      for(int i=0;i<16;i++){
        vec3 q=eye+way*mix(s0,s1,(float(i)+dither)/16.);
        vec3 s=(sunFar*vec4(q,1.)).xyz;
        float lit=max(max(abs(s.x),abs(s.y)),abs(s.z))>.98?1.:texture(wideShade,s*.5+.5);
        float u=dot(q,right), v=dot(q,up);
        // Few: a look into the basket meets one or two of them, not five.
        float gap=(.5+.5*sin(u*.95+.9*sin(v*.17)+.6))*(.5+.5*sin(v*.71+1.3*sin(u*.21)+1.));
        gap=smoothstep(.36,.6,gap)*(.7+.3*sin(u*5.3+1.3*sin(v*3.1)));
        sum+=lit*(.08+.92*gap)*smoothstep(-6.,8.,q.y-well.y);
      }
    }
    open_=sum/16.*min((s1-s0)/16.,1.);
  }else
  if(tide.w>0.||beams[0].w>0.){
    vec3 way=rays*vec3(uv*2.-1.,1.);
    float l=length(way), end=min(far*l,34.);
    way/=l;
    for(int i=0;i<12;i++){
      float t=(float(i)+dither)/12.;
      lamps+=inAir(eye+way*end*t*t).r*t*2.;
    }
    lamps*=end/12.*.011;
  }
  if(film.z>0.){
    vec3 way=rays*vec3(uv*2.-1.,1.);
    float l=length(way), end=min(far*l,75.);
    way/=l;
    float sum=0.;
    for(int i=0;i<10;i++){
      vec3 q=eye+way*end*(float(i)+dither)*.1;
      vec3 s=(sunFar*vec4(q,1.)).xyz;
      sum+=max(max(abs(s.x),abs(s.y)),abs(s.z))>.98?1.:texture(wideShade,s*.5+.5);
    }
    open_=sum*.1;
  }
  color=vec4(1.-shut,open_,min(far,9000.),lamps);
}`

/** Takes the grain out of it: four by four, only what is about as far away. */
export const EVEN = `
in vec2 uv;
out vec4 color;
uniform sampler2D layer;
uniform vec2 size;
uniform float fine;
const vec2 WIDE[12]=vec2[12](vec2(.3,.1),vec2(-.25,.28),vec2(-.1,-.38),vec2(.55,-.3),vec2(.2,.62),vec2(-.62,-.12),vec2(-.42,-.62),vec2(.82,.32),vec2(.38,-.85),vec2(-.35,.88),vec2(-.92,.3),vec2(.95,-.25));
void main(){
  vec4 me=texture(layer,uv);
  vec4 sum=vec4(me.rga,1.)*.2;
#ifdef TOUCH
  // Only what lies on the same face: a hand's breadth of dark before a stone is no dark on the stone.
  ivec2 c=ivec2(gl_FragCoord.xy), most_=textureSize(layer,0)-1;
  vec2 a=vec2(texelFetch(layer,min(c+ivec2(1,0),most_),0).b,texelFetch(layer,min(c+ivec2(0,1),most_),0).b)-me.b, b=me.b-vec2(texelFetch(layer,max(c-ivec2(1,0),0),0).b,texelFetch(layer,max(c-ivec2(0,1),0),0).b);
  vec2 slope=vec2(abs(a.x)<abs(b.x)?a.x:b.x,abs(a.y)<abs(b.y)?a.y:b.y);
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++) if(abs(i*j)<4){
    vec4 q=texelFetch(layer,clamp(c+ivec2(i,j),ivec2(0),most_),0);
    sum+=vec4(q.rga,1.)*max(1.-abs(q.b-me.b-dot(slope,vec2(i,j)))/(.012*me.b+.02),0.)*(1.-.09*float(i*i+j*j));
  }
#else
  for(int j=0;j<4;j++) for(int i=0;i<4;i++){
    vec4 q=texture(layer,uv+(vec2(i,j)-1.5)/size);
    sum+=vec4(q.rga,1.)*max(1.-abs(q.b-me.b)/(.06*me.b+.05),0.);
  }
#endif
  float lit=sum.g/sum.a;
  if(fine>1.5){
    // The light in the air has no edges, whatever stands before it.
    lit=0.;
    for(int i=0;i<12;i++) lit+=texture(layer,uv+WIDE[i]*vec2(size.y/size.x,1.)*.045).g;
    lit/=12.;
  }
  color=vec4(sum.r/sum.a,lit,me.b,sum.b/sum.a);
}`

/** What the lens does not hold sharp, at half the size: light times how soft it is, and that. */
export const SOFT = `
in vec2 uv;
out vec4 color;
uniform sampler2D layer;
uniform vec2 size;      // of the whole picture
uniform vec4 lens;      // how wide it is open; metres from which on it is soft; the most it blurs, in pixels of the whole picture; and metres up to which it is soft before that
${LIGHT}
#ifdef TOUCH
uniform sampler2D corners;
${DARKENS}
${AIR}
${ALP}
${MOONLEAF}
#endif
${DEEP}
#ifdef TOUCH
${SOFTLY(LESS_BEFORE)}
#else
${SOFTLY(1)}
#endif
void main(){
  vec4 sum=vec4(0.);
  for(int i=0;i<4;i++){
    vec2 q=uv+(vec2(i&1,i>>1)-.5)/size;
    float far=metres(q), k=softly(far);
    k=smoothstep(.4,2.,k)*max(k,.01);
    // Light that is far above white would make balls of single dots.
    vec3 c=unpacked(texture(layer,q).rgb);
#ifdef TOUCH
    // But the sun is no dot: cut down to six it was a flat disc, and had no glow.
    c=darkened(min(c,vec3(far>8e3?40.:6.)),texture(corners,q).r);
    // (A leaf is made grey by the moon here, before the sky runs into it: with a twentieth of that in it it is no longer green to the film, kept all its colour, and round every soft crown ran a thin green ring, an art director, 2027-01-02.)
    if(moonlight>0.) c=moonleaf(c*film.x,bright(c)*film.x)/film.x;
#else
    c=min(c,vec3(6.));
#endif
    sum+=vec4(c*k,k);
  }
  color=sum*.25;
}`

/** Spreads it over a disc. With TURNS the disc lies another way round in every picture (`turn`), for whoever lays pictures over each other: fourteen points that always lay the same way had made a ring of fourteen dots of every small dark flower before a cloud (an art director, 2027-01-01). */
export const BLUR = `
in vec2 uv;
out vec4 color;
uniform sampler2D layer;
uniform vec2 size;
uniform float most;
#ifdef TURNS
uniform vec2 turn;
#endif
const vec2 DISC[14]=vec2[14](vec2(.27,.05),vec2(-.18,.26),vec2(-.1,-.3),vec2(.42,.46),vec2(-.5,.36),vec2(-.55,-.35),vec2(.3,-.6),vec2(.72,-.12),vec2(.06,.78),vec2(-.84,.02),vec2(-.24,-.86),vec2(.78,-.6),vec2(.86,.46),vec2(-.5,.86));
void main(){
  vec4 me=texture(layer,uv);
  float r=max(me.a,.0)*.5;
  vec4 sum=me;
  for(int i=0;i<14;i++){
    vec2 o=DISC[i]*max(r,most*.16);
#ifdef TURNS
    o=vec2(turn.x*o.x-turn.y*o.y,turn.y*o.x+turn.x*o.y);
#endif
    vec4 q=texture(layer,uv+o/size);
    // It reaches as far as it is soft itself: what is sharp does not run over its edge.
    float k=smoothstep(length(o)-1.,length(o)+1.,q.a*.5+.5);
    sum+=q*k;
  }
  color=sum/15.;
}`

/** The glow, down: what is brighter than paper, and of all the rest a little. */
export const DOWN = `
in vec2 uv;
out vec4 color;
uniform sampler2D layer;
uniform vec2 size;     // of what is read
uniform vec2 first;    // 1 if that is the picture itself; how much light the film gets
${LIGHT}
vec3 get(vec2 o){
  vec3 c=texture(layer,uv+o/size).rgb;
  if(first.x<.5) return c;
  c=min(unpacked(c),vec3(24.))*first.y;
  float b=mix(max(c.r,max(c.g,c.b)),bright(c),.75);
  return c*(smoothstep(1.,3.2,b)*.985+.015);
}
void main(){
  vec3 c=get(vec2(0.))*.25+(get(vec2(-1.,-1.))+get(vec2(1.,-1.))+get(vec2(-1.,1.))+get(vec2(1.)))*.125;
  c+=(get(vec2(-2.,0.))+get(vec2(2.,0.))+get(vec2(0.,-2.))+get(vec2(0.,2.)))*.0625;
  color=vec4(c,1.);
}`
/** And up again, each softer one laid over the finer. */
export const UP = `
in vec2 uv;
out vec4 color;
uniform sampler2D layer;
uniform vec2 size;
uniform float much;
void main(){
  vec2 e=1./size;
  vec3 c=texture(layer,uv).rgb*.25;
  c+=(texture(layer,uv+vec2(e.x,0.)).rgb+texture(layer,uv-vec2(e.x,0.)).rgb+texture(layer,uv+vec2(0.,e.y)).rgb+texture(layer,uv-vec2(0.,e.y)).rgb)*.125;
  c+=(texture(layer,uv+e).rgb+texture(layer,uv-e).rgb+texture(layer,uv+vec2(e.x,-e.y)).rgb+texture(layer,uv+vec2(-e.x,e.y)).rgb)*.0625;
  color=vec4(c*much,1.);
}`

/**
 * The whole picture, once. Where the last pictures are mixed into this one (steady.ts) it is done in two halves: with LIGHTS all that lies between the light and the lens, in the points that were drawn, which is light again and
 * goes into the mixing, and how far each point has gone with it; with PRINTS what makes a picture of the steady light, in the points of the canvas.
 */
export const FILM = `
${AIR}
in vec2 uv;
uniform sampler2D layer, corners, soft, halo;
uniform vec2 size;
uniform vec4 has;       // 1 each: the shade of corners, a soft distance, a glow; which line he has round him (paint.ts DEFAULT_EDGE)
uniform vec4 lens;
uniform vec3 him;        // where he is in the picture, and how large
uniform vec3 rush;       // how far the eye goes while the shutter is open (rush.ts)
#ifdef LIGHTS
layout(location=0) out vec4 color;
layout(location=1) out vec2 way_;
#else
out vec4 color;
#endif
#ifdef PRINTS
uniform sampler2D marks_;  // the light as it was drawn: its fourth number says where he is
uniform vec3 drawn_;       // and how far beside its place that was; how much is made crisp
#endif
${LIGHT}
${HEAVEN}
${DEEP}
#if AS_ALP
${SOFTLY(LESS_BEFORE)}
#else
${SOFTLY(1)}
#endif
#ifdef LIGHTS
${WENT}
#endif
float hash(float n){ return fract(sin(mod(n,1013.)*12.9898)*43758.5453); }
/** The curve of the film: a foot, a straight middle, and a long shoulder. */
vec3 curve(vec3 x){
  const float a=1., m=.2, l=.42, c=1.32, b=0.;
  const float l0=(1.-m)*l/a, S0=m+l0, S1=m+a*l0, C2=a/(1.-S1), CP=-C2;
  vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x), w2=step(vec3(m+l0),x), w1=1.-w0-w2;
  vec3 T=m*pow(max(x/m,0.),vec3(c))+b, L=m+a*(x-m), S=1.-(1.-S1)*exp(CP*(x-S0));
  return T*w0+L*w1+S*w2;
}
#if AS_ALP
${ALP_FILM}
${DARKENS}
uniform float touches;   // 1: the shade of corners is the alp's own (alp/contact.ts)
#ifndef PRINTS
${SHAFT}
${SHAFT_SEEN}
${HALOS}
#endif
#endif
/** The lowest quality has one sample a pixel: its steps are blurred along the edge they are on (after FXAA). */
vec3 evened(vec3 here){
  const vec3 G=vec3(.3,.59,.11);
  vec2 e=1./vec2(textureSize(layer,0));
  float a=dot(texture(layer,uv-e).rgb,G), b=dot(texture(layer,uv+vec2(e.x,-e.y)).rgb,G), c=dot(texture(layer,uv+vec2(-e.x,e.y)).rgb,G), d=dot(texture(layer,uv+e).rgb,G), m=dot(here,G);
  float low_=min(m,min(min(a,b),min(c,d))), high=max(m,max(max(a,b),max(c,d)));
  if(high-low_<.05) return here;
  vec2 way=vec2(c+d-a-b,a+c-b-d);
  way=clamp(way/(min(abs(way.x),abs(way.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*e;
  vec3 p=.5*(texture(layer,uv-way/6.).rgb+texture(layer,uv+way/6.).rgb), s=texture(layer,uv-way*.5).rgb, t=texture(layer,uv+way*.5).rgb, q=p*.5+.25*(s+t);
  // An edge goes on to one side at least. Where it does not it is a dot, the small light in his eye: that stays round, and had been a cross (2026-12-31).
  float l=dot(q,G), s_=dot(s,G)-m, t_=dot(t,G)-m;
  if(s_*t_>0.&&min(abs(s_),abs(t_))>.45*(high-low_)) return here;
  return l<low_||l>high?p:q;
}

#ifdef PRINTS
/** The steady picture, a little crisper than it is, and never beyond what lies round a point: one shall not see that anybody did that. */
vec3 crisp(){
  ivec2 at=ivec2(gl_FragCoord.xy), most_=textureSize(layer,0)-1;
  vec3 c=texelFetch(layer,min(at,most_),0).rgb, a=texelFetch(layer,min(at+ivec2(1,0),most_),0).rgb, b=texelFetch(layer,max(at-ivec2(1,0),0),0).rgb, d=texelFetch(layer,min(at+ivec2(0,1),most_),0).rgb, e=texelFetch(layer,max(at-ivec2(0,1),0),0).rgb;
  return clamp(c+(c-(a+b+d+e)*.25)*drawn_.z,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e))));
}
#endif

/** Streaks: he is sharp, and nothing of him is drawn out into the ground beside him. (Leaves one sees through have a low fourth number too: only round him is a little of it his edge.) */
vec3 streaked(vec3 c,float his){
  float own=length((uv-him.xy)*vec2(size.x/size.y,1.))<him.z*.9?.35:.03;
  // So near the lens hangs only what goes along with it: the scroll bar of the page (isle/cursor/grip.ts).
  if(near/max(1.-texture(depth,uv).r,2e-6)<1.7) return c;
#if AS_ALP
  // What flits has the streak it has (alp/splash.ts): drawn out once more, and never mixed with what was before, it had been a screen of dots.
  if(his>.17&&his<.5) return c;
#endif
  // How far it is, over a few points: through what goes thin before him every other one of them sees something else.
  float lies=texture(depth,uv).r*.2;
  for(int i=0;i<4;i++) lies+=texture(depth,uv+vec2(float(i&1)*11.-5.,float(i>>1)*9.-4.)/size).r*.2;
  vec2 by=.5*(rush.xy-(uv*2.-1.)*rush.z)/(near/max(1.-lies,2e-6)+max(rush.z,0.));
  float l=length(by*vec2(size.x/size.y,1.))*size.y;
  if(l<1.||his<own) return c;
  by*=min(1.,size.y*.05/l);
  vec4 sum=vec4(c,1.);
  float dither=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+again.x);
  for(int i=0;i<8;i++){
    vec4 q=texture(layer,uv+by*((float(i)+fract(dither+float(i)*.618))/8.-.5));
#if AS_ALP
    sum+=vec4(unpacked(q.rgb),1.)*step(max(own,.5),q.a);
#else
    sum+=vec4(unpacked(q.rgb),1.)*step(own,q.a);
#endif
  }
  return sum.rgb/sum.a;
}
void main(){
#ifdef PRINTS
  vec4 base=vec4(crisp(),texture(marks_,uv+drawn_.xy).a);
#else
  vec4 base=texture(layer,uv);
#endif
#if !AS_OLD && !defined(LIGHTS) && !defined(PRINTS)
  if(film.y<.5) base.rgb=evened(base.rgb);
#endif
  vec3 c=unpacked(base.rgb);
#if AS_OLD
  // One black pixel round what stands near by.
  c=dis(c);
  float dark=0., here=1.-texture(depth,uv).r;
  for(int i=0;i<4;i++){
    vec2 r=vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)/size;
    float p=1.-texture(depth,uv+r).r, q=1.-texture(depth,uv-r).r, top_=max(p,max(q,here));
    if(top_<=0.) continue;
    dark=max(dark,smoothstep(.05,.11,(p+q-2.*here)/top_-1.4*min(abs(p-here),abs(q-here))/top_)*(1.-smoothstep(22.,55.,near/top_)));
  }
  c=mix(c,vec3(.09,.07,.12),dark);
  // He is a sprite: black round him, and white round that.
  if(base.a<.5){
    float one=0., two=0.;
    for(int i=0;i<8;i++){
      vec2 r=vec2(i<3?-1.:i<5?0.:1.,i==0||i==3||i==5?-1.:i==1||i==6?0.:1.);
      one=max(one,texture(layer,uv+r*vec2(abs(r.x*r.y)>.5?0.:1.)/size).a);
      two=max(two,texture(layer,uv+r*(abs(r.x*r.y)>.5?1.:2.)/size).a);
    }
    if(one>.5) c=vec3(.09,.07,.12);
    else if(two>.5) c=vec3(1.,.97,.88);
  }
  // How much of him is here goes along, for the sixteen colours (old.ts).
  color=vec4(c,base.a);
#else
#ifndef PRINTS
  if(rush.z!=0.) c=streaked(c,base.a);
  float far=metres(uv);
  vec3 way=rays*vec3(uv*2.-1.,1.);
  if(has.x>.5){
    // Of the four next to it those that are as far away as it is.
    vec2 s=vec2(textureSize(corners,0)), g=uv*s-.5, f=fract(g);
    vec4 sum=vec4(0.);
    for(int i=0;i<4;i++){
      vec2 o=vec2(i&1,i>>1);
      vec4 q=texelFetch(corners,clamp(ivec2(floor(g)+o),ivec2(0),ivec2(s)-1),0);
      float w=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)*(1./(.02+abs(q.b-min(far,9000.))/far))+1e-5;
      sum+=vec4(q.rga,1.)*w;
    }
    vec2 k=sum.rg/sum.a;
#if AS_ALP
    if(touches>1.5) c=vec3(k.r);
    else if(touches>.5) c=darkened(c,k.r);
    else{
#endif
    // The sun shines into corners too; the sky does not.
    float lit=smoothstep(.35,1.5,bright(c)*film.x);
    float ao=mix(k.r*k.r*.35+k.r*.65,1.,hollow(eye+way*far)?1.:lit*.45);
    c*=mix(vec3(ao*.94,ao*.9+.01,ao*.96+.015),vec3(ao),ao);
#if AS_ALP
    }
#endif
    vec3 d=way/length(way);
    float facing=max(dot(d,key),0.);
#if AS_TRASH
    // The first metres before the lens are clear: a veil over what is near takes the black out of the picture.
    float thick=1.-exp(-max(min(far,75.)-9.,0.)*.02);
#else
    float thick=1.-exp(-min(far,75.)*.017);
#endif
    if(well.w>0.){
      c*=1.-.12*well.w*(1.-exp(-min(far,40.)*.03));
      c+=well.w*glow*k.g*(.016+.045*facing*facing+.2*pow(facing,6.));
    }else{
      // One sees the sun in the air where there is shade beside it: from an open hill it would only be a veil.
      // The air has no edges: eight looks round about, near ones and far ones.
      vec2 w=vec2(size.y/size.x,1.);
      float near_=k.g, wide_=0.;
      for(int i=0;i<4;i++){
        float a=float(i)*1.5708+.6;
        vec2 o=vec2(cos(a),sin(a))*w;
        near_+=texture(corners,uv+o*.022).g;
        wide_+=texture(corners,uv+o.yx*vec2(-.1,.1)).g;
      }
      k.g=near_*.14+wide_*.075;
      float shaft=smoothstep(.04,.4,max(1.-wide_*.25,1.-k.g)), dust_=film.z;
#if AS_ALP
      // In the cellar it has the shape of the gap of its door, and nothing of this (alp/shaft.ts): that asks only what stands still, and hung a cloud of gold before the shut leaf.
      dust_*=1.-within_();
#endif
      c+=dust_*glow*thick*k.g*k.g*(.007+mix(.07,.4,shaft)*pow(facing,4.)+mix(.12,.5,shaft)*pow(facing,24.))*(1.-.6*discNight.w);
      c*=1.-dust_*thick*(1.-k.g)*(.07+.24*facing*facing);
    }
    c+=vec3(1.,.7,.35)*sum.b/sum.a;
  }
#if AS_ALP
  if(gap.z>0.) c+=shaft_(way,far,fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+again.x));
  if(alpNight.w>0.&&alpLamps[0].w>0.){ float l=length(way); c+=halos_(way/l,far*l); }
#endif
  if(has.y>.5){
    vec4 s=texture(soft,uv);
    float k=softly(far);
    if(s.a>.01) c=mix(c,s.rgb/s.a,smoothstep(.6,2.2,k));
  }
  // Blue glass, but not over him: he keeps his colours in it.
  if(cutMany.x>.5) c=mix(c,glassy(c,eye,way,far),clamp(base.a*3.,0.,1.));
#endif
#ifdef LIGHTS
  way_=went();
  // A drop, a spark: of that only the newest counts. But his hair, which is as thin, goes with him.
  if(base.a>.17&&base.a<.5&&texelFetch(goes,ivec2(gl_FragCoord.xy),0).r>${NOWHERE - 1}.) way_=vec2(${FLITTED}.);
  // Its fourth number says how sure that is: nothing where he is, a third where nobody knows, two where it was there but sways, and all of it where it stands still.
  color=vec4(packed(c),base.a<.17?0.:sure_<.5?.3334:base.a<.9?.6667:1.);
#else
  c*=film.x;
  // A thin line round him in a dark shade of his own colours, and inside it a thread of light: one sees him on anything, however small the picture.
  if(has.w!=1.&&him.z>0.&&length((uv-him.xy)*vec2(size.x/size.y,1.))<him.z*2.6+.06){
    float edgeFade=has.w==2.||size.y<470.?1.:1.-smoothstep(.16,.25,him.z);
    float paper=has.w==2.?1.:1.-smoothstep(470.,700.,size.y);
    vec2 pen=vec2(max(1.1,size.y*.00165))*(1.+1.3*paper)/size;
    float me=1.-clamp(base.a*3.,0.,1.), most=0., least=1.;
    vec4 his=vec4(0.);
    for(int i=0;i<8;i++){
      float a=float(i)*.7854;
      vec4 q=texture(layer,uv+vec2(cos(a),sin(a))*pen);
      float m=1.-clamp(q.a*3.,0.,1.);
      most=max(most,m); least=min(least,m);
      his+=vec4(unpacked(q.rgb),1.)*m;
    }
    float line=(1.-smoothstep(0.,.5,me))*most*edgeFade;
    // In a tile the size of a stamp it is cream, as round something cut out of paper: there nothing else is large enough to be seen.
    if(line>0.) c=mix(c,mix(his.rgb/max(his.a,.01)*film.x*.2+vec3(.012,.006,.004),vec3(.95,.8,.58),paper),line*.85);
    c+=(c*.55+vec3(.05,.035,.02))*me*(1.-least)*.8*edgeFade;
  }
  // Whoever lights a film puts a little more light where one shall look, and a little less elsewhere.
  if(him.z>0.){
    vec2 v=(uv-him.xy)*vec2(size.x/size.y,1.)/him.z;
    float k=exp(-dot(v,v)*.5);
#if AS_TRASH && !AS_ALP
    // On him, that is, and a little off what stands behind him.
    float his_=1.-clamp(base.a*3.,0.,1.);
    c=mix(vec3(bright(c)),c,.93+.12*k)*mix(.97-.19*exp(-dot(v,v)*.6),1.1,his_);
#else
    c=mix(vec3(bright(c)),c,.93+.12*k)*(.95+.15*k);
#endif
  }
  if(has.z>.5) c+=texture(halo,uv).rgb*(.17+.03*moment.x);
  // Rain, in three depths. Less than nothing: it falls upwards.
  if(lowRain.w!=0.){
    vec2 s=vec2(uv.x*size.x/size.y,uv.y);
    float wet=0.;
    for(int i=0;i<3;i++){
      float f=float(i), k=9.+f*8.;
      vec2 q=vec2((s.x+s.y*.22)*k*2.2,s.y*k*.23+time*sign(lowRain.w)*(3.4+f*.8)*keyWind.w+f*.37);
      float col=floor(q.x);
      q.y+=hash(col+f*57.);
      float h=hash(col*1.7+floor(q.y)*3.1+f*11.);
      vec2 e=fract(q)-.5;
      wet+=(1.-smoothstep(.02,.09,abs(e.x+(h-.5)*.7)))*(1.-smoothstep(.1,.5,abs(e.y)))*step(h,abs(lowRain.w))*(.24-.06*f);
    }
    c=mix(c,low*1.1+.12,min(wet,.5));
  }
  // The edge of the picture falls away a little.
  vec2 v=(uv-.5)*vec2(1.05,1.);
  c*=1.-.3*(1.-moment.x)*smoothstep(.14,.66,dot(v,v)*1.15);
#if AS_ALP
  // He keeps his colours at night: he is the one warm thing then.
  c=developed(c,discNight.w*clamp(base.a*3.,0.,1.));
#elif AS_GREY
  // Too bright grows no other colour: his yellow stays yellow.
  float most=max(max(c.r,c.g),max(c.b,1e-4));
  c=dis(c*(curve(vec3(most)).r/most));
#else
  // The film. Very bright light loses its colour, as it does on one.
  // And no colour on it is quite pure.
  float b=bright(c);
  c=mix(c,vec3(b),.14*(1.-moment.x)+smoothstep(1.,9.,b)*.55);
  // Each colour runs out by itself, as on a film, but only half: else cheese turns into lemon.
  float most=max(max(c.r,c.g),max(c.b,1e-4));
  c=mix(curve(c),c*(curve(vec3(most)).r/most),.45);
  // Shadows a little towards blue, light a little towards gold; and the colours full, where they are neither dark nor bright.
  float g=bright(c);
  c+=(vec3(-.006,.0,.014)*smoothstep(0.,.03,g)*(1.-smoothstep(0.,.32,g))+vec3(.014,.005,-.018)*smoothstep(.3,.9,g))*(1.-.7*discNight.w);
  c=max(mix(vec3(bright(c)),c,1.+(.17+.03*moment.x)*(1.-smoothstep(.5,1.,g))),0.);
  c=dis(min(c,1.));
#if AS_TRASH
  // And where next to no light is it is black.
  c=max(c-(1.-c)*(1.-c)*.024*(1.-.6*discNight.w),0.);
  // Nothing is painted in the colour as it comes out of the tube: one of the three at nought beside another that is full looks like a poster, or like nobody chose it. So each has a part of the strongest, and what is very
  // pure is a little less bright.
  float full_=max(max(c.r,c.g),max(c.b,1e-4)), pure_=1.-min(min(c.r,c.g),c.b)/full_;
  vec3 least_=full_*vec3(.17,.18,.15), h_=clamp(.5+.5*(c-least_)/(full_*.12),0.,1.);
  c=(mix(least_,c,h_)+full_*.12*h_*(1.-h_))*(1.-.1*smoothstep(.75,1.,pure_)*smoothstep(.35,.9,full_));
#endif
#endif
  float grain=fract(52.9829*fract(dot(gl_FragCoord.xy+floor(time*24.)*5.588,vec2(.06711056,.00583715))))-.5;
  color=vec4(c+grain*.012,1.);
#endif
#endif
}`
