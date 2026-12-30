import { NEAR } from './eye'
import { AIR } from './light'
import { names } from './sculpt'

export const vary = `
PORT vec3 P,N,Q,D;
PORT vec4 detail;
PORT float fluff;
flat PORT int K;
flat PORT vec4 face, colour, extra;
`

export const FIT = `
${AIR}
${names}
uniform int down;
uniform float behind; // drawn as if he stood so many metres nearer: for what one sees of him through things
uniform mat4 vp, pose[40];
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
layout(location=3) in vec4 data;
#define PORT out
${vary}
vec4 act(int i){mat4 f=pose[i];return vec4(f[0].w,f[1].w,f[2].w,f[3].w);}
float sq(float x){return x*x;}
// The paper press can turn a frame inside out. Keep the hat, strap and ears
// together even halfway through, where one of its dimensions disappears.
mat3 cofactors(mat3 f){
  return mat3(cross(f[1],f[2]),cross(f[2],f[0]),cross(f[0],f[1]));
}
vec3 relative(mat4 f,vec3 point_){
  mat3 c=cofactors(mat3(f));
  float det=dot(f[0].xyz,c[0]);
  return transpose(c)*(point_-f[3].xyz)*sign(det)/max(.000001,abs(det));
}
// Follow the curve of the cream muzzle as the corners lift.
float muzzle(float y,float z){
  float a=abs(z);
  float x=.626*sqrt(max(0.,1.-sq((y+.045)/.536)-sq(z/.686)));
  x+=.224*exp(-sq((y+.2)/.212)-sq(z/.263));
  x+=.081*exp(-sq((y+.32)/.162)-sq(z/.356));
  x+=.105*exp(-sq((y+.227)/.146)-sq((a-.356)/.15));
  return x;
}
// The chin is one piece of felt. Let it hinge below the lip instead of stretching like rubber.
float jawWeight(vec3 q,float gape){
  return gape*smoothstep(-.235,-.62,q.y)*smoothstep(.16,.31,q.x);
}
void jaw(inout vec3 q,inout vec3 n,float gape){
  float w=jawWeight(q,gape);
  float a=-.5*w;
  vec2 d=q.xy-vec2(.05,-.18), c=vec2(cos(a),sin(a));
  q.xy=vec2(c.x*d.x-c.y*d.y,c.y*d.x+c.x*d.y)+vec2(.05,-.18);
  vec2 v=n.xy;
  n.xy=vec2(c.x*v.x-c.y*v.y,c.y*v.x+c.x*v.y);
}
void smile(inout vec3 q,inout vec3 n){
  float gape=clamp(face.z,0.,1.), grin=face.w;
  bool grit=face.z<-.5&&face.z>-1.5, whistle=face.z< -1.5;
  float bite=act(3).w;
  if(grit) gape=.37;
  if(whistle) gape=.45;
  float w=.185+grin*.045-.052*face.y+gape*.028;
  if(whistle) w=.057;
  float h=.002+.116*gape;
  vec2 uv=q.zy;
  float front=.011;
  if(K==Thread) detail.z=bite;
  if(K==Thread){
    uv=vec2(cos(data.y*6.2831853),sin(data.y*6.2831853));
    front=.014;
  }
  if(K==Tooth){
    q=vec3(q.x*.021,q.y*.046-.042,q.z*.046+.032);
    uv=vec2(0.,1.);
    front=.036;
  }
  if(K==Tongue){
    // It lies in the bowl behind the lower lip.
    q=vec3(q.x*.09-.1,q.y*h*.3,q.z*w*.7);
    uv=vec2(0.,-.6);
    front=0.;
  }
  float z=uv.x*w;
  float y=-.297-.066*gape+h*uv.y+(.092*grin+.014)*uv.x*uv.x+.008*uv.x;
  vec3 v=vec3(muzzle(y,z)+front,y,z);
  if(K==Mouth) v.x+=point.x;
  if(K==Mouth||K==Thread) jaw(v,n,gape);
  if(K==Mouth) q=v;
  else if(K==Thread) q=v+normal*(.012+.0015*sin(data.y*106.81));
  else q=v+vec3(q.x+.43*q.y,q.y,q.z);
  if(K==Tooth) q.y+=.008;
  if(K==Tongue) q=mix(vec3(.48,-.3,0.),q,smoothstep(.22,.53,gape));
  if(K==Tongue) jaw(q,n,gape);
  if((whistle||grit)&&K!=Thread&&K!=Mouth) q=vec3(.44,-.24,0.);
  if(bite>0.){
    vec3 center=vec3(.914+bite*.14,-.34-bite*.39,0.);
    vec3 bowl=vec3(-.105*dot(uv,uv),.641*uv.y,.632*uv.x);
    if(K==Tongue) bowl+=point*vec3(.041,.105,.34)+vec3(.043,-.113,0.);
    if(K==Tooth) bowl+=vec3(.041,.0,.016)+point*vec3(.044,.097,.097);
    if(K==Thread) bowl+=normal*.046;
    q=mix(q,center+bowl,bite);
  }
}
void main(){
  int b=int(part.x);
  K=int(part.y);
  vec3 q=point,n=normal;
  mat4 f=pose[b];
  detail=data;
  face=act(0); colour=act(1); extra=act(2);
  float tick=extra.z;
  if(K==Coat||b==4&&(K==Patch||K==Stitch)){
    float coil=act(4).x, swing=act(3).y;
    q.y*=1.-.22*coil+swing;
    q.xz*=1.+.135*coil-.57*swing;
  }
  if(K==Collar){
    float w=clamp(data.y,0.,1.);
    mat4 head=pose[0], chest=pose[4];
    for(int i=0;i<4;i++) f[i]=mix(head[i],chest[i],w);
    f[3].xyz+=mix(head[1].xyz,chest[1].xyz,w)*(.04*sin(3.14159265*w));
  }
  if(K==Finger){
    vec4 palm=act(b);
    float v=data.y, i=data.x;
    float pointing=palm.z*max(0.,1.-abs(i+palm.x));
    float grip=mix(palm.y,0.,pointing);
    float bend=.12+2.98*max(0.,grip);
    float reach=.176-.03*abs(i)+pointing*.065;
    float a=palm.w>1.5?(v+.83*v*(1.-v))*(bend+.67):v*bend;
    float y=q.y;
    q.x=.046+sin(a)*reach/bend+y*sin(a);
    q.y=.021+(cos(a)-1.)*reach/bend+y*cos(a);
    if(palm.w>.5){
      // A steering wheel is thicker than the stick of a sign.
      float radius=palm.w>1.5?.07:.15;
      q.x=.076+(radius+y)*sin(a);
      q.y=-radius+(radius+y)*cos(a);
    }
    q.z+=i*(.08+v*.02-v*.19*min(grip,0.));
    n.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xy;
  }
  if(K==Paw||K==Finger) detail.w=act(3).z;
  if(b>=9){
    int j=min(int(data.x),b==21?17:1);
    f=pose[b+j];
    float t=data.x-float(j);
    mat4 g=pose[b+j+1];
    float span=length(g[3].xyz-f[3].xyz);
    vec3 left=f[3].xyz, right=g[3].xyz;
    vec3 m=span*f[0].xyz/max(.0001,length(f[0].xyz));
    vec3 end_=span*g[0].xyz/max(.0001,length(g[0].xyz));
    f+=(g-f)*t;
    f[3].xyz+=t*(1.-t)*((1.-t)*(m-right+left)-t*(end_-right+left));
    if(b<21){
      float mid=.5-abs(data.x-1.)*.5;
      f[3].xyz=mix(f[3].xyz,(pose[b][3].xyz+pose[b+2][3].xyz)*.5,mid*mid*.77);
    }
  }
  if(b==0){
    if(K==Face){
      // Where the skin was before the jaw swung: the opening is cut by that (felt.ts).
      detail.yz=q.yz;
      jaw(q,n,clamp(face.z,0.,1.));
      float puff=colour.x*exp(-sq((q.y+.238)*4.6)-sq((abs(q.z)-.433)*4.8));
      q.z*=1.+.211*puff;
      q.x+=.107*puff*smoothstep(.16,.56,q.x);
      q.y+=.034*puff;
    }else if(K==Glass){
      vec3 axis=vec3(.807,0.,.59*sign(q.z));
      vec3 o=vec3(.508,.004,.367*sign(q.z));
      q+=axis*(-.037+.024*face.y-.047*face.x);
      q+=.11*face.y*(q-o);
    }else if(K==Tape){
      float up=smoothstep(.13,.32,q.y);
      vec3 pin=vec3(.223+(data.x-.5)*.088,.062,sign(q.z)*.681);
      q=mix(q,relative(f,(pose[1]*vec4(pin,1.)).xyz),up);
    }else if(K==Brow){
      float lift=.034*face.y-.054*face.x+.013*sin(tick*.082+sign(q.z));
      lift+=(act(3).x+face.y)*(.5-data.y)*.084;
      q.y+=lift;
      q.x-=lift*.55;
    }else if(K==Nose) q.y+=.009*sin(tick*.73)*smoothstep(-.2,.65,cos(tick*.107));
    else if(K==Whisker){
      q.y+=data.y*data.y*(.032*sin(tick*.22+q.z*3.)+extra.w);
      q.x+=colour.x*.047;
      q.z*=1.+colour.x*.076;
    }else if(K==Thread||K==Tooth||K==Tongue||K==Mouth) smile(q,n);
  }
  if(b==0&&K!=Wax&&K!=Cheese&&K!=Crumb&&extra.x>1.5&&K!=Glass){
    q.x=min(q.x,.511);
    q.z=clamp(q.z,-.554,.554);
    if(K==Whisker||K==Nose||K==Mouth||K==Tongue||K==Tooth||K==Thread) q=vec3(0.);
  }
  if((b==1||K==Tape)&&extra.x>.5) q*=0.;
  if(K==Ear||K==Stitch){
    float inside=sign(float(b)-2.5)*q.z;
    q.y-=.163*smoothstep(.084,.416,-inside);
    // The soft ear folds round the hard shell. Leave the root under the brim.
    if(extra.x<.5){
      mat4 lid=pose[1];
      vec3 v=relative(lid,(f*vec4(q,1.)).xyz);
      float reach=sqrt(max(0.,.524-sq(v.x)-sq(max(0.,v.y)*1.17)));
      float push=reach-abs(v.z)+.32*q.x;
      push=.5*(push+sqrt(max(0.,push*push+.004)))*smoothstep(-.185,-.038,v.y);
      f[3].xyz+=(lid[2].xyz*sign(v.z)+lid[0].xyz*.26)*push;
    }
  }
  if(b==1) q.z*=1.-.11*smoothstep(.036,.26,-q.x+.057);
  Q=q; D=n;
  if(b>=9) Q.x+=data.x*(b==21?.117:.34);
  fluff=0.;
  if(down!=0){
    float t=float(gl_VertexID/2)*.5;
    float s=float(gl_VertexID%2)*2.-1.;
    float a=data.z*6.2831853;
    float hair=(K==Brow||K==Paw||K==Finger||K==Cord?.51:1.);
    float length_=(.014+.026*data.w*data.w)*hair;
    vec3 dir=vec3(cos(a),sin(a),sin(4.*a));
    vec3 tangent=dir-n*dot(n,dir);
    q+=length_*(n*(t-.19)+tangent*t*(.46+t));
    vec3 v=transpose(mat3(f))*(eye-f[3].xyz);
    vec3 side=cross(v,n+tangent);
    // Pressed flat one of his three axes is next to nothing, and it may be this one.
    float pixel=sizes.z*length(v)/max(.00001,max(dot(f[0].xyz,f[0].xyz),max(dot(f[1].xyz,f[1].xyz),dot(f[2].xyz,f[2].xyz))));
    q+=side/max(length(side),.00001)*s*max(.001,pixel*.53)*(1.-.86*t);
    fluff=(.73-.39*t)*(.69+.31*data.z);
    if(b>=abs(down)||(down<0&&b<2)) q=vec3(0.);
  }
  P=(f*vec4(q,1.)).xyz;
  mat3 c=cofactors(mat3(f));
  float det=dot(f[0].xyz,c[0]);
  N=c*n;
  // When printed on the ground he keeps the shading he had standing up.
  float span2=max(dot(f[0].xyz,f[0].xyz),max(dot(f[1].xyz,f[1].xyz),dot(f[2].xyz,f[2].xyz)));
  if(det<0.) N=-N;
  if(det*det<.15*span2*span2*span2) N+=mat3(f)*n*sqrt(max(0.,span2));
  if(K==Wool){
    // Comb the wool out from the chest into the sleeves and the haunches.
    mat4 chest=pose[4];
    vec3 delta=P-chest[3].xyz;
    float width=max(.0001,length(chest[2].xyz));
    float blend=1.-smoothstep(.44,.63,length(delta)/width);
    detail.z=blend;
    detail.w=dot(delta,chest[1].xyz)/max(.00001,width*width);
    N=mix(N,delta*width*2.15,blend*.89);
  }
  gl_Position=vp*vec4(P,1.);
  if(behind>0.) gl_Position.z=gl_Position.w*(1.-2.*${NEAR}/max(gl_Position.w-behind,.3));
}`
