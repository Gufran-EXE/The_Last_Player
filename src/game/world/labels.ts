import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three'

/** A small pixel name-tag texture drawn on a canvas. No font downloads (tech.md section 2). */
export function makeLabelTexture(text: string, color: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 48
  const g = canvas.getContext('2d')
  if (g) {
    g.fillStyle = 'rgba(5, 6, 5, 0.55)'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.font = '36px VT323, monospace'
    g.fillStyle = color
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, canvas.width / 2, canvas.height / 2 + 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.magFilter = NearestFilter
  texture.minFilter = NearestFilter
  texture.colorSpace = SRGBColorSpace
  return texture
}
