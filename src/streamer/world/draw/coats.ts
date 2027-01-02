// What the great ones of the alp have on (alp/folk/): hair, fur, feathers, down, bare wet skin, horn, and eyes that mirror whoever stands before them. Branches of the program for
// everybody who has been made in the workshop (toys.ts), and only in the alp's: the island's knows nothing of them.
//
// What grows on a skin is planted there, leaf by leaf (cast/craft/plant.ts). There W says where on its own leaf a point is: x from side to side, -1 to 1, y from root to tip, 0 to 1, z which one
// of all of them it is; and in place of a seam stands half its width in metres. On the skin below stands 8.5 (COATED), and it is dark there; 9, and nothing grows on it from so far away.
// `worn` is: hide, coat: how long and tousled, 0 to 1 · feather: how wide the seam of its second paint is, 0 to 1; less than nothing: black that shimmers green and violet ·
// flesh: how wet, 0 to 1 · hoof: how far on the way from its first paint to its second · eyeball: 0 a round pupil, 1 a level one, 2 an upright one.

/** Before \`main\`, after what the odd ones brought (oddstuff.ts). */
export const COATS = `
#if AS_ALP
vec3 along_;      // the way a hair runs here, in the world; nothing where there is none
float combed_=0.; // how much light runs over it
vec2 fwidth_=vec2(0.);
float thin_=0.;   // how much of the sun comes through from behind
// Fine and coarse fibres are sampled in the same direction. Blending two fixed angles keeps the roots
// still as the comb turns around a cowlick. Rotating the UVs continuously makes rings there.
uniform sampler2D bristles;
vec3 fibresAt(vec2 p,vec2 along,float px){
  float angle=atan(along.y,along.x+1e-6)*3.8197186, i=floor(angle);
  float t=smoothstep(.05,.95,angle-i);
  float lod=clamp(log2(max(105.*px,1.)),0.,8.);
  vec3 pile=vec3(0.);
  for(int k=0;k<2;k++){
    float a=(i+float(k))*.2617994;
    vec2 d=vec2(cos(a),sin(a));
    vec2 uv=vec2(dot(p,vec2(-d.y,d.x)),dot(p,d));
    vec2 offset=vec2(.29,.51)*mod(i+float(k),24.);
    vec2 fine_=textureLod(bristles,uv*vec2(.32,.59)+offset,lod).rg;
    vec2 coarse=textureLod(bristles,uv*vec2(.077,.132)+offset,max(lod-2.06,0.)).rg;
    pile+=vec3(fine_.x,coarse.x,mix(fine_.y,coarse.y,.58))*(k==0?1.-t:t);
  }
  return pile-vec3(.38,.38,.44);
}
// In the folds two projections meet. Give each only the part of the light its side sees.
vec3 brushedHide(vec3 p,vec3 normal_,vec3 comb_,float px){
  vec3 a=abs(normal_), w=comb_-normal_*dot(normal_,comb_);
  a*=a; a*=a; a*=a;
  vec3 sum=vec3(0.);
  if(a.x>.004) sum+=a.x*fibresAt(p.zy,w.zy,px);
  if(a.y>.004) sum+=a.y*fibresAt(p.xz,w.xz,px);
  if(a.z>.004) sum+=a.z*fibresAt(p.xy,w.xy,px);
  return sum/max(a.x+a.y+a.z,.001);
}
/** Hairs on a skin that lie along w: the wool, drawn out that way. So that nothing is torn where the way turns there are twenty-four ways, and each hair lies between two of them. k: how fine. About 0, from -1 to 1. */
float strand(vec3 q, vec3 m, vec3 w, float k, float px){
  vec3 a=abs(m);
  vec2 p, d;
  if(a.y>=a.x&&a.y>=a.z){ p=q.xz; d=w.xz; } else if(a.x>a.z){ p=q.zy; d=w.zy; } else { p=q.xy; d=w.xy; }
  float lod=clamp(log2(max(px*256.*k,1.)),0.,7.), s=atan(d.y,d.x+1e-6)*3.8197186, one=floor(s), f=smoothstep(.2,.8,s-one), sum=0.;
  for(int i=0;i<2;i++){
    float t=(one+float(i))*.2617994, c_=cos(t), s_=sin(t);
    vec2 u=vec2((p.x*c_+p.y*s_)*.085,p.y*c_-p.x*s_)*k+vec2(.37,.61)*mod(one+float(i),24.);
    sum+=textureLod(yarn,u,lod).r*(i==0?1.-f:f);
  }
  return (sum-.505)*2.3;
}
/** A ball, or an egg along three axes, met by a ray from o: how far, or -1. n_ is which way it looks there. */
float egged(vec3 o, vec3 d, vec3 at_, vec3 r, inout vec3 n_){
  vec3 p=(o-at_)/r, q=d/r;
  float a=dot(q,q), b=dot(p,q), k=b*b-a*(dot(p,p)-1.);
  if(k<0.) return -1.;
  float t=(-b-sqrt(k))/a;
  if(t<.01) return -1.;
  vec3 m=(p+q*t)/r;
  n_=m/max(length(m),1e-5);
  return t;
}
/** He in an eye: his wheel, his belly, his face, two ears and the helmet, no more than one makes out in there. a: whether he is there at all. */
vec4 himIn(vec3 o, vec3 d){
  // He is in it nearer than he is, and stands on the line of its mountains, or he would be a dot on the lower lid and his wheel behind it.
  vec3 off_=foot.xyz+vec3(0.,2.3,0.)-o;
  float far_=length(off_);
  off_.y=.42*length(off_.xz);
  off_*=min(far_,2.6+.22*max(far_-2.6,0.))/max(length(off_),.01);
  vec3 at_=o+off_-vec3(0.,2.3,0.), hub=at_+vec3(0.,1.3,0.), f=vec3(cos(tide.z),0.,-sin(tide.z)), s=vec3(-f.z,0.,f.x), n_=vec3(0.,1.,0.), m=n_, c=vec3(0.);
  // Nobody looks for him where he cannot be.
  vec3 to=at_+vec3(0.,2.3,0.)-o;
  float along=dot(to,d);
  if(along<0.||length(to-d*along)>3.4) return vec4(0.);
  float best=1e4, t;
  t=egged(o,d,hub,vec3(1.3)-.8*abs(s),m);
  if(t>0.&&t<best){ best=t; n_=m; vec3 q=o+d*t-hub; float out_=length(q-s*dot(q,s));
    // His cheese in its red wax, with the label on its side (alp/wheel.ts, label.ts).
    c=mix(mix(vec3(1.,.52,.04),vec3(.96,.86,.62),smoothstep(.52,.6,out_)),vec3(.36,.016,.018),smoothstep(.98,1.06,out_)); }
  t=egged(o,d,at_+vec3(0.,3.,0.),vec3(.5,.62,.5),m);
  if(t>0.&&t<best){ best=t; n_=m; c=mix(vec3(.42,.2,.08),vec3(.9,.78,.6),smoothstep(.2,.7,dot(m,f))); }
  t=egged(o,d,at_+vec3(0.,3.8,0.)+f*.1,vec3(.7,.6,.7),m);
  if(t>0.&&t<best){ best=t; n_=m; c=mix(vec3(.42,.2,.08),vec3(.9,.78,.6),smoothstep(.35,.75,dot(m,f)-m.y*.3)); }
  for(int i=0;i<2;i++){
    float k=float(i)*2.-1.;
    t=egged(o,d,at_+vec3(0.,4.2,0.)+s*.84*k-f*.1,vec3(.46,.5,.46)-.33*abs(f),m);
    if(t>0.&&t<best){ best=t; n_=m; c=mix(vec3(.36,.16,.06),vec3(.86,.36,.28),smoothstep(-.2,.4,dot(m,f))); }
  }
  t=egged(o,d,at_+vec3(0.,4.2,0.)+f*.05,vec3(.72,.46,.72),m);
  if(t>0.&&t<best){ best=t; n_=m; c=vec3(.95,.62,.05); }
  if(best>9e3) return vec4(0.);
  return vec4(c*(glow*max(dot(n_,key),0.)+shade*(.7+.3*n_.y))*vec3(1.35,1.1,.82),1.);
}
#endif
`

