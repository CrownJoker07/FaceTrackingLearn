export function drawGrayMatrix(frame: ImageData, ctx: CanvasRenderingContext2D) {
  const { data, width, height } = frame
  const cell = ctx.canvas.width / width
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.font = 'bold 16px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // 灰度图的三个通道相等。让数字的亮度也反映画面的明暗。
      const value = data[(y * width + x) * 4]
      ctx.fillStyle = `rgba(218, 255, 244, ${0.32 + 0.68 * value / 255})`
      ctx.fillText(String(value), (x + 0.5) * cell, (y + 0.5) * cell)
    }
  }
}
