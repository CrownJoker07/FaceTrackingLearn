export function countGrayValues(frame: ImageData) {
  const counts = new Uint32Array(256)
  addPixels(frame, counts, 0, frame.width * frame.height)
  return counts
}

export function addPixels(frame: ImageData, counts: Uint32Array, start: number, end: number) {
  // 灰度图的三个颜色通道相等，每个像素只计一次。
  for (let i = start * 4; i < end * 4; i += 4) {
    const gray = frame.data[i]
    counts[gray]++
  }
}
