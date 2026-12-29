export function drawChannels(frame: ImageData, contexts: CanvasRenderingContext2D[]) {
  const { data, width, height } = frame
  const image = new ImageData(width, height)

  for (const [channel, ctx] of contexts.entries()) {
    for (let i = 0; i < data.length; i += 4) {
      const value = data[i + channel]
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value
      // 用不透明的灰度图显示通道值，包括 A 通道。
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
  }

  const center = (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4
  return data.slice(center, center + 4).join(', ')
}
