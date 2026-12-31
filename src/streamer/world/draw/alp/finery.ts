// What the hats of the alp are of (alp/hats/), as branches of the program for everybody from the workshop (toys.ts), as the island's are (stuffs.ts): what has grown, been laid, been forged or been lost. Only the alp's own program has them, the island's does not get longer by a word.
// Of the marks (cast/craft/figure.ts) `worn` is:
//
//   petal    how deep its folds are, 0 to 1       cork     how burnt, 0 to 1
//
// `passes`: so much of the sun comes through it, and `passed` is the colour it has then.

/** Before `main`. */
export const FINERY_WAYS = `
#if AS_ALP
float passes=0.;
vec3 passed=vec3(0.);
#endif
`

/** Its names there: c the colour as light, n, open, soft, shine, tight, mirror_, napped, glint, metal_, dull, own_, relief, rough_, wavy; W, Q, M, px, fine, nap, tuft, worn, seam. */
export const FINERY = `
#if AS_ALP
  }else if(K==Petal){
    // So thin that one sees the sun through it, with fine folds from its foot to its edge.
    soft=.6; shine=.1; tight=14.; napped=.25;
    float a=atan(W.z,W.x+1e-5), fold_=sin(a*46.+3.*tuft.r)*.5+sin(a*91.+W.y*3.)*.3;
    c*=.94+.1*nap.r+.07*fold_*worn*fine;
    passes=.9; passed=c*mix(vec3(1.),c/max(max(c.r,max(c.g,c.b)),.02),.45)*1.15;
  }else if(K==Cork){
    // The bark of an oak, punched out: pale brown, with dark pores that run across it, and lighter where it has been squeezed.
    soft=.3; shine=.03; tight=8.; napped=.2;
    vec4 across=fleece(vec3(W.x*1.1,W.y*3.4,W.z*1.1),M);
    float pore=smoothstep(.62,.84,across.g*.7+nap.r*.42), small=smoothstep(.55,.8,nap.g)*fine;
    c*=(.86+.26*tuft.r)*(.9+.2*nap.r);
    c=mix(c,c*vec3(.34,.25,.2),pore*.8);
    c*=1.-.25*small;
    relief=-.012*pore; rough_=.2; wavy=.1;
    float burnt=smoothstep(.35,.75,worn+.5*(tuft.r-.5)+.25*(nap.r-.5));
    c=mix(c,mix(c*.35,vec3(.012,.011,.013),smoothstep(.45,.9,worn+.3*(nap.b-.4))),burnt);
#endif
`

/** After the light has fallen on it (toys.ts): what of the sun and of the sky comes through it from behind. */
export const FINERY_LIGHT = `
#if AS_ALP
  if(passes>0.){
    // Its own back wall does not stand in the way: that is as thin as itself.
    float in_=sunbeam(P+key*.6*max(size_,.3),key), into=max(dot(way,key),0.), i2=into*into;
    lit+=(glow*in_*(max(-l*.82+.18,0.)*(.68+2.1*i2*i2)+.1)+shade*.22*r.a)*passed*passes;
  }
#endif
`
