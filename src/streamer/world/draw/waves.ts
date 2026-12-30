// The sea, rivers and ponds: calm shapes with a white hem that moves, a few strokes for waves, and the sun lying on it.
import { AIR } from './light'
import { SEA } from './resin'
import { COMMON } from './surface'

export const WATER_VERTEX = `
${AIR}
layout(location=0) in vec3 pos;
layout(location=1) in vec2 flow;
uniform mat4 vp;
out vec3 P;
out vec2 F;
void main(){
  P=pos; F=flow;
  gl_Position=vp*vec4(pos,1.);
}`

export const WATER_FRAGMENT = `
${AIR}
in vec3 P;
in vec2 F;

uniform float ends;
uniform vec4 splash;
out vec4 color;
${COMMON}
${SEA}
void main(){
  vec3 way=P-eye;
  float far=length(way);
  way/=max(far,.001);
  vec3 c=sea(P,F,way,far,0.,splash);
  float ripple=blots(P.xz/23.+vec2(time*.015,0.)).g-.5;
  // The last twenty metres of a sea that ends are not made yet.
  float rim=ends-max(abs(P.x),abs(P.z))-ripple*2.5;
  if(ends>0.&&rim<20.) c=mix(vec3(.8,.84,.9),vec3(.66,.72,.82),max(gridline(P.xz/4.,.01)*.7,1.-smoothstep(.0,.45,20.-rim)));
  float left=before(P);
  if(left<0.) c=mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6);
  if(left<0.&&dropped(vec3(P.x,0.,P.z),left)>0.) { color=expose(linear(SHEET),2.); return; }
  float reach=min(far,mix(far,shadeTo.w*.8,.5));
  c=mix(c,hazy(c,reach,way,P.y),.75);
  c=mix(c,linear(low),smoothstep(700.,5000.,far)*.55);
  color=expose(c,0.);
}`
