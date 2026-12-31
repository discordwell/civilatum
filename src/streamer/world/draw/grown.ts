// The skins of whoever lives on the alp, as branches of the program for everybody (toys.ts), and only in its style (`#if AS_ALP`): the island's programs are as long as they were. Each says
// what colour the stuff has at a point and how it answers the light, as in stuffs.ts. Of the marks `worn` is
//
//   pelt     0 to 1 how thin it is; on a hair of it 2 and more     wetskin  how wide its grain is, in metres; 0 it is smooth     conch    how old it is there, 0 to 1
//   quill, plume  as pelt                                          chitin   how matt, 0 to 1                                     wing     how much one sees through it, 0 to 1
//   pearl    how its pupil lies: 0 round, 1 a bar across, -1 there is nothing but pupil
//
// What grows out of a skin (`hair` in cast/craft/clay.ts) has in W how far along it one is, a number of its own, and -1 to 1 across it. The third paint of a pelt is that of its tips, of a
// quill that of its rings, of a feather what shimmers on it. No derivative and no `texture` in a branch: Windows would work out every one of them for every pixel.

/** In the long `if` of toys.ts. */
export const GROWN = `
#if AS_ALP
  }else if(K==Pelt){
    // A coat: short wool below, in the shade of what stands in it, and hair that takes the light one by one.
    soft=.5; napped=1.05; shine=.10; tight=11.; mirror_=0.;
    bool hair_=worn>1.5;
    float t=hair_?W.x:.3, own=hair_?W.y:nap.g;
    if(!hair_) c*=(.62+.34*nap.r);
    else{
      c*=mix(.80,1.16,t)*(.80+.42*own);
      // What was made is mostly tips: each is a little paler, or of another colour altogether.
      c=mix(c,lin(C)*(.85+.35*own),.86*smoothstep(.42,.95,t)*step(0.,marks_.x)*step(.004,distance(A,C)));
      shine=.05+.30*t*own;
    }
    c=mix(c,c*vec3(1.09,.97,.86),tuft.r-.45);
    glint=.55+.9*own;
  }else if(K==Wetskin){
    // Skin that is never dry. The light goes in, and on top of it lies water, in which all of the sky is.
    soft=.95; shine=.85; tight=70.; mirror_=.72;
    // One colour goes over into the other as in water paint.
    float into_=.09*(tuft.r-.5)+.04*(nap.r-.5);
    c=mix(lin(A),lin(B),marks_.x>8.?0.:1.-smoothstep(-.055,.055,marks_.x+into_));
    c=mix(c,lin(C),marks_.z>8.?0.:1.-smoothstep(-.045,.045,marks_.z+into_));
    float deep_=0.;
    if(worn>0.){
      // Its grain: warts as on a tongue, each a little island with a furrow round it.
      float seen=1.-smoothstep(.10,.34,px/worn), e=cracked(vec3(Q.x*.62,Q.y,Q.z)/worn+.18*tuft.rgb), up=smoothstep(.0,.62,e);
      relief=worn*.10*up*seen; deep_=(1.-up)*seen;
      c*=mix(1.,.95+.14*piece_.x,seen);
      c*=1.-.24*deep_;
    }else{
      c*=.90+.20*tuft.r;
      relief=.006*smoothstep(.62,.9,nap.r)*(1.-smoothstep(.004,.02,px));
    }
    rough_=.02; wavy=.10;
    glint=(.55+.75*smoothstep(.3,.7,tuft.b))*(1.-.55*deep_);
  }else if(K==Conch){
    // Built from its mouth on, a ring a night: lines of growth across it, bands along it, and where it is oldest the rain has polished it.
    soft=.35; shine=.75; tight=42.; mirror_=.62;
    float r=max(length(W.xz),1e-4), a=atan(abs(W.z),abs(W.x)+1e-5), l=W.y+.05*r*sin(a*2.+.6)+.012*(tuft.r-.5);
    float ring=.5+.5*sin(l*96.+2.4*sin(l*13.)), slow=.5+.5*sin(l*17.+3.*sin(l*4.3)), seen=1.-smoothstep(.006,.024,px);
    float grey_=sat(worn);
    vec3 pale=lin(C);
    // Three bands, painted with a brush that ran dry now and then.
    float wob=.10*sin(l*9.)+.06*sin(l*23.+a), b=0.;
    b=max(b,1.-smoothstep(.10,.19,abs(a-1.30+wob*.6)));
    b=max(b,.9*(1.-smoothstep(.12,.22,abs(a-.80+wob*.7))));
    b=max(b,.7*(1.-smoothstep(.07,.15,abs(a-.34-wob*.5))));
    b*=smoothstep(.22,.55,tuft.g+.30*slow)*(.72+.28*ring);
    c=mix(c,lin(B),b*(1.-.55*grey_));
    c*=.80+.20*ring*seen+.24*slow;
    c=mix(c,pale,sat(grey_*(.40+.8*smoothstep(.35,.65,nap.g+.4*(tuft.b-.5)))));
    // The night of a frost, and one with nothing to eat: a deeper line.
    float stop_=exp(-sq((fract(l*1.35+.2)-.5)/.028)); c*=1.-.34*stop_*(1.-grey_);
    relief=(.0032*ring-.006*stop_)*seen; rough_=.03;
    glint=(.35+.8*smoothstep(.35,.7,tuft.b))*(1.-.3*ring*seen);
  }else if(K==Quill){
    soft=.2; napped=.25; shine=.42; tight=26.; mirror_=.12;
    if(worn>1.5){
      float t=W.x+.05*(W.y-.5), ring=smoothstep(.36,.46,t)*(1.-smoothstep(.70,.80,t)), tip=smoothstep(.93,.99,t);
      c=mix(c,lin(C),max(ring,tip*.8)*(.86+.14*W.y));
      c*=.82+.36*W.y;
      glint=.5+.8*W.y;
    }else c*=.5+.3*nap.r;
  }else if(K==Plume){
    // A feather: a shaft, and barbs that go out from it to both sides, hooked into each other.
    soft=.25; napped=.5; shine=.16; tight=16.; mirror_=.10;
    if(worn>1.5){
      float x=W.z, barb=.5+.5*sin((W.x*1.0+abs(x)*.34)*92.), seen=1.-smoothstep(.003,.012,px);
      c*=(.82+.34*W.y)*mix(1.,.74+.42*barb,seen);
      c*=1.-.42*(1.-smoothstep(.0,.35,W.x));
      c=mix(c,c*1.5+.012,(1.-smoothstep(.05,.11,abs(x)))*seen*.7);
      c=mix(c,c*1.55+.006,smoothstep(.72,.98,max(abs(x),W.x)));
      // What shimmers on it shows from one side only.
      if(distance(A,C)>.004){ float f=1.-sat(dot(n,-way)); c+=lin(C)*(.30*smoothstep(.25,.75,f)*(1.-smoothstep(.75,1.,f))+.10*W.y*W.x); }
      glint=.5+.8*W.y;
    }else c*=.75+.35*nap.r;
  }else if(K==Chitin){
    // Armour, lacquered: the colour lies under a clear coat. Fine pits.
    soft=.3; shine=2.1*(1.-.8*sat(worn)); tight=120.; mirror_=1.15*(1.-.7*sat(worn));
    float pit=smoothstep(.60,.80,nap.g)*(1.-smoothstep(.003,.012,px));
    c*=(.90+.2*tuft.r)*(1.-.25*pit);
    relief=-.0025*pit;
    float ridge=exp(-sq(seam/.012));
    relief-=.010*ridge; c*=1.-.62*ridge;
    glint=.75+.4*tuft.b;
  }else if(K==Wing){
    // So thin that the sun comes through. Its scales are dust; where there are none it is glass with veins in it.
    soft=.2; napped=.3; shine=.12+.9*sat(worn); tight=30.; mirror_=.5*sat(worn);
    c*=.86+.26*nap.r*fine+.10*tuft.r;
    float vein=1.-smoothstep(.0,.010,abs(seam)); c*=1.-.45*vein;
  }else if(K==Pearl){
    // An animal's eye: a drop that looks. Its lid is of the skin round it (first paint), its iris of the second, with threads in it; what is black is the pupil, and two lights lie on it.
    vec2 q=W.xy; float shut=sat(f0.x+max(Q.z<0.?f0.w:-f0.w,0.)), wide=f0.y, r=length(q); // a smile of his mien shuts one eye, his left one; less than nothing the other
    vec2 look=f1.xy*vec2(.34,.27), o=q-look;
    float bar=max(worn,0.), big=worn<0.?1.25:mix(.60,.66,bar)*(1.-.18*wide);
    float pupil=length(o*vec2(mix(1.,.86,bar),mix(1.,2.05,bar)))/big, e=max(length(vec2(px))*7.,.02);
    float ang=atan(o.y,o.x+1e-5), thread=.5+.5*sin(ang*31.+3.*sin(ang*7.)), far_=length(o);
    vec3 iris=lin(B)*(.45+.62*smoothstep(.30,.95,1.-far_*.6))*(.72+.5*thread);
    iris=mix(iris,iris*.22,smoothstep(.80,1.02,far_));
    c=mix(vec3(.006,.005,.007),iris,smoothstep(1.-e,1.+e,pupil));
    c=mix(c,vec3(.004),smoothstep(.93,1.,r)*step(0.,W.z)*.7);
    if(W.z<0.) c=lin(A)*.6;
    // Lids: a bow that comes down and one that comes to meet it; shut there is a crease, and it smiles.
    float closed=smoothstep(.72,1.,shut), x2=q.x*q.x, up_=mix(1.3,-.24,shut)+mix(-.34,.40,closed)*x2, low_=mix(-1.3,-.24,smoothstep(.3,1.,shut))+mix(.34,.40,closed)*x2, over=max(q.y-up_,low_-q.y);
    float lid_=smoothstep(-.03,.03,over)*step(-.2,W.z), crease=(1.-smoothstep(.05,.13,abs(q.y-(-.24+.40*x2))))*closed*step(0.,W.z);
    vec3 skin_=lin(A)*(.82+.2*tuft.r)*mix(1.,1.18,smoothstep(.0,.5,over));
    c=mix(c,skin_,lid_); c=mix(c,vec3(.015,.008,.008),max(crease,(1.-smoothstep(.0,.07,abs(over)))*smoothstep(.05,.3,shut)*(1.-closed)));
    float open_=(1.-lid_)*step(0.,W.z);
    // The window it sees, and the ground: wherever it looks they stay where they are.
    vec2 g=(q-vec2(-.30,.40))/vec2(.25,.23); float hi=1.-smoothstep(.75,1.05,length(g));
    g=(q-vec2(.30,-.36))/vec2(.13,.12); hi=max(hi,.55*(1.-smoothstep(.6,1.1,length(g))));
    own_=vec3(1.,.97,.92)*hi*open_*(.55*glow+.45*shade);
    soft=.3*lid_; napped=.5*lid_; shine=1.6*open_; tight=190.; mirror_=1.25*open_; glint=1.;
#endif`

