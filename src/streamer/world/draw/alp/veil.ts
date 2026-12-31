// The thin cloud high over the alp: threads of ice, each drawn out along the way the wind goes there. Made once: g is where there is any, r the threads in it.
import { FULL, openTexture, pass, whole, type GL } from '../gpu'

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
float grain(vec2 p){ return .5+.55*soft_(p*vec2(24.,70.),vec2(24.,70.))+.4*soft_(p*vec2(47.,151.),vec2(47.,151.))+.25*soft_(p*vec2(90.,240.),vec2(90.,240.)); }
void main(){
  float sum=0., all=0.;
  for(int way=0;way<2;way++){
    vec2 p=uv;
    for(int i=0;i<30;i++){
      float a=.55*soft_(p*3.,vec2(3.))+.35*soft_(p*7.+.3,vec2(7.));
      p+=(way==0?1.:-1.)*vec2(cos(a),sin(a))*.0042;
      float w=1.-float(i)/30.;
      sum+=grain(p)*w; all+=w;
    }
  }
  float threads=clamp((sum/all-.5)*2.9+.5,0.,1.);
  vec2 q=uv+.05*vec2(soft_(uv*5.,vec2(5.)),soft_(uv*5.+.5,vec2(5.)));
  float where_=.5+.75*soft_(q*vec2(2.,4.),vec2(2.,4.))+.4*soft_(q*vec2(5.,9.)+.2,vec2(5.,9.))+.2*soft_(q*vec2(11.,23.)+.2,vec2(11.,23.));
  color=vec4(threads,clamp(where_,0.,1.),0.,1.);
}`

export function veil(gl: GL): { picture(): WebGLTexture | null; load(): Generator<void>; dispose(): void } {
  let made: WebGLTexture | null = null
  return {
    picture: () => made,
    *load() {
      if (made) return
      const tex = gl.createTexture()!, frame = gl.createFramebuffer(), p = pass(gl, FULL, THREADS)
      openTexture(gl, tex)
      gl.texStorage2D(gl.TEXTURE_2D, Math.log2(WIDE) + 1, gl.RG8, WIDE, WIDE)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
      while (!p.ready()) yield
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
