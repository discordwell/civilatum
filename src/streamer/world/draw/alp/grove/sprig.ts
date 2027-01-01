// What grows in the wood (alp/places/wood/sprigs.ts), each kind as often as there are any in the picture.
import { LONG, WOODEN_PART } from '../../../alp/places/wood/sprigs'
import { AIR } from '../../light'
import { COMMON } from '../../shade'
import { WIND } from '../../wind'
import { MOVED, SOWN } from '../glsl'
import { WOODEN } from './stuffs'
import { METRES, TILE } from './tiles'

export const SPRIG_VERTEX = `
layout(location=0) in vec4 pos;   // from its foot, and how far it gives
layout(location=1) in vec4 norm;  // which way it faces, what it is made of
layout(location=2) in vec4 tint;  // its colour, how much light goes through
layout(location=3) in vec2 lies;  // across and along
layout(location=4) in vec4 stand; // its foot, how large it is
layout(location=5) in vec4 way_;  // which way up, and how far round
${AIR}
uniform mat4 vp;
uniform vec4 how; // how limp; metres at which it is gone; how much larger it is far off; how much of it is moss
uniform float broad; // metres it reaches from its foot
${COMMON}
${WIND}
${SOWN}
${MOVED}
out vec4 P_m, N_t, C_s, R_o;
out vec2 lies_;
flat out float own_, large_;
/** Nothing hides him: whatever would stand between the lens and him, or has the lens in its leaves, ducks as a whole, and comes up again behind it. */
float ducks(vec2 p, float r){
  if(heart.w<.5||r<0.) return 0.;
  vec2 a=eye.xz, d=heart.xz-a;
  float t=clamp(dot(p-a,d)/max(dot(d,d),.01),0.,1.);
  return (1.-smoothstep(r*.55+.5,r*.95+1.2,length(p-a-d*t)))*(1.-smoothstep(.78,1.,t))*(1.-smoothstep(24.,36.,length(d)));
}
void main(){
  vec3 o=stand.xyz, to=o-eye;
  float d=length(to), own=fract(dot(o.xz,vec2(.7131,.3917))*7.);
  float size=stand.w*(1.-smoothstep(how.y*.82,how.y*.98,d+own*how.y*.12))*mix(1.,how.z,smoothstep(how.y*.3,how.y*.8,d))*(1.-.86*ducks(o.xz,broad*stand.w));
  vec3 up_=way_.xyz/max(length(way_.xyz),.01), a=normalize(vec3(1.,0.,0.)-up_*up_.x), b=cross(up_,a), x=a*cos(way_.w)+b*sin(way_.w), z=cross(x,up_), p=pos.xyz;
  vec4 st=stirred(o.xz);
  float flex=pos.w, press=clamp(st.z,0.,1.);
  if(how.w>.5) p.y*=1.-.78*press;
  // The dark middle of a crown is as wide as its upright is long.
  if(norm.w>${WOODEN_PART.deep - 0.5}) p.xz*=length(way_.xyz);
  vec3 P=o+(x*p.x+up_*p.y+z*p.z)*size;
  // There is hardly any wind in here. Only what is tall bows to him, and to whoever wants to see him.
  vec3 seen=how.w>.5?vec3(0.):sight(o.xz);
  float tall=max(P.y-o.y,0.);
  vec2 sway=vec2(sin(time*.9+own*40.+P.x*.13),cos(time*.7+own*23.+P.z*.11))*.018*keyWind.w*tall*flex;
  vec2 push=(st.xy*.55+seen.xy*.8)*flex*min(tall,4.)*how.x;
  if(how.w>.5) push=st.xy*.3*flex;
  P.xz+=sway*how.x+push;
  P.y-=dot(push,push)*.22+(how.w>.5?0.:seen.z*flex*tall*.45*how.x);
  vec3 N=x*norm.x+up_*norm.y+z*norm.z;
  bool crown_=norm.w>${WOODEN_PART.spray - 0.5};
  // A crown from afar is one body, lit as a whole: each of its boughs looks out from the trunk as much as up.
  if(crown_&&norm.w<${WOODEN_PART.spray + 0.5}) N=normalize(N)*.62+normalize(vec3(x.x,.12,x.z))*.75;
  P_m=vec4(P,norm.w);
  N_t=vec4(N,tint.a);
  // Nothing throws a shadow on it that one could tell from its own dark side.
  C_s=vec4(tint.rgb*(1.+(own-.5)*.24)*(1.+(vec3(fract(own*7.),fract(own*13.),fract(own*29.))-.5)*.12),crown_?1.:sunbeam(P,vec3(0.,1.,0.)));
  R_o=crown_?vec4(0.,0.,0.,1.):about(P,vec3(0.,1.,0.));
  // Down among them it is dark.
  R_o*=how.w>.5?mix(.42,1.,clamp(pos.y*1.7,0.,1.)):mix(.55,1.,smoothstep(0.,2.4,tall));
  lies_=lies;
  own_=own;
  large_=stand.w;
  gl_Position=size<.01?vec4(2.,2.,2.,1.):vp*vec4(P,1.);
}`
const P = WOODEN_PART
export const SPRIG_FRAGMENT = `
${AIR}
in vec4 P_m, N_t, C_s, R_o;
in vec2 lies_;
flat in float own_, large_;
out vec4 color;
${COMMON}
${WOODEN}
void main(){
  vec3 P=P_m.xyz, way=P-eye, n=N_t.xyz, c=C_s.rgb;
  float far=length(way), m=floor(P_m.w+.5), thin=N_t.w, u=lies_.x, v=lies_.y, sun=C_s.w;
  way/=max(far,.001);
  float px=sizes.z*far, near_=1.-smoothstep(.004,.03,px);
  n/=max(length(n),1e-3);
  if(m<${P.spray - 0.5}&&m!=${P.berry}.&&m!=${P.bark}.&&dot(n,way)>0.) n=-n;
  vec4 r=R_o;
  vec3 lit;
  if(m>${P.spray - 0.5}){
    float close_=m==${P.spray}.?1.-smoothstep(.06,.17,px):0., needles=close_>0.?(tiled(vec2(v*${LONG}.*large_,u*8.*large_+own_*9.)*1.1,${TILE.needles}.,${METRES.needles.toFixed(1)}).b-.45)*close_:0.;
    // In so many of the four samples of a pixel it is there (the painter has asked for that), or in so many of the pictures that are mixed into one (steady.ts); and where there is neither it is there or it is not.
    vec3 tuft=m==${P.deep}.?vec3(1.,layered(u,v,own_),0.):frayed(u,v,v*${LONG}.*large_,px,own_,needles);
    if(again.z>.5?tuft.x<1.&&tuft.x<=grainy():tuft.x<(film.y<.5?.5:.1)) discard;
    // Its cones hang at the top, where the boughs are short: a brown in the green, as large as a tuft.
    c=mix(c,vec3(.28,.2,.125),.55*tuft.z*(1.-smoothstep(.16,.4,large_)));
    color=vec4(packed(crowned(c,n,P,way,far,px,tuft.y)),tuft.x);
    return;
  }
  if(m==${P.bark}.){
    c*=.8+.45*blots(P.xz*.7+P.y*.31).g;
    lit=painted(lin(c),n,sun,r,.05);
  }else if(m==${P.berry}.){
    // Blue with a bloom on it that a finger has not touched yet, and dark where one has.
    vec3 q=blots(P.xz*1.7+P.y);
    float bloom=smoothstep(.35,.6,q.g+.25*n.y);
    vec3 b=lin(mix(vec3(.07,.06,.16),vec3(.30,.36,.60),bloom));
    lit=painted(b,n,sun,r,.3)+mirrored(reflect(way,n),r,.25)*(.05+.35*pow(1.-max(dot(n,-way),0.),4.))*(1.-.7*bloom)+glow*sun*pow(max(dot(n,halfway(way)),0.),60.)*(1.-.8*bloom);
  }else{
    if(near_>0.){
      if(m==2.){
        float rib=1.-smoothstep(.03,.14,abs(u)), veins=smoothstep(.6,1.,cos((v*1.6-abs(u)*.7)*19.));
        c*=1.+near_*(.22*rib+.12*veins-.06);
        thin*=1.-.4*rib*near_;
      }else if(m==${P.moss}.) c*=1.+near_*(.35*(1.-smoothstep(.0,.35,abs(u)))-.12);
      else if(m==1.) c*=1.+near_*.05*cos(u*25.);
      else if(m==${P.cap}.) c*=.9+.2*blots(P.xz*1.3+P.y).g;
    }
    lit=softlit(lin(c),n,way,sun,r,m==${P.needle}.?.42:thin);
    // Leaves have a skin: the sky lies on it.
    if(m==2.){
      float e=1.-max(dot(n,-way),0.);
      lit+=(shade*r.a+r.rgb*.6)*(.03+.16*e*e*e)+glow*sun*.35*pow(max(dot(n,halfway(way)),0.),22.);
    }
  }
  lit+=lamplight(lin(c),P,n);
  color=vec4(packed(hazy(lit*underHim(P),far,way,P.y)),SOLID);
}`
