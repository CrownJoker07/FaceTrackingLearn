// 每行的黑色像素数决定横条长度，也决定这一行在平均位置中的权重。
export function horizontalProjection(frame: ImageData) {
  const { width, height, data } = frame
  const counts = new Uint16Array(height)
  let total = 0
  let weightedSum = 0
  for (let y = 0; y < height; y++) {
    let count = 0
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4] === 0) count++
    }
    counts[y] = count
    total += count
    weightedSum += y * count
  }

  return { counts, center: total === 0 ? null : weightedSum / total }
}
