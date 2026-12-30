// Bits of pollen in shafts of sunlight. A stationary box of air at each point of a lattice,
// with room for a bit of drift inside it. Everything is a function of the game's clock.
import { AIR } from './light'

export const POLLEN = `
${AIR}
uniform mat4 vp;
uniform highp sampler2DShadow nearShade;
out float weight;
void main(){
  int i=gl_VertexID;
  vec3 cell=floor(eye/2.)+vec3(i%12-6,(i/12)%8-4,i/96-6);
  vec3 seed=fract(cell*vec3(.113,.109,.137));
  seed+=dot(seed,seed.zxy+22.41);
  seed=fract((seed.yyx+seed.xzy)*seed.xzz);
  vec3 p=(cell+seed)*2.+sin(seed.yxz*53.+time*vec3(.77,.56,.64))*.44;
  vec3 ray=p-eye;
  float z=length(ray);
  vec3 shadow=(sunNear*vec4(p,1.)).xyz*.5+.5;
  float bright=textureLod(nearShade,shadow,0.);
  float along_=max(0.,dot(ray,key)/max(z,.001));
  weight=bright*(1.-smoothstep(7.,11.,z))*smoothstep(.65,2.4,z)*(.28+.55*along_);
  weight*=(1.-discNight.w)*(1.-abs(lowRain.w));
  weight*=smoothstep(.42,.9,seed.x)*(.7+.3*sin(time*2.+seed.z*38.));
  gl_Position=vp*vec4(p,1.);
  gl_PointSize=clamp((.018+.023*seed.y)/max(.0001,sizes.z*z),1.,15.);
}`

export const MOTES = `
in float weight;
out vec4 color;
void main(){
  float d=length(gl_PointCoord-.5);
  color=vec4(.92,.83,.61,weight*(1.-smoothstep(.06,.49,d)));
}`
