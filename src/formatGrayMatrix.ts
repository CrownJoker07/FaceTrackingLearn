export function formatGrayMatrix(frame: ImageData) {
  const { data, width } = frame
  let matrix = ''
  for (let i = 0; i < data.length; i += 4) {
    // 灰度图的 RGB 相等，读取第一个通道即可。
    const separator = (i / 4 + 1) % width === 0 ? '\n' : ' '
    matrix += String(data[i]).padStart(3) + separator
  }
  return matrix
}
