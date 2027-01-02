import { openTexture, type GL } from '../gpu'
import { label } from './label'

export function printedLabel(gl: GL): WebGLTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d', { alpha: false })!
  c.fillStyle = '#FBF0D2'
  c.fillRect(0, 0, canvas.width, canvas.height)
  label(c, canvas.width)

  const t = gl.TEXTURE_2D, picture = gl.createTexture()!
  openTexture(gl, picture)
  gl.texImage2D(t, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  gl.generateMipmap(t)
  gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const ext = gl.getExtension('EXT_texture_filter_anisotropic')
  if (ext) {
    const limit = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
    gl.texParameterf(t, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, limit))
  }
  return picture
}
