import { DOOR, FLOOR } from '../../alp/places/yard/stone'

const float = (n: number) => (Number.isInteger(n) ? `${n}.` : `${n}`)

// The sun that comes into the cellar past the leaf of its door. Nobody asks a shadow for it: the gap between the leaf and the jamb is known (alp/places/yard/door.ts, `gapOf`), so the
// light in the air has the shape of that gap and no grain, and it grows broad as he leans the door open. Wants AIR, and is there for the alp only.

/** As high as it gets in, under the arch. */
const TOP = 35.9

export const SHAFT = `
// The free edge of the leaf (x, z), and whether he is in there at all.
#define gap well.xyz
/** Where the light comes from, as it gets lower and farther to one side with each metre into the room. */
vec2 slope_(){ return key.xy/max(key.z,.2); }
/** From where to where it is open, in the plane in which the wall ends inside. */
vec2 open_(vec2 k){ return vec2(max(${float(DOOR.from)},gap.x-(gap.y-${float(DOOR.in)})*k.x),${float(DOOR.to)}-${float(DOOR.out - DOOR.in)}*max(k.x,0.)); }
/** How much of it there is where a point would have come in, so many metres behind that plane: its sides are the softer the farther in. */
float let_(vec2 q, vec2 o, float in_){
  float f=.05+.07*(o.y-o.x)+.0093*in_;
  return smoothstep(o.x-f,o.x+f,q.x)*(1.-smoothstep(o.y-f,o.y+f,q.x))*(1.-smoothstep(${float(TOP)}-2.*f,${float(TOP)},q.y));
}
/** Whether one sees out past the leaf from there, that way: what is smooth has the bright gap in it. */
float out_(vec3 p, vec3 d){
  if(gap.z<=0.||p.z>${float(DOOR.out)}||d.z<.02) return 0.;
  vec2 k=d.xy/d.z;
  float tip=p.x+k.x*(gap.y-p.z), jamb=p.x+k.x*(${float(DOOR.out)}-p.z), high=p.y+k.y*(${float(DOOR.out)}-p.z), soft_=.1+.03*(${float(DOOR.out)}-p.z);
  return gap.z*smoothstep(-soft_,soft_,tip-gap.x)*smoothstep(-soft_,soft_,${float(DOOR.to)}-jamb)*(1.-smoothstep(${float(TOP)}-soft_,${float(TOP)}+1.+soft_,high))*smoothstep(20.,22.,high);
}
/**
 * What light the walls in there have from the door: the sky that stands in it, and from the floor what the sun throws back where it lies. Both come from low and from one side, so they graze every stone and go past its joints: in the same light from everywhere a wall is a sheet, however it is laid (two art directors, 2027-01-02).
 */
vec3 spills_(vec3 p, vec3 n){
  if(gap.z<=0.||p.z>${float(DOOR.out - 0.5)}) return vec3(0.);
  vec2 k=slope_();
  float wide_=max(${float(DOOR.to)}-max(gap.x,${float(DOOR.from)}),0.), mid=.5*(${float(DOOR.to)}+max(gap.x,${float(DOOR.from)}));
  vec3 d=vec3(mid,30.5,${float(DOOR.out)})-p, b=vec3(mid,${float(FLOOR)},0.)-p;
  // The strip of sun on the floor, where it is nearest.
  float t=clamp(${float(DOOR.in)}-p.z+3.,2.,46.);
  b.x-=k.x*t; b.z=${float(DOOR.in)}-t-p.z;
  float l2=dot(d,d), m2=dot(b,b);
  return gap.z*wide_*(shade*.9*max(dot(n,d)/sqrt(l2),0.)*9./(30.+l2)+glow*vec3(.5,.42,.32)*max(dot(n,b)/sqrt(m2),0.)*.75/(6.+sqrt(m2)));
}
/** How far inside one looks from, 0 to 1. */
float within_(){ return gap.z*(1.-smoothstep(${float(DOOR.in - 7)},${float(DOOR.in + 1)},eye.z)); }
`

/** What of it hangs in the air on the way of one look, as light: for the film. */
export const SHAFT_SEEN = `
vec3 shaft_(vec3 way, float far, float dither){
  float l=length(way), in_=${float(DOOR.in)}-eye.z;
  // Followed back to the door a straight look is a straight line.
  vec2 k=slope_(), o=open_(k), a=eye.xy+k*in_, d=way.xy-k*way.z;
  d=mix(d,vec2(1e-4),lessThan(abs(d),vec2(1e-4)));
  float s0=0., s1=far, wide=1.+.2*(o.y-o.x);
  if(way.z>0.) s1=min(s1,in_/way.z);
  float x0=(o.x-wide-a.x)/d.x, x1=(o.y+wide-a.x)/d.x, y=(${float(TOP)}-a.y)/d.y;
  s0=max(s0,min(x0,x1)); s1=min(s1,max(x0,x1));
  if(d.y>0.) s1=min(s1,y); else s0=max(s0,y);
  if(s1<=s0||in_<=0.) return vec3(0.);
  float sum=0., him_=length(foot.xyz+vec3(0.,2.5,0.)-eye);
  for(int i=0;i<12;i++){
    float s=mix(s0,s1,(float(i)+dither)/12.), b=in_-way.z*s;
    vec2 q=a+d*s;
    vec3 p=eye+way*s;
    // Threads in it, as the edges of the boards make them, and dust that goes slowly through.
    float thread=.72+.28*sin(q.x*9.+1.4*sin(q.y*1.3)+.6)*sin(q.y*2.9+1.8*sin(q.x*2.1));
    float dust=.8+.2*sin(dot(p,vec3(.37,.21,.29))+time*.23+1.6*sin(dot(p,vec3(-.13,.33,.17))-time*.11));
    // It hangs behind him and not before him: he stands out against it.
    // And it is thin where it comes in: thickest right beside the jamb it had been a grey slab that ended with the wall (an art director, 2027-01-01).
    sum+=let_(q,o,b)*thread*dust*exp(-max(b,0.)*.016)*smoothstep(-.5,11.,b)*mix(.22,1.,smoothstep(-1.,1.5,s*l-him_));
  }
  float much=1.-exp(-sum/12.*(s1-s0)*l*.045), facing=max(dot(way,key)/l,0.);
  return glow*much*(.1+.55*pow(facing,7.));
}
`
