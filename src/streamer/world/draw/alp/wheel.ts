export const WHEEL = `
uniform vec3 soleA,soleB,treadA,treadB,palmA,palmB;
uniform sampler2D paperLabel;
float took, lent_=1., wax_;
vec4 mid_, tiny_;

vec4 all3(vec3 q,vec3 d){
  vec3 a=d*d;
  a*=a;
  a/=max(dot(a,vec3(1.)),1e-4);
  return texture(pelt,q.yz,again.w)*a.x+texture(pelt,q.zx+.37,again.w)*a.y+texture(pelt,q.xy+.71,again.w)*a.z;
}

// The pad of a thumb has dulled the bloom. Its whorls show only across a light.
vec2 printAt(vec2 p,float fine){
  p.y+=.25*p.x+.08*p.x*p.x;
  p*=vec2(8.,6.);
  float d=length(p);
  vec2 whorl_=p+vec2(.18*sin(p.y*2.),.14*p.x*p.x);
  float whorl=sin(57.*length(whorl_)+4.*p.y+2.*sin(8.*p.x+3.*p.y));
  float pad=1.-smoothstep(.48,1.06,d);
  return vec2(pad,pad*whorl*fine);
}

void wheeled(vec3 n,vec3 m,vec3 V,float sun,float px){
  mat3 B=mat3(pose[0]);
  float r=length(Q.xy), side=abs(Q.z), face_=sign(Q.z);
  // Register the label with the peel in view. The back reads the same way round.
  vec2 facePos=mat2(.362,-.932,.932,.362)*Q.xy;
  vec2 paper=facePos*vec2(face_,-1.);
  vec2 uv=.5+paper/1.24;
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  float aa=clamp(.42*px,.0006,.035), fine=1.-smoothstep(.003,.012,px);
  vec4 big=all3(Q*.57,m), mid=all3(Q*2.3,m), tiny=all3(Q*9.7,m);
  mid_=mid;
  tiny_=tiny;
  vec3 round_=safe(vec3(-Q.y,Q.x,0.)), across=cross(round_,m);
  float tread=1.-smoothstep(.21,.425,side);
  float work=smoothstep(.3,.72,big.b*.63+mid.b*.37);
  float polish=tread*(.48+.52*work);
  float age_=sat(mien[1].x);
  float rub=tread*smoothstep(.68-.18*age_,.76-.18*age_,mid.b+.18*(tiny.b-.5));
  float scuff=rub*smoothstep(.52,.84,tiny.r)*fine;
  float mould=(1.-smoothstep(.002,.007+aa,abs(side-.39+.005*(mid.b-.5))))*fine;
  vec2 thumb=printAt(paper-vec2(-.55,.49),fine)+printAt(paper.yx-vec2(.31,.69),fine);
  thumb*=smoothstep(.62,.69,r)*smoothstep(.27,.54,.65*mid.b+.35*big.b);
  float dent=smoothstep(.66-.085*age_,.785-.09*age_,mid.b)*tread;
  vec2 beaten=vec2(dFdx(dent),dFdy(dent));
  float close_=1.-smoothstep(.006,.032,px);

  vec3 bump=(vec3(big.b,mid.b,big.a)-.5)*vec3(.125,.12,.035)+(tiny.rgb-.5)*.085*fine;
  bump+=across*(.047*thumb.y+.062*mould*face_)+round_*(scuff*.19+.026*thumb.y);
  vec3 dye=vec3(.236,.009,.012)*(1.+.27*(big.b-.5)+.12*(mid.b-.5)+.045*(tiny.b-.5));
  dye*=1.-.09*thumb.x-.14*mould+.039*thumb.y-.14*dent;
  dye+=vec3(.055,.016,.008)*rub+vec3(.16,.04,.012)*scuff;
  dye=mix(dye,vec3(.33,.245,.165),upon.y*tread*.34*smoothstep(.3,.65,mid.b+.2*tiny.b));
  float rough=mix(.39,.264,polish)+.13*thumb.x+.08*rub+.05*(mid.b-.5)+.09*upon.y;
  float mirror=.023, glint=.032;
  took=mix(.75*smoothstep(.62,.88,r),1.,tread);

  float edge=r-.62;
  float label_=1.-smoothstep(-aa,aa,edge);
  wax_=1.-label_;
  if(r<.69){
    vec3 pigments=textureGrad(paperLabel,uv,dx,dy).rgb;
    vec2 roll=paper*mat2(.8,.6,-.6,.8);
    float lip=smoothstep(.544,.62,roll.x)*exp(-sq(roll.y*10.));
    float crease=roll.x-.554+.17*roll.y+.005*(mid.b-.5);
    float fold=exp(-sq(crease*170.))*exp(-sq(roll.y*5.))*fine*label_;
    float nick=exp(-sq((roll.y+.482+.17*roll.x)*330.))*smoothstep(.02,.27,-roll.x)*fine*label_;
    float rim=exp(-sq((edge-.006)/(.006+aa)));
    vec3 print_=pigments*pigments*(.695+.084*(tiny.b-.5)+.058*(mid.a-.5));
    print_*=1.-.37*fold-.24*nick;
    print_+=vec3(.076,.054,.034)*lip;
    float shadow_=lip*exp(-sq((edge-.013)/(.01+aa)));
    dye=mix(dye,print_,label_)*(1.-.48*rim)*(1.-.78*shadow_);
    bump*=1.-.81*label_;
    bump+=safe(vec3(Q.xy,0.))*(.24*rim-.36*lip+.42*fold);
    bump+=vec3(.6*face_,.8,0.)*(.23*nick+.04*label_*(mid.b-.5));
    rough=mix(rough,.31,label_);
    mirror=mix(mirror,.008,label_);
    glint=mix(glint,.012,label_);
  }

  if(detail.w>.5){
    float grip=smoothstep(.52,.6,detail.x)*(1.-smoothstep(.82,.88,detail.x));
    float rib=exp(-sq(2.4*sin(28.*detail.x)))*grip;
    float liner=1.-smoothstep(-.61,-.38,detail.y);
    dye=mix(vec3(.42,.016,.022)*(1.+.55*rib),vec3(.78,.48,.18),liner);
    dye*=.69+.31*smoothstep(0.,.24,detail.x);
    wax_=1.-liner;
    bump=vec3(.27*rib,.015,.045*detail.z);
    rough=.32-.05*rib+.09*liner;
    took=0.;
  }else if(side<.17){
    // Distance to the pulled fifth, then to the two torn edges. Keep the cream at tread height.
    float a=atan(Q.x,-Q.y);
    float part=min(-a,a+1.2566+.082*(mid.b-.5)+.043*(tiny.b-.5)+.13*Q.z);
    float open_=smoothstep(-aa,aa,part);
    float rag=(mid.b-.5)*.037+(tiny.b-.5)*.024+.003*sin(97.*a+face_*19.);
    float seam=side-.074+open_*rag+.005*(big.b-.5);
    float pulled=1.-smoothstep(-aa,aa,max(seam,-part));
    float cut=abs(seam), channel=1.-smoothstep(.002,.011+aa,cut);
    float strip=1.-smoothstep(-aa,aa,seam);
    float rolled=exp(-sq((seam+.015)/(.007+aa)));
    float torn=exp(-sq((seam-.01)/(.009+aa)))*open_;
    float shade_=1.-.66*exp(-sq((a+.078)/.144))*strip;
    float hides=1.-.47*channel-.25*(1.-smoothstep(.0,.03,abs(part)));
    float wetEdge=exp(-sq((seam+.012)/(.005+aa)));
    float rise=sat(.016/aa);
    dye*=1.+strip*.23-.58*channel+.16*rolled;
    dye+=torn*vec3(.127,.026,.013);
    vec3 cream=vec3(.72,.575,.303)*(1.+.13*(mid.b-.5)+.03*(tiny.b-.5))*hides;
    dye=mix(dye,cream,pulled)*shade_;
    bump*=1.-.74*pulled;
    bump.z+=face_*(.44*rolled*(1.-pulled)-.35*channel+.52*torn+.13*wetEdge*pulled)*rise;
    wax_=1.-pulled;
    rough=mix(rough,.21+.04*mid.b,strip);
    mirror=mix(mirror,.041,strip);
    glint=mix(glint,.05,strip)+.05*wetEdge*pulled;
  }
  vec3 furrow=(dFdx(P)*beaten.x+dFdy(P)*beaten.y)*(.006*close_/max(px*px,1e-7));
  vec3 w=safe(n-B*(bump-m*dot(m,bump))+furrow);
  float fres=1.-sat(dot(w,V));
  rough*=1.-.3*upon.x;
  paints(dye,w,.14+.51*wax_,1.);
  float edgeLight=fres*fres*sat(.5+dot(w,key))*sat(.5-dot(V,key));
  also_=glow*vec3(.29,.006,.009)*edgeLight*wax_*sun;
  vec3 source=mix(lantern.xyz,wick_.xyz,smoothstep(0.,.1,wick_.w));
  float shine=pow(sat(dot(w,safe(V+source))),52.);
  also_+=lamp_*vec3(1.,.82,.68)*shine*mix(.025,.23,wax_)*(1.-.75*thumb.x);
  // A lantern stands in the wax as a small gold light.
  if(lamps_>0.) also_+=lampshine(w,-V,46.)*.12*wax_*(1.-.6*thumb.x);
  // In the shade it is the light that has gone through the cheese that one sees: under a blue sky it had been putty.
  also_+=dye*(1.-wax_)*(glow*.13+shade*.1)*vec3(1.15,.8,.34)*(1.-sun*sat(dot(w,key)));
  if(moonlight>0.){
    float arc=pow(sat(dot(w,safe(V+key))),32.);
    float band=sq(sat(w.y*.73+dot(w,key)*.61));
    also_+=moonlight*wax_*(glow*vec3(.48,.19,.16)*((.22+.26*sun)*arc+.16*band)+vec3(.048,.001,.002));
  }
  shows(reflect(-V,w),rough,mix(mirror,.32,pow(fres,4.))*(1.-.75*rough));
  flashes(w,rough,glint);
}

vec3 waxen(vec3 lit){
  vec3 dyed=lit.r*mix(vec3(1.,.046,.06),vec3(1.2,.016,.02),moonlight);
  return mix(lit,dyed,wax_*(.68+.32*moonlight));
}
vec3 dulled(vec3 world_){
  return mix(world_,bright(world_)*vec3(1.08,.91,.83),.74);
}
// Warm contact line under the foot taking the weight. w is the width of two pixels.
float round_(vec3 at,vec3 along,float wide,vec3 up,float w){
  vec3 v=P-at; float off=dot(v,up), l=max(length(along),.001);
  v-=up*off;
  // (As it lies on the cheese there. In front, where his foot points right into it, every distance had been nothing, and a mark like a hole lay on it under a paw half a wheel away.)
  vec3 x=safe(along-up*dot(along,up)), z=cross(x,up);
  // A sole: its heel narrow, its toes broad. A palm is round.
  float u=dot(v,x)/l, t=dot(v,z)/l, broad=wide>0.?.088+.05*smoothstep(-.2,.2,u):.095;
  float e=(length(vec2((u-.035*step(.001,wide))/(wide>0.?.25:.095),t/broad))-1.)*broad*l;
  // Dark from under it outwards: as a line round it it was a ring of its own wherever a foot stands on its toes.
  return (1.-smoothstep(.3*w,1.3*w,e))*(1.-smoothstep(wide>0.?.1:.16,wide>0.?.16:.24,abs(off)/l));
}
vec3 lined_(vec3 c,vec3 up,float w){
  float much=max(max(round_(soleA,treadA,1.,up,w),round_(soleB,treadB,1.,up,w)),
                 max(round_(palmA,treadA,0.,up,w),round_(palmB,treadB,0.,up,w)));
  return mix(c,c*vec3(.2,.12,.16),.85*much);
}
/** Under his feet it is dark. */
float shaded_under(){
  float d=min(distance(P,soleA),distance(P,soleB)), far=distance(P,.5*(soleA+soleB));
  return (1.-.6*exp(-sq(d*8.4)))*(1.-.26*exp(-sq(d*3.2)))*(1.-.18*exp(-sq(far*1.9)));
}
`
