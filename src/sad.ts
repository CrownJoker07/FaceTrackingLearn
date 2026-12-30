// 两幅灰度图尺寸相同，RGB 三个通道相等，每个像素只比较一次。
export function calculateSad(reference: ImageData, current: ImageData, difference: ImageData) {
  let sum = 0
  const pixels = difference.data
  for (let i = 0; i < current.data.length; i += 4) {
    const delta = Math.abs(reference.data[i] - current.data[i])
    sum += delta
    pixels[i] = pixels[i + 1] = pixels[i + 2] = delta
    pixels[i + 3] = 255
  }
  return sum
}
