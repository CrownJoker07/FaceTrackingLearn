export function drawChannels(frame: ImageData, contexts: CanvasRenderingContext2D[]) {
  const { data, width, height } = frame
  const image = new ImageData(width, height)

  for (const [channel, ctx] of contexts.entries()) {
    for (let i = 0; i < data.length; i += 4) {
      const value = data[i + channel]
      // RGB 只点亮对应的颜色，A 用三个相同的分量显示灰度。
      image.data[i] = channel === 0 || channel === 3 ? value : 0
      image.data[i + 1] = channel === 1 || channel === 3 ? value : 0
      image.data[i + 2] = channel === 2 || channel === 3 ? value : 0
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  }

  const center = (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4
  return data.slice(center, center + 4).join(', ')
}
