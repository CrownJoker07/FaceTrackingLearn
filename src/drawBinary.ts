export function drawBinary(frame: ImageData, ctx: CanvasRenderingContext2D, threshold: number) {
  const { data } = frame
  for (let i = 0; i < data.length; i += 4) {
    // 灰度图的 RGB 相等，读取其中一个通道与阈值比较。
    const value = data[i] < threshold ? 0 : 255
    data[i] = data[i + 1] = data[i + 2] = value
  }
  ctx.putImageData(frame, 0, 0)
}
