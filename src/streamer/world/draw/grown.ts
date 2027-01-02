// The skins of whoever lives on the alp, as branches of the program for everybody (toys.ts), and only in its style (`#if AS_ALP`): the island's programs are as long as they were. Each says
// what colour the stuff has at a point and how it answers the light, as in stuffs.ts. Of the marks `worn` is
//
//   pelt     0 to 1 how thin it is; on a hair of it 2 and more     wetskin  how wide its grain is, in metres; 0 it is smooth     conch    1: the lip of its mouth, with chips in it
//   quill, plume  as pelt                                          chitin   how matt, 0 to 1                                     wing     how much one sees through it, 0 to 1
//   slug     1 its skin is grained all over, below 0 it is only wet: a pad, a nose, the inside of an ear; its mouth is drawn where the figure's face has one   cornea   1: a mouse's eye, no lids
//   pearl    how its pupil lies: 0 round, 1 a bar across, -1 there is nothing but pupil
//
// What grows out of a skin (`hair` in cast/craft/clay.ts) has in W how far along it one is, a number of its own, and -1 to 1 across it. The third paint of a pelt is that of its tips, of a
// quill that of its rings, of a feather what shimmers on it. The house of the snail, his skin and his eyes (conch, slug, cornea) are by Codex. No derivative and no `texture` in a branch: Windows would work out every one of them for every pixel.

