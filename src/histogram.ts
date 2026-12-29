export function countGrayValues(frame: ImageData) {
  const counts = new Uint32Array(256)
  // 灰度图的三个颜色通道相等，每个像素只计一次。
  for (let i = 0; i < frame.data.length; i += 4) {
    const gray = frame.data[i]
    counts[gray]++
  }
  return counts
}
