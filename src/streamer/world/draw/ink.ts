// The light left in corners, and the print. Only the home computer uses a pen.
import { NEAR } from './eye'
import { AIR } from './light'
import { FILM } from './sunshine'

const CAMERA = `
${AIR}
${FILM}
in vec2 uv;
out vec4 color;
uniform vec2 size;
uniform mat3 rays;
uniform highp sampler2D depth;
uniform highp sampler2D layer;
const float nearPlane=${NEAR};
float near_(vec2 q){ return 1.-texture(depth,q).r; }
float metres(vec2 q){ return nearPlane/max(near_(q),.00001); }
vec3 ray(vec2 q){ return rays*vec3(q*2.-1.,1.); }
`

export const CORNERS = `
${CAMERA}
// Use the nearer slope at a step. Opposite samples on a long flat face should cancel.
vec3 tangent(vec2 step_, vec3 p, vec2 at){
  vec3 a=ray(at+step_)*metres(at+step_)-p, b=p-ray(at-step_)*metres(at-step_);
  return dot(a,a)<dot(b,b)?a:b;
}
void main(){
  vec2 at=(floor(uv*size)+.5)/size;
  float z=metres(at);
  float d=z/(16.+z)*255.;
  color=vec4(0.,floor(d)/255.,fract(d),0.);
  if(z>55.) return;
  vec3 p=ray(at)*z;
  vec3 n=unit(cross(tangent(vec2(1.,0.)/size,p,at),tangent(vec2(0.,1.)/size,p,at)));
  if(dot(n,p)>0.) n=-n;
  float a=noise(gl_FragCoord.xy)*6.283185;
  vec2 v=vec2(cos(a),sin(a));
  float occ=0., count=lens.x<.5?16.:9.;
  float px=sizes.z*z;
  float radius=clamp(px*78.,.28,1.25);
  for(int i=0;i<16;i++){
    if(float(i)>=count) break;
    float t=(float(i)+.5)/count;
    vec2 u=at+round(v*(1.6+t*t*radius/max(px,1e-5)))/size;
    vec3 delta=ray(u)*metres(u)-p;
    float dist=length(delta);
    float angle=(dot(n,delta)-.002)/max(dist,.001);
    occ+=max(0.,angle-.065)*(1.-smoothstep(radius*.35,radius*1.55,dist));
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  color.r=min(.85,occ*3.25/count)*(1.-smoothstep(24.,55.,z));
}`

const FOCUS = `
uniform float focus;
float blur(float z){
  float at=focus>0.?focus:clamp(metres(vec2(.5)),2.,550.);
  float portrait=focus>0.?1.-smoothstep(5.6,8.4,focus):0.;
  float behind=smoothstep(29.,111.,z-at);
  float before=1.-smoothstep(.16,.52,z/at);
  float close=smoothstep(.15,.95,abs(1.-at/max(z,.01)));
  float aperture=mix(.00324*max(behind,before),.0124*close,portrait);
  return aperture*size.y;
}`

// Gather on a disc. Keep him out of the average, including where the filter straddles his silhouette.
export const BOKEH = `
${CAMERA}
${FOCUS}
void main(){
  float z=metres(uv);
  float radius=blur(z);
  color=vec4(0.);
  if(radius<.42) return;
  vec3 sum=vec3(0.);
  float count=0.;
  float a=noise(gl_FragCoord.xy)*6.283185;
  vec2 v=vec2(cos(a),sin(a));
  float many=lens.x<.5?(radius>4.?29.:12.):9.;
  for(int i=0;i<29;i++){
    if(float(i)>=many) break;
    float t=(float(i)+.5)/many;
    vec2 p=uv+v*sqrt(max(t,0.))*radius/size;
    vec4 s=texture(layer,p);
    float power=max(s.r,max(s.g,s.b));
    float weight=(1.-smoothstep(.676,.79,s.a))*(1.+3.*smoothstep(.43,.96,power));
    sum+=linear(s.rgb)*weight;
    count+=weight;
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  color=vec4(sqrt(max(sum/max(count,.01),vec3(0.))),min(count*3./many,1.));
}`

// The air between the eye and what it sees. March only the first few metres, in the fine shadow.
export const SCATTER = `
${CAMERA}
uniform highp sampler2DShadow nearShade;
uniform bool shafts;
void main(){
  vec2 px=1.1/size;
  vec3 bright=vec3(0.);
  for(int i=0;i<4;i++){
    vec4 s=texture(layer,uv+px*vec2((i&1)*2-1,(i&2)-1));
    vec3 rgb=linear(s.rgb*2.5);
    float power=max(rgb.r,max(rgb.g,rgb.b));
    bright+=rgb*(smoothstep(1.95,4.,power)+(1.-smoothstep(.035,.16,abs(s.a-.6667)))*(.64+2.4*discNight.w));
  }
  float light=0.;
  if(shafts){
    float reach=min(metres(uv),24.);
    vec3 start=(sunNear*vec4(eye,1.)).xyz*.5+.5;
    vec3 step_=mat3(sunNear)*ray(uv)*(.5*reach/12.);
    float jitter=noise(gl_FragCoord.xy);
    for(int i=0;i<12;i++){
      vec3 p=start+step_*(float(i)+jitter);
      float edge=max(abs(p.x-.5),abs(p.y-.5));
      light+=texture(nearShade,p)*(1.-smoothstep(.43,.5,edge));
    }
    light*=reach/(24.*12.);
  }
  color=vec4(clamp(bright*.05,0.,1.),clamp(light,0.,1.));
}`

