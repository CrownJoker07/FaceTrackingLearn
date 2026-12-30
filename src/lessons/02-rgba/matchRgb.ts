// 三个通道都在容差内才匹配。A 表示不透明度，不参与颜色比较。
export function matchRgb(frame: ImageData, mask: ImageData, sample: number[], tolerance: number) {
  const [r, g, b] = sample
  const { data } = frame
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    const match = Math.abs(data[i] - r) <= tolerance
      && Math.abs(data[i + 1] - g) <= tolerance
      && Math.abs(data[i + 2] - b) <= tolerance
    if (match) count++
    const value = match ? 255 : 0
    mask.data[i] = mask.data[i + 1] = mask.data[i + 2] = value
    mask.data[i + 3] = 255
  }
  return count
}
