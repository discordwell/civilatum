import { GLITCH } from './glitcheye'

// The last pass over the picture: the sky, the ink line, the paper edge round him.
export const fullscreen = `
out vec2 uv;
void main(){
  vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=q;
  gl_Position=vec4(q*2.-1.,0.,1.);
}`

export const ink = `
in vec2 uv;
uniform sampler2D layer;
uniform highp sampler2D depth;
uniform vec2 size;
uniform float scroll,time,deep;
out vec4 color;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
${GLITCH}
float cloud(vec2 p) {
  p.x=mod(p.x,2.)-1.;
  float a=length((p-vec2(-.18,.025))*vec2(.66,1.))-.14;
  float b=length(p-vec2(.11,.053))-.214;
  float c=length(p-vec2(.32,.017))-.123;
  return max(-p.y-.07,min(a,min(b,c)));
}
vec3 sky(vec2 v){
  vec2 p=vec2(v.x*size.x/size.y,v.y);
  float h=smoothstep(.025,1.22,v.y);
  vec3 c=mix(vec3(1.,.949,.783),vec3(.243,.765,1.),h);
  p.x+=scroll*.014+time*.007;
  for(int i=0;i<2;i++){
    float f=float(i);
    vec2 q=p*vec2(1.09,1.23+f*.67)-vec2(.51,.69+f*.84);
    q.x+=f*(1.07+time*.015);
    float k=cloud(q);
    c=mix(c,mix(vec3(.81,.944,1.),vec3(1.,.998,.945),smoothstep(-.05,.055,q.y)),
      (1.-smoothstep(-.003,.002,k))*(.76+f*.24));
  }
  for(int i=0;i<2;i++){
    float f=float(i);
    float u=p.x*(6.+f*4.)+scroll*(.061+f*.064)-f*6.;
    float hill=.39-.19*f+sin(u)*.053+sin(u*1.51+.6)*.045+sin(u*.37)*.12;
    c=mix(c,mix(vec3(.45,.76,.86),vec3(.213,.658,.739),f),.58*(1.-smoothstep(hill-.005,hill,p.y)));
  }
  return c;
}
void main(){
  vec4 base=texture(layer,uv);
  float d=texture(depth,uv).r;
  vec2 up=turnedBack(uv);
  vec3 c=d>=1.?moonlit(sky(up),up):base.rgb;
  float edge=0.,outline=0.,paper=0.;
  vec2 px=vec2(max(1.15,size.y*.0023))/size;
  for(int i=0;i<8;i++){
    float a=float(i)*.785398;
    vec2 r=vec2(cos(a),sin(a))*px;
    float z=texture(depth,uv+r).r;
    float hero=texture(layer,uv+r*1.65).a;
    float mark=smoothstep(.16,.42,(d-z)*deep);
    edge=max(edge,mark);
    outline=max(outline,hero);
    paper=max(paper,texture(layer,uv+r*3.2).a);
  }
  if(base.a<.5) {
    c=mix(c,vec3(.21,.142,.21),edge*.35);
    c=mix(c,vec3(1.,.978,.845),smoothstep(.0,.6,paper));
    c=mix(c,vec3(.16,.08,.13),smoothstep(.0,.65,outline));
  }else c=mix(c,vec3(.205,.08,.10),edge*.74);
  c=within(c,uv,base.a);
  float grain=(hash(gl_FragCoord.xy)-.5)*.022;
  color=vec4(c+grain,1.);
}`
