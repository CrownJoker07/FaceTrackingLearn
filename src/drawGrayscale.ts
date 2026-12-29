export function drawGrayscale(frame: ImageData, ctx: CanvasRenderingContext2D) {
  const { data } = frame
  for (let i = 0; i < data.length; i += 4) {
    const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
    // 三个颜色通道写入同一个灰度值，保留透明度。
    data[i] = data[i + 1] = data[i + 2] = gray
  }
  ctx.putImageData(frame, 0, 0)
}