/** Right before the long `if`: which way a hair runs here, asked before anything branches (Windows works out every branch of what asks later). On a leaf it runs to the tip; on the skin W says so itself, as he was made. */
export const COMBS = `
#if AS_ALP
  if(K>=Hide){
    along_=slope(dFdx(W.y),dFdy(W.y));
    if(marks_.y>8.&&K==Hide&&marks_.w<-.5){
      along_=napWay_-n*dot(napWay_,n);
    }else if(marks_.y>8.){
      vec3 w_=W-M*dot(W,M);
      float a_=dot(dQx,dQx), b_=dot(dQx,dQy), d_=dot(dQy,dQy), k_=a_*d_-b_*b_, u_=dot(w_,dQx), v_=dot(w_,dQy);
      along_=abs(k_)<1e-20?vec3(0.):(dFdx(P)*(u_*d_-v_*b_)+dFdy(P)*(v_*a_-u_*b_))/k_;
    }
    float far_=length(along_);
    along_=far_>1e-6?along_/far_:vec3(0.);
    fwidth_=fwidth(W.xy);
  }
#endif
`

/** Its names are those of stuffs.ts. */
export const COAT_STUFFS = `
#if AS_ALP
  }else if(K==Hide||K==Coat){
    // Hair that lies close: strands on the skin, all of them the way they are combed, and locks that stand out of it a little, of the same colour where they come out, so that only the light finds them.
    bool furry=K==Coat, leaf=marks_.y<8.;
    float lies=tuft.r-.5+.6*(tuft.b-.5);
    soft=furry?.7:.45; napped=furry?1.:.5; tight=9.;
    if(worn<-.5){
      // The skin is the dense undercoat. Only the longer hairs break its outline. Their points are
      // actual geometry so coverage never has to stipple a fading ribbon over a white blaze.
      // Hide goes from -1 (dry) to -2 (wet), with finer hair at -.75 on his lids.
      // On Coat, -3 is forelock, -4 lashes.
      float wet=furry?0.:sat(-1.-worn), up=leaf?W.y:0.;
      bool lid_=worn>-.9;
      // In diffuse light the fine hairs borrow colour from one another. Keep the broad
      // changes of direction that describe the whorl even on the side facing away from the sun.
      float detail_=marks_.z<6.?mix(.69,1.,smoothstep(-.24,.42,dot(n,key))):1.;
      float tone, split, grain;
      if(leaf){
        float own=W.z;
        tone=mix(.55,floor(own*5.)*.25,furry?.86:.58*detail_)+.15*up;
        split=own-.5;
        grain=(own-.5)*.36;
        n=normalize(n+cross(n,along_)*(.24*split+.08*W.x));
        thin_=mix(.28,.82,up);
      }else{
        vec3 pile=brushedHide(Q,normalize(M),W,px);
        grain=(1.85*pile.x+.85*pile.y)*detail_+.62*pile.z;
        vec3 comb_=W/max(length(W),.001);
        tone=sat(.43+grain+(.23+.15*smoothstep(.015,.08,px))*comb_.y-.14*comb_.x);
        split=pile.x+.45*pile.y;
        n=normalize(n+cross(n,along_)*(.89*pile.x+.47*pile.y+.24*pile.z)*detail_);
        thin_=.25;
      }
      // The fine hairs need dark roots to read against the light on the round of the upper lid.
      if(lid_) tone=leaf?.07+.72*floor(W.z*5.)*.25+.19*up:sat(.29+1.32*grain);
      vec3 red=lin(mix(vec3(94.,42.,24.),vec3(181.,98.,58.),tone)/255.);
      float edge_=.085+.16*smoothstep(.02,.15,px);
      float white=1.-smoothstep(-edge_,edge_,patch_+(.51-.22*wet)*split+.05*grain);
      c=mix(red,lb_*(.84+clamp(grain*.95,-.45,.58)),white);
      if(furry) c=worn<-3.5?la_*.52:red*(.49+.49*up);
      c*=(1.+.2*lies)*(1.-wet*.22);
      // The edge of the leather keeps the sun off the roots.
      float pressed=1.-smoothstep(.025,.52,marks_.z-4.);
      open*=1.-.55*pressed;
      c*=1.-.42*pressed;
      tight=60.; shine=.24*wet; mirror_=.13*wet;
      combed_=(worn<-3.5?.04:lid_?.16:.46+.3*wet)*(.91+grain*.68)*(1.-.82*pressed);
    }else if(leaf){
      float h=hash(vec2(floor(W.z*977.),3.)), many=furry?11.:8., s=(W.x+.09*sin(W.x*7.+h*40.)+.05*sin(W.x*17.+h*90.))*many+h*41., one=floor(s), f=fract(s)-.5, g=hash(vec2(one,floor(h*313.)));
      float seen=1.-smoothstep(.3,.9,px*many/max(marks_.y,.001)), up=W.y;
      // It is a wisp of so many hairs, each as thin at its end as a hair is, none as long as the next, and between them one sees what lies below.
      float end_=.52+.48*g, thin2=(.3+.24*fract(g*7.3))*(1.-pow(sat((up-.1)/max(end_-.1,.05)),1.7)), away_=abs(f+.12*(g-.5))-thin2;
      cover=up>end_?mix(.45,0.,seen):mix(1.-.6*up,1.-smoothstep(-.06,.06,away_),seen);
      c*=mix(1.,(.74+.52*g)*(1.08-.9*f*f),seen*smoothstep(0.,.25,up));
      c*=mix(1.,furry?.9+.2*h:.95+.1*h,smoothstep(0.,.4,up));
      c*=mix(vec3(1.),vec3(1.1,1.08,1.03),smoothstep(.4,1.,up)*(furry?.9:.6));
      vec3 side_=cross(n,along_);
      n=normalize(n+side_*(f*.5*seen+(h-.5)*(furry?.14:.07))+along_*(hash(vec2(h*17.,5.))-.5)*(furry?.12:.06));
      open*=mix(.9,1.,smoothstep(0.,.5,up));
      combed_=(furry?.34:.42)*(.6+.6*g*seen);
      thin_=(furry?.9:.5)*smoothstep(.2,1.,up);
    }else{
      vec3 w_=W/max(length(W),1e-4);
      float a_=strand(Q,M,w_,furry?.42:.3,px), b_=strand(Q+3.7,M,w_,1.15,px), d_=strand(Q+9.1,M,w_,.085,px);
      c*=1.+.34*a_+.3*b_+.2*d_;
      c=mix(c,c*vec3(1.12,.98,.8),sat(.5*d_));
      // The light catches one side of each.
      n=normalize(n+cross(n,along_)*(.2*a_+.12*b_+.16*d_));
      combed_=(furry?.3:.42)*(.75+.5*a_); thin_=.25;
      if(marks_.y<8.8) c*=.9;
    }
    c*=1.+.16*lies;
  }else if(K==Feather){
    // A shaft, and from it barbs to both sides, hooked into each other; where they have come apart there is a gap.
    bool leaf=marks_.y<8.;
    soft=.5; napped=.5; shine=.1; tight=12.;
    if(leaf){
      float h=hash(vec2(floor(W.z*977.),3.)), x=W.x, ax=abs(x), y=W.y, wide=max(marks_.y,.001);
      float s=(y*3.1-ax*.8)*9.+h*7., one=floor(s), f=fract(s)-.5, g=hash(vec2(one,floor(h*313.)+step(0.,x))), seen=1.-smoothstep(.2,.7,px*9./wide);
      // How far it is to its rim, and to the round of its end.
      float rim_=1.-max(ax,length(vec2(ax*.9,max(y-.62,0.)*2.5)));
      float torn=step(.86,g)*(1.-smoothstep(.02,.34,rim_));
      // Its edge is of single barbs, and thin.
      cover=mix(1.,smoothstep(-.02,.1,rim_-.1*g)*(1.-torn),seen);
      if(worn<0.){
        // Black, and in the light green, and from the side violet.
        float look_=sat(dot(n,-way)), hue=sat(1.25*look_-.12+.5*(h-.5)+.25*(y-.5));
        c=c*.6+mix(vec3(.075,.012,.15),vec3(.006,.14,.075),smoothstep(.2,.75,hue))*(.2+.62*pow(max(1.-abs(look_-.62)*1.5,0.),2.))*(.75+.5*h);
        shine=.75; tight=20.; mirror_=.35;
      }else{
        float lace=smoothstep(worn*.9+.02,worn*.9-.06,rim_)*step(.01,worn);
        c=mix(c,lb_,lace);
        // A drop of the third at its tip.
        vec2 q=vec2(x*.95,(y-.9)*3.2);
        c=mix(c,lc_,1.-smoothstep(.3,.42,length(q)+.12*(g-.5)));
        c*=.86+.28*h;
      }
      float shaft_=(1.-smoothstep(.028,.07,ax/(1.25-.9*y)))*(1.-smoothstep(.72,.9,y));
      c*=mix(1.,(.84+.24*g)*(1.08-.9*f*f),seen);
      c=mix(c,mix(c*1.5+.05,vec3(.82,.72,.5),.35),shaft_*.55);
      // Fluff where it comes out, and dark below the one before.
      c*=mix(.68,1.04,smoothstep(.02,.5,y));
      vec3 side_=cross(n,along_);
      n=normalize(n+side_*(sign(x)*f*.45*seen+(h-.5)*.24)+along_*(.24*(y-.55)+f*.3*seen));
      open*=mix(.7,1.,smoothstep(0.,.45,y));
      combed_=.12; thin_=.7*smoothstep(.15,.8,y);
    }else if(marks_.y<8.8){ c*=.62+.2*nap.r; open*=.7; }
    else{ c*=.84+.26*nap.r; rough_=.25; wavy=.2; thin_=.2; }
  }else if(K==Down){
    // Hardly there: each a thread with threads on it, and the light goes round in it.
    float h=hash(vec2(floor(W.z*977.),3.)), leaf=1.-step(8.,marks_.y);
    soft=1.; napped=1.5; tight=7.;
    float s=(W.x+.1*sin(W.x*6.+h*40.))*9.+h*23., f=fract(s)-.5, g=hash(vec2(floor(s),floor(h*313.))), seen=leaf*(1.-smoothstep(.3,.9,px*9./max(marks_.y,.001)));
    float end_=.4+.6*g, thin2=(.26+.26*fract(g*7.3))*(1.-pow(sat((W.y-.05)/max(end_-.05,.05)),1.4));
    if(leaf>.5) cover=W.y>end_?mix(.4,0.,seen):mix(1.-.65*W.y,1.-smoothstep(-.07,.07,abs(f+.12*(g-.5))-thin2),seen);
    c*=mix(1.,(.84+.34*g)*(1.05-.8*f*f),seen)*mix(1.,.88+.26*h,leaf);
    c=mix(c,c*vec3(1.1,1.1,1.05)+.02,smoothstep(.4,1.,W.y)*leaf);
    c*=mix(1.,mix(.66,1.06,smoothstep(0.,.6,W.y)),leaf);
    open=mix(open,1.,.35);
    n=normalize(n+cross(n,along_)*(h-.5)*.5*leaf);
    // (Half of the sun goes round in it and not all: lit from inside the chicks had been lamps, without a side in the shade: an art director, 2027-01-01.)
    thin_=mix(.22,.72,leaf*W.y); combed_=.05*leaf;
  }else if(K==Flesh){
    // Bare skin, and what keeps it wet. Small bumps close together, a net of furrows between them, blood under it.
    soft=1.; shine=mix(.22,1.5,worn); tight=mix(14.,90.,worn); mirror_=mix(.15,1.1,worn);
    float k=max(marks_.z<8.?marks_.z:.13,.004), cell=cracked(Q/k), bump=smoothstep(0.,.34,cell), seen=1.-smoothstep(.12,.5,px/k);
    relief=k*.09*bump*seen;
    // (The grain of a nose says so itself how wide it is; it has to be seen from as far off as his eye.)
    c*=mix(1.,mix(.86,.78,step(marks_.z,1.))+mix(.16,.27,step(marks_.z,1.))*bump,seen)*(.8+.38*tuft.r);
    c=mix(c,c*vec3(1.2,.72,.66),(1.-smoothstep(.2,.8,open))*.5);
    glint=.35+.65*nap.r; rough_=.08*(1.-worn); wavy=.08;
  }else if(K==Hoof){
    // It grows a ring a month, is worn at its end, and a little light goes into it.
    soft=.45; shine=.55; tight=26.; mirror_=.42;
    vec4 fibre=brushed(vec2(atan(W.z,W.x+1e-5)*.8,W.y*.16)+.3,px);
    // Rings as it grew them; or plates of so many metres, one over the next, on the leg of a hen (its seam says how wide).
    float plate=marks_.y<8.?fract(W.y/marks_.y+.12*sin(atan(W.z,W.x+1e-5)*2.)):0.;
    float ring_=marks_.y<8.?plate:.5+.5*sin(W.y*23.+3.*tuft.r+1.5*sin(W.y*7.));
    c=mix(c,lb_,sat(worn+.25*(fibre.r-.5)));
    // (How deep they are its seam says too, from 9 on: a hoof has them deeper than a horn.)
    float deep_=clamp(marks_.y-8.,1.,4.);
    c*=(.8+.34*fibre.r)*(1.-.07*deep_+.12*deep_*ring_*(deep_>1.?1.-smoothstep(.04,.14,px):fine));
    glint=.45+.55*fibre.b; rough_=.1; wavy=.05;
    if(marks_.y<8.){ float seen=1.-smoothstep(.15,.5,px/marks_.y); c*=mix(1.,.62+.5*smoothstep(0.,.3,plate)-.12*plate,seen); n=normalize(n+along_*(plate-.4)*.5*seen); }
    else relief=.006*deep_*size_*ring_;
  }else if(K==Eyeball){
    // Under a drop of water lies the iris, a hollow with folds in it, amber below, where the light comes to rest that falls in above; round it a dark ring. One sees into it, and the farther in the more it moves against its rim.
    soft=.2; shine=.9; tight=420.; mirror_=0.; napped=0.;
    float edge_=max(length(fwidth_),.006), pin=worn<.5?0.:worn<1.5?1.:2.;
    vec2 q=W.xy-f1.xy*vec2(.34,.26);
    q+=.12*vec2(dot(way,normalize(cross(vec3(0.,1.,0.),N)+1e-4)),-way.y)*step(0.,W.z);
    float r=length(q), turn=atan(q.y,abs(q.x)+1e-4), big=pin==1.?.84:.8, wide=f0.y;
    float fleck=textureLod(yarn,vec2(turn*.22,r*.042),clamp(log2(edge_*63.),0.,6.)).a, fold_=textureLod(yarn,vec2(turn*.6+.3,r*.09),clamp(log2(edge_*150.),0.,6.)).r;
    vec3 iris=la_*(.6+.75*fleck+.35*(fold_-.5))*(.72-.62*q.y);
    iris+=la_*vec3(1.1,1.,.6)*.35*exp(-sq((r-.42)/.12))*sat(.4-q.y);
    // Round, level as a slot, or upright and as narrow as the light is strong.
    float pupil=pin==0.?r-(.36+.16*wide):pin==1.?length(vec2(max(abs(q.x)-(.25+.03*wide),0.),q.y*1.17))-(.17+.08*wide):(abs(q.x)-(.045+.5*wide)*sqrt(max(1.-q.y*q.y/.4,0.)))*.8;
    vec3 ink=vec3(.003,.002,.003);
    c=mix(ink,iris*(1.-smoothstep(big-.16,big+.01,r)),smoothstep(-edge_-.01,edge_+.01,pupil));
    c=mix(c,lb_*(.55+.5*tuft.r)*mix(vec3(1.),vec3(.9,.5,.44),.4*smoothstep(.6,.8,nap.r)),smoothstep(big-.02,big+.07,r));
    // Its lid shades it.
    c*=mix(1.,.45,smoothstep(.1,.8,W.y+f0.x*.55));
    open=1.;
#endif`

