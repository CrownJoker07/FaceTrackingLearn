// 每行的黑色像素数决定横条长度，也决定这一行在平均位置中的权重。
export function drawHorizontalProjection(frame: ImageData, plot: CanvasRenderingContext2D) {
  const { width, height, data } = frame
  if (plot.canvas.width !== width) plot.canvas.width = width
  if (plot.canvas.height !== height) plot.canvas.height = height
  plot.clearRect(0, 0, width, height)
  plot.fillStyle = '#63efda'

  let total = 0
  let weightedSum = 0
  for (let y = 0; y < height; y++) {
    let count = 0
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4] === 0) count++
    }
    plot.fillRect(0, y, count, 1)
    total += count
    weightedSum += y * count
  }

  if (total === 0) return null
  return weightedSum / total
}
