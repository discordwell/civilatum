// The bark of an old apple tree: scales with cracks between them, each a little lifted at one side, small ones on large ones. Worked out once on the graphics card while the page loads, as a tile that goes on at its edges: which way it looks there, how high it
// lies, and a number for each scale. The wood of the crown (crown.ts) puts it on from three sides.
import { compiled, FULL, inTurn, openTexture, pass, whole, type GL } from '../gpu'

/** Metres of the tile, and points on a side. */
export const BARK = { wide: 7.5, dots: 1024 } as const

const SCALES = `
in vec2 uv;
out vec4 o;
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
vec2 around(vec2 p, vec2 n){ return mod(p,n); }
float soft(vec2 p, vec2 n){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h3(around(i,n)).x,h3(around(i+vec2(1,0),n)).x,f.x),mix(h3(around(i+vec2(0,1),n)).x,h3(around(i+vec2(1,1),n)).x,f.x),f.y);
}
/** Of the cell a point is in: how far its edge is, and its three numbers. */
vec4 cell(vec2 p, vec2 n){
  vec2 i=floor(p), f=fract(p), best=vec2(0.), at=vec2(0.);
  float d=9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y), r=g+.12+.76*h3(around(i+g,n)).xy-f;
    float q=dot(r,r);
    if(q<d){ d=q; best=r; at=g; }
  }
  float e=9.;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){
    vec2 g=at+vec2(x,y), r=g+.12+.76*h3(around(i+g,n)).xy-f;
    if(dot(best-r,best-r)>1e-5) e=min(e,dot(.5*(best+r),normalize(r-best)));
  }
  return vec4(e,h3(around(i+at,n)+17.));
}
float high(vec2 u, out float own){
  // Nothing in it is straight.
  vec2 w=vec2(soft(u*9.,vec2(9.))-.5,soft(u*9.+4.5,vec2(9.))-.5)*.05+vec2(soft(u*31.,vec2(31.))-.5,soft(u*31.+7.,vec2(31.))-.5)*.014;
  u+=w;
  vec4 a=cell(u*vec2(15.,8.),vec2(15.,8.)), b=cell(u*vec2(37.,21.)+.3,vec2(37.,21.));
  own=a.y;
  float gap=.012+.05*soft(u*13.,vec2(13.)), plate=smoothstep(gap*.3,gap+.16,a.x), small=smoothstep(.0,.14,b.x);
  // Each scale is higher at one side, where it has come loose; and it has layers.
  vec2 c=fract(u*vec2(15.,8.))-.5;
  float tilt=dot(c,vec2(a.z-.5,a.w-.75))*.55, step_=floor((a.x+tilt*.4)*7.+b.y*.8)/7.;
  float fibre=soft(u*vec2(150.,44.),vec2(150.,44.))*.6+soft(u*vec2(330.,90.),vec2(330.,90.))*.4;
  return (.35+.65*plate)*(.46+.26*a.y+tilt*.8+.2*step_)+plate*(small-1.)*(.12+.14*b.z)+.12*fibre+.07*soft(u*60.,vec2(60.))-.1;
}
uniform int five; // 5: a loop whose end nobody knows beforehand is not written out five times by the compiler
void main(){
  float own=0., h=0., x=0., y=0.;
  const float E=1.2/${BARK.dots}.;
  vec2 u=fract(uv);
  // The height here, and to the left, the right, below and above.
  for(int i=0;i<five;i++){
    float q, k=high(u+(i==1?vec2(E,0.):i==2?vec2(-E,0.):i==3?vec2(0.,E):i==4?vec2(0.,-E):vec2(0.)),q);
    if(i==0){ h=k; own=q; }
    x+=i==1?k:i==2?-k:0.;
    y+=i==3?k:i==4?-k:0.;
  }
  // Slopes, metres to a metre: the plates stand a hand's breadth out of the cracks (0.15 m).
  vec2 s=vec2(x,y)*.15/(2.*E*${BARK.wide.toFixed(1)});
  o=vec4(clamp(s*.25+.5,0.,1.),clamp(h,0.,1.),own);
}`

export function bark(gl: GL) {
  let tex: WebGLTexture | null = null
  return {
    *load(): Generator<unknown, void, void> {
      if (tex) return
      const p = pass(gl, FULL, SCALES), fb = gl.createFramebuffer(), { dots } = BARK
      yield* compiled(gl)
      yield* inTurn(gl)
      tex = gl.createTexture()
      openTexture(gl, tex)
      gl.texStorage2D(gl.TEXTURE_2D, Math.log2(dots) + 1, gl.RGBA8, dots, dots)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k!, v!)
      const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      gl.viewport(0, 0, dots, dots)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      p.use()
      p.int('five', 5)
      whole(gl)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      openTexture(gl, tex)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.deleteFramebuffer(fb)
      p.dispose()
    },
    picture: () => tex,
    dispose(): void { gl.deleteTexture(tex) },
  }
}

/** Puts it on: \`n\` comes out bent, x: how high, y: the number of its scale. */
export const BARKED = `
uniform sampler2D bark;
vec2 barked(vec3 p, inout vec3 n, float scale, float much){
  vec3 a=abs(n);
  a=a*a*a; a/=a.x+a.y+a.z+1e-4;
  // The planes are turned a little, so that nothing runs along the map.
  vec3 q=p*scale/${BARK.wide.toFixed(1)};
  vec4 x=texture(bark,q.zy+vec2(.37,.11)), y=texture(bark,q.xz+vec2(.71,.23)), z=texture(bark,q.xy);
  vec2 sx=(x.xy-.5)*4., sy=(y.xy-.5)*4., sz=(z.xy-.5)*4.;
  vec3 s=vec3(0.,sx.y,sx.x)*a.x+vec3(sy.x,0.,sy.y)*a.y+vec3(sz.x,sz.y,0.)*a.z;
  n=normalize(n-(s-n*dot(s,n))*much);
  return vec2(x.z*a.x+y.z*a.y+z.z*a.z,a.x>a.y&&a.x>a.z?x.w:a.y>a.z?y.w:z.w);
}`