/** Where the light is counted up: the shine that runs along hair, and the sun that comes through what is thin. */
export const COMBED = `
#if AS_ALP
  if(K>=Hide){
    float lit_=.2+.8*sun;
    if(K==Hide&&worn<-.5&&marks_.z<6.){
      float cool=(1.-sun*smoothstep(-.2,.42,l))*sat(.64+.5*n.y)*r.a;
      lit+=shade*cool*(c*.24+vec3(.018,.015,.014));
    }
    // Against the light a coat has a seam of fire all round whoever wears it: asked is the sun on his other side, a hand off his skin, or the seam is thinner than a point. Since the sun stands low in the east the ox had been a brown board (the lead, 2027-01-01).
    float seam_=his<.5&&(K==Hide||K==Coat)?sunbeam(P+n*(K==Hide?.8:.3)+key*(K==Hide?2.2:.9),key):0.;
    if(combed_>0.&&dot(along_,along_)>.5){
      // Hair shines as a thread does: across it, wherever one stands.
      vec3 h=halfway(way);
      float t=dot(along_+n*.18,h), u=dot(along_-n*.12,h), a_=sqrt(max(1.-t*t,0.)), b_=sqrt(max(1.-u*u,0.));
      lit+=glow*combed_*sun*smoothstep(-.15,.45,l)*(pow(a_,48.)*vec3(.17)+pow(b_,14.)*sqrt(max(c,vec3(0.)))*.3);
      lit+=shade*combed_*.16*r.a*pow(sqrt(max(1.-sq(dot(along_,normalize(vec3(0.,1.,0.)-way+1e-4))),0.)),16.)*sat(.4+.6*n.y);
    }
    // Yellow does not turn green under a blue sky: a chick in the shade is gold, and brown.
    if(K==Down) lit=mix(lit,c*dot(lit/max(c,vec3(.004)),vec3(.45,.45,.1))*vec3(1.5,1.07,.62),smoothstep(.05,.3,(min(c.r,c.g)-c.b)/max(c.r,.01))*(.85-.6*sun));
    float back_=pow(max(dot(way,key),0.),2.);
    lit+=glow*sqrt(max(c,vec3(0.)))*c*thin_*lit_*(1.3*back_*pow(1.-e,1.4)+.32*sat(.35-l)*(.3+.7*back_))*open;
    lit+=glow*seam_*(c*1.5+vec3(.07,.036,.012))*(.35+.65*smoothstep(0.,.5,thin_))*smoothstep(-.1,.55,dot(way,key))*pow(1.-e,2.6)*1.25;
    if(K==Eyeball){
      // What it mirrors: a line of mountains, the sky over it, the sun; and whoever stands before it.
      vec3 to_=reflect(way,n);
      float crest=.13+.045*sin(9.*to_.x+7.*to_.z)+.022*sin(31.*to_.x+5.*to_.z), over_=smoothstep(crest-.03,crest+.03,to_.y), fr=.06+.7*pow(1.-e,3.);
      vec3 sky_=mix(r.rgb*.8+shade*.05,over_sky*(.8+.5*to_.y),over_);
      vec4 he_=himIn(P,to_);
      lit=lit*(1.-fr)+sky_*(fr+.09*over_);
      lit=mix(lit,he_.rgb*.95+lit*.12,he_.a*.8);
      lit+=glow*pow(max(dot(to_,key),0.),420.)*2.4*sun;
    }
  }
#endif
`
