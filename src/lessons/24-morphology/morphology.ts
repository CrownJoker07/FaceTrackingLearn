// 输入是黑白掩膜，只需读取红色通道。输出写到另一张图，避免影响邻居。
export function morphology(input: ImageData, output: ImageData, operation: 'erode' | 'dilate') {
  const { data, width, height } = input
  const result = output.data
  // 腐蚀时遇到黑点就变黑，膨胀时遇到白点就变白。
  const decisive = operation === 'erode' ? 0 : 255
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 255 - decisive
      // 边缘只检查画面内的邻居。
      for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
          if (data[(ny * width + nx) * 4] === decisive) {
            value = decisive
            break
          }
        }
        if (value === decisive) break
      }
      const i = (y * width + x) * 4
      result[i] = result[i + 1] = result[i + 2] = value
      result[i + 3] = 255
    }
  }
}