/** In the long `if` of toys.ts. */
export const GROWN = `
#if AS_ALP
  }else if(K==Pelt){
    // A coat: short wool below, in the shade of what stands in it, and hair that takes the light one by one.
    soft=.5; napped=1.05; shine=.10; tight=11.; mirror_=0.;
    bool hair_=worn>1.5;
    // Where one colour of it ends the other has begun: hairs of both.
    if(!hair_&&marks_.x<8.) c=mix(lb_,marks_.z<0.?lc_:la_,smoothstep(-.03,.03,marks_.x+.12*(nap.r-.5)));
    float t=hair_?W.x:.3, own=hair_?W.y:nap.g;
    if(!hair_) c*=(.62+.34*nap.r);
    else{
      c*=mix(.80,1.16,t)*(.80+.42*own);
      // What was made is mostly tips: each is a little paler, or of another colour altogether.
      vec3 tip_=marks_.z>8.?lc_*(.85+.35*own):c*1.5+.012; // where the third paint has a place of its own the tips are only paler
      c=mix(c,tip_,.86*smoothstep(.42,.95,t)*step(0.,marks_.x)*(marks_.z>8.?step(.004,distance(A,C)):.7));
      shine=.05+.30*t*own;
    }
    c=mix(c,c*vec3(1.09,.97,.86),tuft.r-.45);
    glint=.55+.9*own;
  }else if(K==Wetskin){
    // Skin that is never dry. The light goes in, and on top of it lies water, in which all of the sky is.
    soft=.95; shine=.85; tight=70.; mirror_=.72;
    // One colour goes over into the other as in water paint.
    float into_=.09*(tuft.r-.5)+.04*(nap.r-.5);
    c=mix(la_,lb_,marks_.x>8.?0.:1.-smoothstep(-.055,.055,marks_.x+into_));
    c=mix(c,lc_,marks_.z>8.?0.:1.-smoothstep(-.045,.045,marks_.z+into_));
    float deep_=0.;
    if(worn>0.){
      // Its grain: warts as on a tongue, each a little island with a furrow round it.
      float seen=1.-smoothstep(.10,.34,px/worn), e=cracked(vec3(Q.x*.62,Q.y,Q.z)/worn+.18*tuft.rgb), up=smoothstep(.0,.62,e);
      relief=worn*.10*up*seen; deep_=(1.-up)*seen;
      c*=mix(1.,.95+.14*piece_.x,seen);
      c*=1.-.24*deep_;
    }else{
      c*=.90+.20*tuft.r;
      relief=.0022*smoothstep(.55,.95,nap.r)*(1.-smoothstep(.004,.02,px));
    }
    rough_=.02; wavy=.10;
    glint=(.55+.75*smoothstep(.3,.7,tuft.b))*(1.-.55*deep_);
  }else if(K==Conch){
    // W.y runs from the first turn to today's rim. W.xz goes around the growing edge.
    float back_=1.-W.y, turns=back_*(2.03+1.31*back_*back_), size=exp(-.73*turns);
    float a=atan(-W.x,W.z+1e-5);
    float s=5.7*size-.105*cos(a)+.064*sin(a*2.+.7)+.006*sin(17.*a+turns*2.);
    vec4 mark=brushed(vec2(s*1.55, .077*a),px*1.8);
    vec4 hair=brushed(vec2(s*4.8,.19*a),px*5.);
    float lines=.34*(mark.a-.5)+.58*(mark.r-.5)+.27*(hair.a-.5);
    float v=a+.021*sin(17.*s+sin(5.*s))+.033*(tuft.r-.5)+.049*lines;
    float wide=.133+.029*sin(s*4.5)+.076*(mark.r-.5);
    float d=min(abs(v+.08)-wide,min(abs(v+.61)-.074,abs(v-1.06)-.098));
    d=min(d,min(abs(v+1.13)-.078,abs(v-.64)-.045));
    float edge_=min(.16,.012+px*1.65/size);
    float band=1.-smoothstep(-edge_,edge_,d);
    float straw=exp(-sq((d-.075)/.087));
    float pale=.14+.43*straw+.28*smoothstep(.6,1.2,abs(v));
    vec3 horn=mix(A,C,pale);
    c=lin(mix(horn,B,band*(.98-.25*smoothstep(.52,.78,mark.g+lines))));
    // A winter's pause, and the scratches and chalk on the oldest part.
    float pause=exp(-sq((s-3.78)/.043))+.72*exp(-sq((s-2.26)/.029));
    float rub=sat(1.05-size+.17*pause+.36*(tuft.g-.5)+.26*(nap.g-.5));
    float chalk=smoothstep(.48,.78,rub+.39*(hair.r-.5));
    float old=1.-smoothstep(.22,.64,size);
    // Each new edge overlaps the one before. Some are far enough apart to catch the sun.
    float rib=fract(26.*s+.57*sin(13.*s)+.24*sin(49.*s+1.)+.18*(mark.r-.5));
    float ridge=exp(-sq((rib-.26)/.134))-.47*exp(-sq((rib-.52)/.24));
    ridge*=clear(.031,px)*(1.-.83*old);
    c=mix(c,lc_*vec3(1.16,1.08,.97),.48*chalk+.14*rub+.25*old);
    c*=(1.+lines*.82+.21*(tuft.r-.5)+.17*ridge)*(1.-.38*pause);
    c*=.42+.58*(1.-smoothstep(1.56,2.47,abs(a)));
    relief=((.0024*lines+.0013*(mark.r-.5))*fine+.0022*pause)*(1.-.71*old)+.00106*ridge;
    rough_=(.036+.103*rub)*(1.-.75*old); wavy=.051;
    shine=.63; tight=98.+65.*old; mirror_=.93; soft=.28; glint=1.-.66*rub+.45*old;
    if(worn>.5){
      float r=length(W.xz), lip=atan(W.z,-W.x+1e-5);
      float bite=exp(-sq((lip-.59)/.079))+.55*exp(-sq((lip+.393)/.056))+.71*exp(-sq((lip-.982)/.071));
      float chip=smoothstep(.48,.66,bite+.7*(nap.g-.5)+.32*(tuft.r-.5))*smoothstep(.932,.99,r);
      c=lin(mix(B,A,smoothstep(.92,1.02,r-.019*lines)))*(.88+.24*nap.r);
      c=mix(c,la_*vec3(1.12,.96,.73),chip);
      open*=.25+.75*smoothstep(.83,1.,r);
      relief=-.006*chip; shine*=.5; rough_=.052+.31*chip;
    }
  }else if(K==Slug){
    // Flat little islands with channels between them. They stretch along the foot and run up
    // the stalks. The layer of water on top fills the deepest parts of the channels.
    // The skin passes light through a fold, especially under his chin.
    if(worn>0.) open=mix(open,1.,.24+.47*smoothstep(.52,.94,Q.x)*(1.-smoothstep(.26,.42,Q.y)));
    float grain=sat(.68+.32*worn), depth=sat(dot(n,-way));
    vec3 q=Q.y==0.?W:Q;
    float seen=1.-smoothstep(.006,.022,px), cell=.5, tint=.5;
    if(seen>0.&&grain>0.){
      vec3 p=q*(worn>0.?vec3(15.,23.,22.):vec3(34.,27.,34.));
      vec3 base=floor(p-.5);
      float a=10., b=10.;
      for(int j=0;j<8;j++){
        vec3 i=base+vec3(j&1,(j>>1)&1,j>>2), h=scatter(i+3.);
        vec3 d=i+.5+.74*(h-.5)-p;
        float l=dot(d,d);
        if(l<a){ b=a; a=l; tint=h.x; }else b=min(b,l);
      }
      cell=smoothstep(.012,.46,b-a);
    }
    float spot=smoothstep(.60,.83,.56*tuft.r+.33*tuft.g+.21*nap.g);
    c*=1.+grain*(.46*(tuft.r-.5)-.37*spot+.18*(nap.r-.5)+seen*(.22*(cell-.5)+.22*(tint-.5)));
    c=mix(c,c*vec3(1.21,.91,.62),.62*(1.-open));
    relief=grain*(.0021*cell*seen+.00063*(nap.g-.5)*fine-.0032*exp(-sq(seam/.012)));
    soft=.94; shine=.87; tight=185.; mirror_=1.04;
    glint=.77+.28*cell*seen+.21*(tuft.r-.5);
    wavy=.057*grain; rough_=.075*grain;
    if(worn<0.){
      // The pads of a paw, the soft inside of an ear, or the end of a nose.
      glint=sat(1.35+worn); tight=74.; rough_=.086;
    }
    vec4 mouth=texelFetch(rig,ivec2(MOUTH,row_),0);
    if(worn>0.&&mouth.w>0.&&Q.x>mouth.x-.1){
      // The corners stay up while the bottom falls out of his smile.
      vec2 m=(Q.zy-mouth.zy)/mouth.w;
      float gape=sat(f0.z), w=max(px/mouth.w,.006);
      float x=m.x*(1.+gape*.15), y=m.y-f0.w*(.43*x*x-.12)*(1.-.52*gape)+.05*x;
      float h=(.068+.64*gape)*sqrt(max(1.-x*x,0.));
      float d=max(abs(y)-h,abs(x)-1.);
      float inside=1.-smoothstep(-w,w,d), lip=exp(-sq((d-.075)/.105));
      float corner=exp(-sq((abs(x)-.957)/.118)-sq(y/.14));
      relief+=.008*lip-.01*corner-.014*inside;
      vec3 tongue=mix(vec3(.065,.008,.009),vec3(.56,.108,.099),smoothstep(-.63,-.26,y));
      vec3 throat=mix(vec3(.019,.004,.007),tongue,smoothstep(.26,.45,-y-.34*x*x)*gape);
      c=mix(c*mix(vec3(1.),vec3(.86,.56,.46),lip)*(1.-.56*corner),throat,inside);
      glint*=1.-.995*inside;
    }
    own_+=c*vec3(1.3,.75,.37)*glow*(.11+.48*sq(1.-depth))*sat(.45-dot(n,key))*open;
  }else if(K==Cornea){
    // A rounded eye. Its entire frame turns, including the iris. The two little reflections
    // are in front of it and stay on the same side as each other when the eyes turn.
    vec3 o=W/max(length(W),1e-5);
    float mouse=step(.5,worn), shut=f0.x*(1.-mouse), pupil=.51-.08*f0.y+.26*mouse;
    float r=length(o.xy), a=atan(o.y,o.x+1e-5), blur=clamp(px*6.,.01,.18);
    float gold=(.75+.23*sin(a*67.+sin(a*23.)*4.)+.29*sin(a*33.+r*4.))*fine;
    float rim=.712+.26*mouse;
    vec3 iris=lb_*(.31+gold)*(.83-.41*o.y);
    c=mix(vec3(.004,.002,.004),iris,smoothstep(pupil-blur,pupil+blur,r));
    c*=1.-.78*smoothstep(rim-.105,rim,r);
    c=mix(c,la_*(.95-.21*o.y),smoothstep(rim-blur,rim+blur,r));
    float above=o.y-.36*shut*o.x*o.x+.34*shut;
    float slit=1.06*(1.-shut)-abs(above);
    float lid=1.-smoothstep(-blur,blur,min(o.z-.22,slit));
    c=mix(c,lc_,lid);
    c*=1.-.85*stroke(slit,.069,blur)*shut*smoothstep(.23,.47,o.z);
    vec2 uv=o.xy-vec2(-.24,.31);
    float light=1.-smoothstep(.139-blur,.14+blur,length(uv*vec2(1.,.88)));
    light+=.83*(1.-smoothstep(.047-blur,.05+blur,length(o.xy-vec2(.28,-.255))));
    own_+=light*(1.-lid)*(glow*.61+shade*1.57);
    shine=.75; tight=186.; mirror_=.82; soft=.19; glint=1.-.72*lid;
  }else if(K==Quill){
    soft=.2; napped=.25; shine=.42; tight=26.; mirror_=.12;
    if(worn>1.5){
      float t=W.x+.05*(W.y-.5), ring=smoothstep(.36,.46,t)*(1.-smoothstep(.70,.80,t)), tip=smoothstep(.93,.99,t);
      c=mix(c,lc_,max(ring,tip*.8)*(.86+.14*W.y));
      c*=.82+.36*W.y;
      glint=.5+.8*W.y;
    }else c*=.5+.3*nap.r;
  }else if(K==Plume){
    // A feather: a shaft, and barbs that go out from it to both sides, hooked into each other.
    soft=.25; napped=.5; shine=.16; tight=16.; mirror_=.10;
    // Where \`seam\` says so its second paint runs into the first over so many metres, feather by feather, and does not end at a line: the slate neck of a jackdaw had been a torn white patch.
    if(marks_.y<8.) c=mix(lb_,la_,smoothstep(-marks_.y,marks_.y,marks_.x+marks_.y*.7*((worn>1.5?W.y:nap.r)-.5)));
    if(worn>1.5){
      float x=W.z, barb=.5+.5*sin((W.x*1.0+abs(x)*.34)*92.), seen=1.-smoothstep(.003,.012,px);
      // And there they lie so close that one sees no single one: a breast is no roof.
      float one_=marks_.y<8.?.3:1.;
      c*=mix(1.,.82+.34*W.y,one_)*mix(1.,.74+.42*barb,seen*one_);
      c*=1.-.42*one_*(1.-smoothstep(.0,.35,W.x));
      c=mix(c,c*1.5+.012,(1.-smoothstep(.05,.11,abs(x)))*seen*.7*one_);
      c=mix(c,c*1.55+.006,smoothstep(.72,.98,max(abs(x),W.x))*one_);
      // What shimmers on it shows from one side only.
      if(distance(A,C)>.004){ float f=1.-sat(dot(n,-way)); c+=lc_*(.30*smoothstep(.25,.75,f)*(1.-smoothstep(.75,1.,f))+.10*W.y*W.x); }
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
    vec3 iris=lb_*(.45+.62*smoothstep(.30,.95,1.-far_*.6))*(.72+.5*thread);
    iris=mix(iris,iris*.22,smoothstep(.80,1.02,far_));
    c=mix(vec3(.006,.005,.007),iris,smoothstep(1.-e,1.+e,pupil));
    c=mix(c,vec3(.004),smoothstep(.93,1.,r)*step(0.,W.z)*.7);
    if(W.z<0.) c=la_*.6;
    // Lids: a bow that comes down and one that comes to meet it; shut there is a crease, and it smiles.
    float closed=smoothstep(.72,1.,shut), x2=q.x*q.x, up_=mix(1.3,-.24,shut)+mix(-.34,.40,closed)*x2, low_=mix(-1.3,-.24,smoothstep(.3,1.,shut))+mix(.34,.40,closed)*x2, over=max(q.y-up_,low_-q.y);
    float lid_=smoothstep(-.03,.03,over)*step(-.2,W.z), crease=(1.-smoothstep(.05,.13,abs(q.y-(-.24+.40*x2))))*closed*step(0.,W.z);
    vec3 skin_=la_*(.82+.2*tuft.r)*mix(1.,1.18,smoothstep(.0,.5,over));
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
  if(K==Wetskin||K==Conch||K==Slug){
    // Wet flesh glows at its edges where the sun stands behind it, and redder than it is.
    vec3 dyed=c*mix(vec3(1.),vec3(1.35,.95,.70),.5);
    lit+=dyed*glow*(K==Conch?.55:1.)*(.25+.75*sun)*(.42*pow(1.-e,2.)*sat(.65-l)+.26*sat(-l+.15)*max(dot(way,key),0.));
  }
  if(blade_){
    // A blade has two sides, and the sun is on one of them.
    float through=K==Wing?.85:K==Plume?.22:.34, back_=max(dot(way,key),0.);
    lit+=c*glow*beyond_*through*(sat(-l)*.75+back_*back_*(K==Wing?.55:1.25)*(K==Wing?1.:W.x));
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
