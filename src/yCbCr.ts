// 全范围 YCbCr，采用 BT.601 的亮度权重。中性灰的两个色差都为 128。
export function rgbToYCbCr(r: number, g: number, b: number) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
  // 纯蓝的 Cb 和纯红的 Cr 可达到 255.5，取整后限制在 8 位范围内。
  return [Math.round(y), Math.min(255, Math.round(cb)), Math.min(255, Math.round(cr))]
}

export function drawYCbCr(frame: ImageData, contexts: CanvasRenderingContext2D[], images: ImageData[]) {
  contexts[0].putImageData(frame, 0, 0)
  const { data } = frame
  for (let i = 0; i < data.length; i += 4) {
    const values = rgbToYCbCr(data[i], data[i + 1], data[i + 2])
    for (let channel = 0; channel < 3; channel++) {
      // 用灰阶显示通道大小，越亮表示数值越大。
      const out = images[channel].data
      out[i] = out[i + 1] = out[i + 2] = values[channel]
      out[i + 3] = data[i + 3]
    }
  }
  images.forEach((image, i) => contexts[i + 1].putImageData(image, 0, 0))
}