export const PRINT = `
${CAMERA}
uniform highp sampler2D corners;
${FOCUS}
uniform bool ao,dof,glare,shafts;
uniform highp sampler2D soft, scatter;

float hash(float n){ return fract(sin(mod(n,1013.)*12.9898)*43758.5453); }
float darkAt(float z){
  vec2 points=vec2(textureSize(corners,0));
  vec2 f=uv*points-.5, at=floor(f);
  float dark=0., weights=.12;
  for(int i=0;i<4;i++){
    vec2 q=at+vec2(i&1,i>>1);
    vec3 s=texture(corners,(q+.5)/points).rgb;
    float d=s.g+s.b/255.;
    float gap=abs(d*16./max(.001,1.-d)-z);
    vec2 w=1.-.55*abs(f-q);
    float weight=w.x*w.y/(1.+gap*gap*1200./max(1.,z*.35));
    dark+=weight*s.r;
    weights+=weight;
  }
  return dark/weights;
}
// Leave mid tones where the painter put them. One shoulder scales all three channels together.
vec3 film(vec3 c){
  c=clamp(c,0.,12.);
  float x=max(c.r,max(c.g,c.b));
  float excess=max(x-.77,0.);
  float peak=min(.77,x)+excess/(1.+excess/.23);
  float toe=.74+.26*smoothstep(.0,.26,x);
  c=mix(c,vec3(x),smoothstep(2.7,6.25,x))*(toe*peak/max(x,.00001));
  return sqrt(max(c,vec3(0.)));
}
void main(){
  vec4 base=texture(layer,uv);
  bool him=base.a>.15&&base.a<.5;
  bool exact=base.a>.5;
  bool paint=base.a<.16;
  vec3 light=linear(base.rgb*2.5);
  float z=metres(uv);
  float occluded=ao&&z<55.?darkAt(z):0.;
  float blurred=0.;
  if(dof&&!him){
    float radius=blur(z);
    if(radius>.42){
      vec4 b=texture(soft,uv);
      blurred=smoothstep(.4,2.14,radius)*smoothstep(.08,.7,b.a);
      light=mix(light,linear(2.5*b.rgb),blurred);
    }
  }
  if((glare||shafts)&&!him){
    vec4 s=textureLod(scatter,uv,1.25)*.61+textureLod(scatter,uv,2.8)*.39;
    if(glare) light+=s.rgb*(.28+.65*discNight.w);
    if(shafts&&!him){
      float sun=max(0.,dot(unit(ray(uv)),key));
      light+=s.a*linear(glow)*vec3(.019,.014,.006)*(.08+2.*sun*sun*sun)*(1.-discNight.w);
    }
  }
  light*=1.-occluded*(1.-blurred*.92)*vec3(.97,.96,.92);
  vec3 c=mix(film(light),base.rgb*2.5,exact?1.-blurred:0.);
  c=him?base.rgb*2.5:c;
#if AS_OLD
  c=base.rgb*2.5;
  float here=near_(uv);
  // One black pixel round what stands near by.
  float dark=0.;
  for(int i=0;i<4;i++){
    vec2 r=vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)/size;
    float p=near_(uv+r), q=near_(uv-r), top_=max(p,max(q,here));
    if(top_<=0.) continue;
    float line=(p+q-2.*here)/top_-1.4*min(abs(p-here),abs(q-here))/top_;
    dark=max(dark,smoothstep(.05,.11,line)*(1.-smoothstep(22.,55.,nearPlane/top_)));
  }
  c=mix(c,vec3(.09,.07,.12),dark);
#else
  // Rain, in three depths. Less than nothing: it falls upwards.
  if(paint&&lowRain.w!=0.){
  vec2 s=vec2(uv.x*size.x/size.y,uv.y);
  float wet=0.;
  for(int i=0;i<3;i++){
    float f=float(i), k=9.+f*8.;
    vec2 q=vec2((s.x+s.y*.19)*k*2.2,s.y*k*.42+time*sign(lowRain.w)*(3.4+f*.8)*keyWind.w+f*.37);
    float col=floor(q.x);
    q.y+=hash(col+f*57.);
    float h=hash(col*1.7+floor(q.y)*3.1+f*11.);
    vec2 e=fract(q)-.5;
    wet+=(1.-smoothstep(.03,.1,abs(e.x+(h-.5)*.7)))*(1.-smoothstep(.1,.5,abs(e.y)))
      *step(h,abs(lowRain.w))*(.235-.055*f);
  }
  c=mix(c,mix(low,vec3(1.),.55),min(wet,.6));
  }
  if(paint||blurred>.0) c+=(noise(gl_FragCoord.yx+19.)-.5)/255.;
#endif
  color=vec4(c,him?1.:0.);
}`
