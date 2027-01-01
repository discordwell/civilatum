// The thin cloud high over the alp: threads of ice, each drawn out along the way the wind goes there. Made once: g is where there is any, r the threads in it.
import { compiled, FULL, openTexture, pass, whole, type GL } from '../gpu'

const WIDE = 512
const THREADS = `
in vec2 uv;
out vec4 color;
vec2 toss(vec2 p, vec2 many){ p=mod(p,many); vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }
float soft_(vec2 p, vec2 many){
  vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=toss(i,many)*2.-1., b=toss(i+vec2(1.,0.),many)*2.-1., c=toss(i+vec2(0.,1.),many)*2.-1., d=toss(i+1.,many)*2.-1.;
  return mix(mix(dot(a,f),dot(b,f-vec2(1.,0.)),u.x),mix(dot(c,f-vec2(0.,1.)),dot(d,f-1.),u.x),u.y);
}
float grain(vec2 p){ return .5+.5*soft_(p*vec2(17.,31.),vec2(17.,31.))+.45*soft_(p*vec2(53.,83.),vec2(53.,83.))+.4*soft_(p*vec2(130.,170.),vec2(130.,170.)); }
void main(){
  float sum=0., all=0.;
  for(int way=0;way<2;way++){
    vec2 p=uv;
    // Long threads here and short ones there: what falls out of a cloud hangs after it.
    float long_=mix(.0009,.0032,smoothstep(-.4,.4,soft_(uv*4.+.7,vec2(4.))));
    for(int i=0;i<26;i++){
      float a=1.1*soft_(p*3.,vec2(3.))+.8*soft_(p*6.+.3,vec2(6.))+.3*soft_(p*15.+.3,vec2(15.));
      p+=(way==0?1.:-1.)*vec2(cos(a),sin(a))*long_;
      float w=1.-float(i)/26.;
      sum+=grain(p)*w; all+=w;
    }
  }
  float threads=clamp((sum/all-.5)*2.6+.5,0.,1.);
  vec2 q=uv+.05*vec2(soft_(uv*5.,vec2(5.)),soft_(uv*5.+.5,vec2(5.)));
  float where_=.46+.7*soft_(q*vec2(3.,4.),vec2(3.,4.))+.5*soft_(q*vec2(6.,9.)+.2,vec2(6.,9.))+.35*soft_(q*vec2(14.,21.)+.2,vec2(14.,21.))+.2*soft_(q*vec2(31.,43.)+.2,vec2(31.,43.));
  color=vec4(threads,clamp(where_,0.,1.),0.,1.);
}`

export function veil(gl: GL): { picture(): WebGLTexture | null; load(): Generator<unknown, void, void>; dispose(): void } {
  let made: WebGLTexture | null = null
  return {
    picture: () => made,
    *load() {
      if (made) return
      const tex = gl.createTexture()!, frame = gl.createFramebuffer(), p = pass(gl, FULL, THREADS)
      openTexture(gl, tex)
      gl.texStorage2D(gl.TEXTURE_2D, Math.log2(WIDE) + 1, gl.RG8, WIDE, WIDE)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
      yield* compiled(gl)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      gl.viewport(0, 0, WIDE, WIDE)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      whole(gl)
      p.use()
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      openTexture(gl, tex)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(frame)
      p.dispose()
      made = tex
    },
    dispose() { gl.deleteTexture(made); made = null },
  }
}
