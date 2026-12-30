// Cut tufts of sponge. Each lies on a face of a crown and follows it in the wind.
// The last three materials below KEPT are the corners of the triangle they are cut from.
import type { Sink } from '../../deadwatch/ending/mesh'
import { FLOATS } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'

export const FLOCK = 47

export function flock(m: Sink, first: number) {
  const end = m.n
  for (let i = first * FLOATS; i < end; i += FLOATS * 3) {
    if (m.data[i + 9] !== STUFF.leaves) continue
    const at = (j: number) => (m.data[i + j]! + m.data[i + FLOATS + j]! + m.data[i + FLOATS * 2 + j]!) / 3
    const x = at(0), y = at(1), z = at(2)
    const dx = at(3), dy = at(4), dz = at(5)
    const size = Math.hypot(m.data[i]! - x, m.data[i + 1]! - y, m.data[i + 2]! - z)
    if (size < 0.085) continue
    const k = Math.min(size * 0.68, 0.39) * (0.9 + 0.2 * Math.sin(i))
    const t = 1 + 0.085 * Math.sin(i * 31)
    m.room(3)
    for (let j = 0; j < 3; j++) {
      m.corner(x + dx * 0.07, y + dy * 0.07, z + dz * 0.07, dx * k, dy * k, dz * k, [at(6) * t, at(7) * t, at(8) * t],
        FLOCK + j)
    }
  }
  return (m.n - end) / FLOATS
}

export const PUFF = `
  if(S>=${FLOCK}.&&S<50.){
    // Move a small disc out from the crown. All three corners carry the same normal and colour.
    vec2 u=S==${FLOCK}.?vec2(-1.74,-1.):S==${FLOCK + 1}.?vec2(1.74,-1.):vec2(0.,2.);
    vec3 face=p-eye;
    face/=max(.001,length(face));
    vec3 side=cross(face,vec3(0.,1.,0.));
    side/=max(.001,length(side));
    vec3 along_=side*u.x+cross(side,face)*u.y;
    float r=length(n);
    n=n/max(r,.001)+along_*.43-face*.08;
    E=u;
    H=vec2(0.);
    p+=along_*r*(1.-smoothstep(42.,67.,W))*step(lens.x,1.5);
    Q+=along_*r;
    S=${STUFF.leaves}.;
  }`

// The present mouse uses matt paint for his coat as well as his eyes. The new skin can ask for fur by name.
export const COAT = `
#ifdef HERO
  tuft=0.;
  if(gl_InstanceID>0){
    bool brown=length(C-vec3(.671,.322,.18))<.012;
    bool cream=length(C-vec3(1.,.875,.635))<.012;
    if(S!=${STUFF.fur}.&&!(S==0.&&(brown||cream))){
      P=p; N=n; gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    tuft=float(gl_InstanceID)/max(1.,layers);
    p+=n*tuft*(cream?.013:.024);
    p.y-=tuft*tuft*.009;
  }
#endif`

export const FUZZ = `
#ifdef HERO
  if(tuft>0.){
    vec3 root=(held*vec4(Q,1.)).xyz;
    vec3 q=root*232.+sin(root.zxy*63.)*1.57+sin(root.yzx*94.)*.9;
    vec3 cell=fract(floor(q)*vec3(.1031,.11369,.13787));
    cell+=dot(cell,cell.yzx+19.19);
    float fibre=fract((cell.x+cell.y)*cell.z);
    if(fibre<.61+tuft*.38) discard;
    c*=.84+fibre*.19+tuft*.12;
  }
#endif`
