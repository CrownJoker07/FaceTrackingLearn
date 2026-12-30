export function averageGray(r: number, g: number, b: number) {
  return Math.round((r + g + b) / 3)
}

export function weightedGray(r: number, g: number, b: number) {
  return Math.round(0.299 * r + 0.587 * g + 0.114 * b)
}

export function renderAverage(frame: ImageData, output: ImageData) {
  const { data } = frame
  const target = output.data
  for (let i = 0; i < data.length; i += 4) {
    const gray = averageGray(data[i], data[i + 1], data[i + 2])
    target[i] = target[i + 1] = target[i + 2] = gray
    target[i + 3] = data[i + 3]
  }
}

export function toGrayscale(frame: ImageData) {
  const { data } = frame
  for (let i = 0; i < data.length; i += 4) {
    const gray = weightedGray(data[i], data[i + 1], data[i + 2])
    // 三个颜色通道写入同一个灰度值，保留透明度。
    data[i] = data[i + 1] = data[i + 2] = gray
  }
}
