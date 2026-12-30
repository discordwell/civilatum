// Paint comes in as screen colours. The scene stores the root of linear light, up to 6.25.
// Alpha distinguishes scenery, flat paint, lamps and him. All four have a depth.
export const FILM = `
vec3 linear(vec3 c){ return c*c; }
#ifndef AS_OLD
#define AS_OLD 0
#endif
#ifdef FRAGMENT
float noise(vec2 q){ return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715)))); }
vec4 expose(vec3 c, float tag){
  vec3 rgb=sqrt(max(clamp(c,0.,6.25),vec3(0.)))*.4;
  if(AS_OLD==0&&(tag==0.||tag==3.)) rgb+=(noise(gl_FragCoord.xy)-.5)/1023.;
  return vec4(rgb,tag/3.);
}
#endif
vec3 unit(vec3 v){ return v/max(length(v),1e-6); }
`

export const SUN = `
${FILM}
uniform highp sampler2DShadow nearShade, wideShade, liveShade;
uniform highp sampler2D blockers;
uniform sampler2D returnLight, floors;
uniform highp sampler2D bed;
uniform vec4 covered;
const vec3 GREY3=vec3(.3,.59,.11);
float tap(highp sampler2DShadow map, vec3 uv, float texel){
  vec2 o=vec2(.68,-.68)*texel;
  return .25*(texture(map,uv+vec3(o,0.))+texture(map,uv-vec3(o,0.))+
              texture(map,uv+vec3(o.xx,0.))+texture(map,uv-vec3(o.xx,0.)));
}
#ifdef FRAGMENT
// A small search on the lamp side of the receiver. The shadow frustum is 180 metres deep.
float penumbra(vec3 uv, float texel){
  if(lens.x>1.5) return texture(nearShade,uv);
  if(lens.y<.5) return tap(nearShade,uv,texel);
  float nearest=0.;
  for(int i=0;i<4;i++){
    vec2 q=vec2((i&1)*2-1,(i&2)-1);
    nearest=max(nearest,uv.z-texture(blockers,uv.xy+q*texel*1.6).r);
  }
  float radius=.76+min(4.2,max(0.,nearest-.00065)*310.);
  if(radius<1.) return tap(nearShade,uv,texel*.84);
  float a=noise(gl_FragCoord.xy)*6.283185;
  vec2 q=vec2(cos(a),sin(a))*texel*radius;
  float sum=0.;
  for(int i=0;i<10;i++){
    sum+=texture(nearShade,uv+vec3(q*sqrt(max((float(i)+.5)*.1,0.)),0.));
    q=mat2(-.73737,.67549,-.67549,-.73737)*q;
  }
  return sum*.1;
}
#endif
float sunbeam(vec3 p, vec3 n){
  float slant=1.-max(dot(n,key),0.);
  float texel=1./float(textureSize(nearShade,0).x);
  vec3 a=(sunNear*vec4(p+n*42.*texel*(.32+1.12*slant),1.)).xyz;
  float inner=1.-smoothstep(.86,.985,max(max(abs(a.x),abs(a.y)),abs(a.z)));
  float sharp=1., wide=1.;
  if(inner>0.){
    vec3 q=vec3(a.xy,a.z-.00007)*.5+.5;
#ifdef FRAGMENT
    sharp=penumbra(q,texel);
#else
    sharp=texture(nearShade,q);
#endif
  }
  if(inner<1.){
    vec3 b=(sunFar*vec4(p+n*sizes.y*(.45+1.3*slant),1.)).xyz;
    float out_=smoothstep(.86,.99,max(max(abs(b.x),abs(b.y)),abs(b.z)));
    if(out_<1.){
      vec3 q=vec3(b.xy,b.z-.00016)*.5+.5;
      float far=lens.x<1.5?tap(wideShade,q,1./float(textureSize(wideShade,0).x)):texture(wideShade,q);
      wide=mix(min(far,texture(liveShade,q)),1.,out_);
    }
  }
  return mix(wide,sharp,inner);
}
vec3 sunshine(){
  return linear(glow)*vec3(.94,.923,.90)*(1.-.77*discNight.w)*(1.-.34*abs(lowRain.w));
}
vec3 bounce(vec3 p, vec3 n){
  vec2 uv=(p.xz-covered.xy+n.xz*.48)/max(covered.z,.01);
  if(lens.z<.5||max(abs(uv.x),abs(uv.y))>.96) return vec3(0.);
  vec2 g=(p.xz+lay.x)/lay.y;
  float high=p.y-textureLod(bed,(g+.5)/lay.z,0.).b;
  float close=1.-smoothstep(.4,4.,abs(high));
  vec4 prop=textureLod(returnLight,uv*.5+.5,3.25);
  vec3 soil=textureLod(floors,(g+.125)/(lay.z-.75),0.).rgb;
  vec3 tint=linear(mix(soil,prop.rgb/max(prop.a,.08),min(prop.a*1.5,1.)));
  float wall=.008+.2*max(0.,.58-n.y);
  return tint*wall*close*sunshine();
}
vec3 lightOf(vec3 c, vec3 p, vec3 n, float sun){
  float facing=dot(n,key);
#if AS_OLD
  vec3 light=mix(shade*(.83+.17*n.y),glow,smoothstep(-.24,.62,facing)*sun);
  return linear(c*light);
#elif AS_GREY
  vec3 light=mix(shade*(.83+.17*n.y),glow,smoothstep(-.24,.62,facing)*sun);
  return linear(c*light);
#else
  float l=.66*max(0.,facing)+.34*smoothstep(-.08,.42,facing);
  vec3 sky=linear(shade)*vec3(.32,.34,.32)*(.66+.34*n.y);
  vec3 room=linear(glow)*vec3(.056,.044,.039)*(.7-.3*n.y);
  vec3 diffuse=sky+room+bounce(p,n)+sunshine()*sun*l;
  return linear(c)*diffuse;
#endif
}
float contact(vec3 p){
  vec2 f=vec2(cos(tide.z),-sin(tide.z));
  vec2 r=(p.xz-foot.xz)/max(.1,lay.w);
  vec2 d=vec2(dot(f,r),dot(vec2(-f.y,f.x),r));
  float h=foot.y-p.y;
  float near_=smoothstep(-.21,-.012,h)*(1.-smoothstep(.28,1.3,h))*foot.w;
  float under=exp(-10.*d.x*d.x-3.4*d.y*d.y);
  return 1.-near_*(.27*exp(-2.1*dot(d,d))+.71*under);
}
`
