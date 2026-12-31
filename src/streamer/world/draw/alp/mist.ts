// The air between the eye and what stands on the alp, and the cloud that lies round its foot (`hazy` in shade.ts, which knows only how far off a point is and how high). It wants AIR, HEAVEN and \`blots\` before it.
export const MISTY = `
uniform sampler2D clouded_; // the sea of clouds as the eye sees it, drawn before all this (sea.ts)
vec3 misty(vec3 c, float far, vec3 way, float y){
  vec2 at=eye.xz+way.xz*far;
  vec3 air=alpSky(normalize(vec3(way.x,max(way.y,0.)*.35+.02,way.z)));
  // Light that hangs in the air: next to nothing over a stone's throw, and more of it the farther one looks.
  float lost=1.-exp(-max(far-glowFrom.w*.25,0.)/shadeTo.w*(1.6-.6*smoothstep(20.,120.,y)));
  // In the early morning it lies in the hollows, thin.
  if(alpDeep.w>0.){
    float low_=blots(at/260.+time*.0009).r*.7+blots(at/83.-time*.0017).g*.3;
    lost+=(1.-lost)*alpDeep.w*.42*smoothstep(.42,.75,low_)*(1.-exp(-max(far-34.,0.)*.007))*exp(-max(y-24.,0.)*.02);
  }
  c=mix(c,air,clamp(lost,0.,.95));
  // And the sea of clouds: whatever is lower than its top is in it.
  float top_=ALP_SEA.x+5.+9.*sin((at.x+alpDrift.x)*.00131+1.3)*sin((at.y+alpDrift.y)*.00107+.4)+13.*(blots((at+alpDrift.xy)/310.).r-.5)+7.*(blots((at+alpDrift.xy)/71.+.3).g-.5);
  float into=top_-y;
  if(into>-17.){
    // It has no edge: long before a stone is in it the first of it goes by.
    float in_=eye.y<top_?1.-exp(-far*.07):smoothstep(-17.,9.,into+5.*(blots(at/19.+time*.004).b-.5))*(1.-exp(-far*.06)), up=clamp(1.-into*.07,0.,1.);
    float side=max(dot(way,discNight.xyz),0.);
    vec3 cloud=mix(alpDeep.rgb,alpHollow.rgb,.35+.65*up)+alpCrest.rgb*(.1+.4*side*side)*up*up;
    if(eye.y<top_) cloud=alpHollow.rgb*(1.15+.25*way.y)+alpCrest.rgb*(.2+.07*way.y+.3*pow(.5+.5*dot(way,discNight.xyz),4.));
#ifdef FRAGMENT
    // What the eye sees there is the cloud before it, and that has been drawn already: so nobody sees where the rock ends and the sea begins.
    if(alpDrift.w>0.){
      vec4 lies=textureLod(clouded_,gl_FragCoord.xy*alpSize.xy,0.);
      cloud=mix(cloud,lies.rgb/max(1.-lies.a,.05),smoothstep(.2,.95,1.-lies.a)*smoothstep(-2.,7.,into));
      in_=max(in_,smoothstep(9.,20.,into));
    }
#endif
    c=mix(c,cloud,clamp(in_,0.,1.));
  }
  // What comes up over the edge lies on the turf there too.
  if(alpDrift.z>0.&&y<40.){
    float along, e=alpEdge(at,along);
    if(e<46.&&e>-20.){
      float w=alpWisp(e,along);
      if(w>.01){
        float side=max(dot(way,discNight.xyz),0.), torn=blots(at/37.+time*vec2(.011,.006)).r*.6+blots(at/13.-time*vec2(.019,.004)).g*.4;
        w*=smoothstep(.2,.75,torn+.3*w)*exp(-max(y-20.,0.)*.11)*smoothstep(3.,22.,far);
        c=mix(c,alpHollow.rgb*1.05+alpCrest.rgb*(.16+.35*side*side),clamp(w*.8,0.,.85));
      }
    }
  }
  return c;
}
`
