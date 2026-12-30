// The same resin in the sea and in the wave that runs up the sand.
export const SEA = `
// A mesh of moving light where the two refracted wave trains cross.
float net(vec2 p, float phase){
  vec3 a=blots(p*.28+phase*.026);
  vec3 b=blots(p.yx*.17-phase*.019+a.xy*.032);
  float line=abs(a.y+b.z-.98);
  return (1.-smoothstep(.0,.072,line))*(.34+.66*a.r);
}
vec3 sea(vec3 P, vec2 F, vec3 way, float far, float foam_, vec4 splash){
  float px=sizes.z*far/max(-way.y,.02);
  vec2 uv=((P.xz+lay.x)/lay.y+.5)/lay.z;
  vec2 off=abs(uv-.5);
  float floor_=texture(bed,uv).b;
  // Where the land ends the sea is deep, and gets there without a step.
  float deep=mix(P.y-floor_,30.,smoothstep(.46,.5,max(off.x,off.y)));
  vec2 at=P.xz-F*time*.45;
  vec3 swell=blots(at/23.+vec2(time*.015,0.));
  vec3 chop=blots(at.yx/8.-time*.017);
  float ripple=swell.g+chop.b-1.;
  vec2 tilt=(swell.rg-.5)*.18+(chop.gb-.5)*.094;
  vec2 wake=P.xz-foot.xz;
  float r=length(wake);
  float hits=1.-smoothstep(.28,1.3,abs(P.y-foot.y));
  float rings=sin(12.*r-time*5.8+ripple*1.7)*hits*(1.-smoothstep(1.,4.2,r));
  tilt+=wake/max(.1,r)*rings*.13;
  if(splash.w>0.){
    vec2 out_=P.xz-splash.xy;
    float d=length(out_), t=d-.45-3.4*splash.z;
    float crest=cos(t*9.)*(1.-smoothstep(.18,.91,abs(t)))*splash.w*(1.-smoothstep(.23,2.,splash.z));
    tilt+=out_/max(d,.01)*crest*.26;
    rings=max(rings,crest*1.7);
  }
  vec3 up=unit(vec3(tilt.x,1.,tilt.y));
  vec3 reflected=reflect(way,up);
  float slip=pow(max(1.-abs(dot(way,up)),0.),4.);
  float sun=sunbeam(P,vec3(0.,1.,0.));
  vec3 sky=linear(mix(low,top,smoothstep(-.02,.65,reflected.y)))*1.34;
  vec3 c;
#if AS_GREY
  c=linear(mix(vec3(.8,.84,.9),vec3(.66,.72,.82),gridline(P.xz,.012)*.6));
#elif AS_CARD
  c=linear(mix(vec3(.5,.7,.86),vec3(.4,.62,.82),smoothstep(-.02,.02,sin(P.z*1.7+ripple))));
#else
  // The advancing sheet is only a few centimetres thick, with a broken edge of foam.
  if(foam_>0.) deep=max(deep,.32-.21*foam_);
  float wet=max(deep+.07*ripple,0.);
  vec3 blue=mix(vec3(.024,.31,.60),top*.76,.29);
  vec3 pale=vec3(.028,.82,.78);
#if AS_STORM
  blue=top*.8+low*.08; pale=mix(top,low,.35);
#elif AS_SUNSET
  blue=mix(top,vec3(.3,.12,.42),.4); pale=mix(low,vec3(.93,.42,.5),.6);
#endif
  vec2 sand=P.xz-tilt*(.46+wet*.35)+way.xz*min(wet,2.)*.7;
  vec3 bottom=texture(floors,(sand+lay.x)/(2.*lay.x)).rgb;
  bottom=mix(vec3(1.,.88,.61),bottom,.36);
  float light=net(sand*.41,time)+net(sand*.64+2.,-time)*.54;
  bottom*=.94+blots(sand*.63).b*.12+light*.31*(1.-smoothstep(.09,.42,px));
  c=mix(linear(pale),linear(blue),smoothstep(.8,5.8,wet));
  vec3 through=exp(-wet*vec3(2.65,1.55,1.1));
  c=mix(c,linear(bottom),through);
  c*=mix(linear(shade),linear(glow)*vec3(.98,1.24,1.49),sun);
  c=mix(c,sky,.048+slip*.69);
  // Foam gathers in beads along the advancing edge, and tears as it retreats.
  float w=max(fwidth(deep),.008);
  float beat=sin(time*.92+swell.r*5.);
  float crest=deep-.085-.062*beat-.087*ripple;
  float foam=blots(at/3.4+tilt+time*.021).b;
  float hem=1.-smoothstep(.0,.063+w,crest+.092*(foam-.5));
  float line=abs(fract(.87*deep+time*.147+ripple*.17)-.5);
  float white=max(hem,(1.-smoothstep(.015,.053+w*.45,line))*(1.-smoothstep(.33,1.62,deep)));
  white*=smoothstep(.12,.66,foam+.21*chop.g)*(1.-smoothstep(.28,.9,w));
  if(foam_>0.) white=smoothstep(.22,.68,foam+ripple*.28)*(.13+.85*smoothstep(.68,.92,foam_));
  white=max(white,smoothstep(.69,.95,rings));
  float fast=length(F);
#if AS_OLD
  if(eye.y<P.y&&fast>.02){
    if(max(white,smoothstep(.62,.72,ripple))<.5) discard;
    return linear(mix(low,vec3(1.),.75));
  }
#endif
  c=mix(c,linear(mix(shade,glow,sun*.75+.25))*1.63,white);
  float spark=max(0.,dot(reflected,discNight.xyz));
  c+=sunshine()*sun*(.29*pow(max(spark,0.),18.)+2.6*pow(max(spark,0.),242.));
  float glitter=chop.b*.64+swell.b*.36;
  c+=sunshine()*smoothstep(.79,.93,glitter)*sun*(.11+slip*.84)*(1.-smoothstep(.2,.9,px));
#endif
  return c;
}`