/** After the light has been counted: what goes in on one side of him and comes out on the other. */
export const GROWN_LIGHT = `
#if AS_ALP
  if(K==Wetskin||K==Conch){
    // Wet flesh glows at its edges where the sun stands behind it, and redder than it is.
    vec3 dyed=c*mix(vec3(1.),vec3(1.35,.95,.70),.5);
    lit+=dyed*glow*(K==Conch?.55:1.)*(.25+.75*sun)*(.42*pow(1.-e,2.)*sat(.65-l)+.26*sat(-l+.15)*max(dot(way,key),0.));
  }
  if(K==Wing||((K==Plume||K==Pelt||K==Quill)&&worn>1.5)){
    // A blade has two sides, and the sun is on one of them.
    float through=K==Wing?.85:K==Plume?.22:.34, back_=max(dot(way,key),0.);
    lit+=c*glow*sunbeam(P+key*.12,key)*through*(sat(-l)*.75+back_*back_*(K==Wing?.55:1.25)*(K==Wing?1.:W.x));
  }
#endif`
/** And how much of it covers what lies behind it. */
export const GROWN_COVER = `
#if AS_ALP
  if(K==Wing&&worn>0.){
    cover=sat(max(1.-worn+.55*pow(1.-e,2.),1.-smoothstep(.0,.010,abs(marks_.y))));
    if(his>.5||film.y<.5){ if(cover<.5) discard; cover=1.; }
    else{ cover=floor(cover*4.+.5)*.25; if(cover<=0.) discard; }
  }
#endif`
