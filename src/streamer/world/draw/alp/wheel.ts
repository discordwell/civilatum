import { WAXED } from './wax'

export const WHEEL = `
uniform vec3 soleA,soleB,treadA,treadB,palmA,palmB;
uniform sampler2D paperLabel;
float took, lent_=1.;
${WAXED}

vec4 all3(vec3 q,vec3 d,float blurs){
  vec3 a=d*d;
  a*=a;
  a/=max(dot(a,vec3(1.)),1e-4);
  blurs+=again.w;
  return texture(pelt,q.yz,blurs)*a.x+texture(pelt,q.zx+.37,blurs)*a.y+texture(pelt,q.xy+.71,blurs)*a.z;
}
vec4 all3(vec3 q,vec3 d){ return all3(q,d,0.); }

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
  blot_=big.b;
  tiny_=tiny;
  vec3 round_=safe(vec3(-Q.y,Q.x,0.)), across=cross(round_,m);
  float tread=1.-smoothstep(.21,.425,side);
  float work=smoothstep(.3,.72,big.b*.63+mid.b*.37);
  float polish=tread*(.48+.52*work);
  float age_=sat(mien[1].x);
  float rub=.7*tread*smoothstep(.56-.16*age_,.92-.16*age_,.6*mid.b+.5*big.b+.14*(tiny.b-.5));
  float scuff=rub*smoothstep(.52,.84,tiny.r)*fine;
  float mould=(1.-smoothstep(.002,.007+aa,abs(side-.39+.005*(mid.b-.5))))*fine;
  vec2 thumb=printAt(paper-vec2(-.55,.49),fine)+printAt(paper.yx-vec2(.31,.69),fine);
  thumb*=smoothstep(.62,.69,r)*smoothstep(.27,.54,.65*mid.b+.35*big.b);
  // (Broad and shallow, no two alike. Cut out of one tile with a sharp edge each had been the same worm, a dozen of them in rows.)
  float dent=smoothstep(.5-.07*age_,.86-.09*age_,.55*mid.b+.45*big.b+.25*(big.r-.5))*tread;

  vec3 bump=(vec3(big.b,mid.b,big.a)-.5)*vec3(.125,.12,.035)+(tiny.rgb-.5)*.05*fine;
  bump+=across*(.047*thumb.y+.062*mould*face_)+round_*(scuff*.19+.026*thumb.y);
  vec3 dye=vec3(.236,.009,.012)*(1.+.27*(big.b-.5)+.12*(mid.b-.5)+.045*(tiny.b-.5));
  dye*=1.-.09*thumb.x-.14*mould+.039*thumb.y-.14*dent;
  dye+=vec3(.055,.016,.008)*rub+vec3(.16,.04,.012)*scuff;
  dye=mix(dye,vec3(.33,.245,.165),upon.y*tread*.34*smoothstep(.3,.65,mid.b+.2*tiny.b));
  float rough=mix(.39,.264,polish)+.13*thumb.x+.08*rub+.05*(mid.b-.5)+.09*upon.y;
  float mirror=.023, glint=.032;
  // Where snow has lain on the tread the wax is wet: darker, and it shines.
  if(rimed.z>0.){
    float damp=roundAt(1,atan(Q.x,-Q.y))*(1.-smoothstep(.33,.45,side+.16*(mid.b-.5)))*smoothstep(-.12,.16,mid.b+.4*big.b-.55);
    dye*=1.-.36*damp;
    rough=mix(rough,.15,.75*damp);
    mirror+=.016*damp;
    glint+=.03*damp;
  }
  took=mix(.75*smoothstep(.62,.88,r),1.,tread);

  inSun_=sun*smoothstep(-.1,.45,dot(n,key))*(1.-moonlight);
  bend_=exp(-sq((atan(abs(m.z),length(m.xy))-.82)/.11));
  float edge=r-.62;
  float label_=(1.-smoothstep(-aa,aa,edge))*step(.3,side);
  wax_=1.-label_;
  paper_=label_;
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
    // Wax on both sides, and only at its root, where it has lain on the cheese, is its inside still buttery. (Yellow all the way it was a stick of wood; two art directors, 2027-01-02.)
    float inner=1.-smoothstep(-.61,-.38,detail.y), rib=exp(-sq(2.4*sin(19.*detail.x+2.*detail.z)))*smoothstep(.3,.5,detail.x), smear=inner*(1.-smoothstep(.1,.62,detail.x+.35*(mid.b-.5)+.16*abs(detail.z)));
    dye=mix(vec3(.3,.011,.014)*(1.+.3*rib),vec3(.37,.03,.028),inner);
    dye=mix(dye,vec3(.78,.5,.2),.8*smear)*(.69+.31*smoothstep(0.,.24,detail.x));
    // At its edge it is thin, and the light comes through.
    float thin=smoothstep(.72,.97,max(abs(detail.z),smoothstep(.86,1.,detail.x)));
    dye*=1.+.55*thin;
    wax_=1.-.8*smear;
    bump=vec3(.2*rib,.02*(mid.b-.5),.05*detail.z);
    rough=.33-.05*rib+.05*inner;
    took=0.;
  }else if(side<.2){
    // The pulled fifth: \`part\` is how far inside its two ends a point lies, \`seam\` how far outside its sides, \`rim_\` how far it is over the nearest edge of the wax. Torn and not sawn: long soft bites.
    float a=atan(Q.x,-Q.y);
    float part=min(-a,a+1.2566+.13*Q.z+.016*sin(Q.z*52.)+.02*(mid.b-.5));
    float open_=smoothstep(-aa,aa,part);
    // (No two bites alike, and not the same on both sides: as even as they were they had been piped on. A stranger, 2027-01-02.)
    float bites=(.008*sin(a*(9.+2.3*face_)+2.1*face_)+.006*sin(a*(23.-3.7*face_)+1.3*face_)+.003*sin(a*61.+face_))*(.9+.8*sin(a*5.3+1.9*face_))+.009*(mid.b-.5);
    float seam=side-.074-open_*(.013+bites)+.005*(big.b-.5);
    float rim_=max(seam,-part), gapes=smoothstep(-.035,0.,part);
    vec3 off=seam>-part?vec3(0.,0.,face_):round_*(a>-.6?1.:-1.);
    float strip=1.-smoothstep(-aa,aa,seam), channel=(1.-smoothstep(.002,.011+aa,abs(seam)))*(1.-gapes), rolled=exp(-sq((seam+.015)/(.007+aa)))*(1.-gapes), rise=sat(.016/aa);
    // Its edge has rolled over, as thick as a fingernail, and is dark cherry down the inside.
    float lip=gapes*(.85+.45*sin(a*7.3+3.1*face_))*exp(-sq((rim_-.012)/(.009+.5*aa))), wall=gapes*smoothstep(-.014-aa,-.008,rim_)*(1.-smoothstep(-.002,.004+aa,rim_)), pulled=open_*(1.-smoothstep(-aa,aa,rim_+.01));
    dye*=(1.+strip*.23-.58*channel+.16*rolled)*(1.-.66*exp(-sq((a+.078)/.144))*strip);
    dye=mix(dye*(1.+.22*lip),vec3(.075,.004,.004),.85*wall);
    bump*=1.-.74*pulled;
    bump.z+=face_*(.44*rolled-.35*channel)*rise;
    bump-=off*lip*clamp((rim_-.012)*95.,-1.1,1.1)*rise;
    wax_=1.-pulled;
    rough=mix(rough,.21+.04*mid.b,strip*wax_);
    mirror=mix(mirror,.041,strip*wax_);
    glint=mix(glint,.05,max(strip*wax_,lip));
    if(pulled>0.){
      // Young cheese: butter in the middle, paler where the wax has been, with a few small eyes; and the wax throws its shadow on it.
      vec2 at_=vec2(a,Q.z)*15., cell=floor(at_), dice=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1))))*43758.5453), eye_=at_-cell-.5-(dice-.5)*.62;
      float deep=-rim_-.01, large=.07+.16*dice.x*dice.x, hole=step(.58,dice.y)*(1.-smoothstep(large-.05,large+.04+20.*aa,length(eye_)))*fine;
      vec3 from=safe(key*B);
      float over=.024*clamp(dot(from,off)/max(dot(from,m),.25),0.,2.4), shadow_=sun*smoothstep(0.,.006,over)*(1.-smoothstep(.45*over,over+.004+aa,deep));
      vec3 cream=mix(vec3(.77,.63,.36),vec3(.8,.585,.25),smoothstep(.005,.05,deep+.03*(mid.b-.5)))*(1.+.1*(mid.b-.5)+.12*(tiny.b-.5)*fine);
      cream*=(1.-.62*shadow_)*(1.-.4*exp(-deep/.011))*(1.-.5*hole);
      // And so does the tab that stands over it.
      cream*=1.-.6*(1.-smoothstep(.25,.43,-a))*(1.-smoothstep(.05,.11,side));
      dye=mix(dye,cream,pulled);
      bump+=pulled*(hole*.5*(round_*eye_.x+vec3(0.,0.,eye_.y))/large-(tiny.rgb-.5)*.16*fine);
      rough=mix(rough,.34+.12*mid.b,pulled);
      mirror=mix(mirror,.03,pulled);
      glint=mix(glint,.03,pulled);
    }
  }
  vec3 w=safe(n-B*(bump-m*dot(m,bump)));
  float fres=1.-sat(dot(w,V));
  rough*=1.-.3*upon.x;
  paints(dye,w,.14+.51*wax_,1.);
  // (Paper is not yellow: whatever is, is amber in the shade, \`painted\`, and so the label had been.)
  leafy=.82;
  float edgeLight=fres*fres*sat(.5+dot(w,key))*sat(.5-dot(V,key));
  also_=glow*vec3(.29,.006,.009)*edgeLight*wax_*sun;
  vec3 source=mix(lantern.xyz,wick_.xyz,smoothstep(0.,.1,wick_.w));
  float shine=pow(sat(dot(w,safe(V+source))),52.);
  also_+=satin(w,safe(V*.8+source+vec3(0.,.55,0.)));
  // (Not by the moon: there it was two lilac patches, and the one line is all the sheen there is.)
  also_+=lamp_*vec3(1.,.82,.68)*shine*mix(.025,.23,wax_)*(1.-.75*thumb.x)*(1.-.85*moonlight*(1.-colours_));
  // A lantern stands in the wax as a small gold light.
  if(lamps_>0.) also_+=lampshine(w,-V,46.)*.12*wax_*(1.-.6*thumb.x);
  // And gold along its edge where it looks at one that stands behind it.
  also_+=CANDLE_*.42*wick_.w/(.35+wick_.w)*fres*fres*sat(.2+dot(w,wick_.xyz))*wax_;
  // In the shade it is the light that has gone through the cheese that one sees: under a blue sky it had been putty.
  also_+=dye*(1.-wax_)*(1.-paper_)*(bright(glow)*.11+bright(shade)*.1)*vec3(1.12,.94,.6)*(1.-sun*sat(dot(w,key)));
  if(moonlight>0.){
    float line=.8*moonline(w,V)*(.35+.65*sun);
    paint_*=1.-line;
    also_+=glow*vec3(.34,.35,.38)*line;
  }
  shows(reflect(-V,w),rough,mix(mirror,.32*(1.-.85*paper_),pow(fres,4.))*(1.-.75*rough));
  flashes(w,rough,glint*(1.-.9*moonlight));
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
