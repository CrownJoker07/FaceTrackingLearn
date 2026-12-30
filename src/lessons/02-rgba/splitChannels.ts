export function splitChannels(frame: ImageData, images: ImageData[]) {
  const { data } = frame

  for (const [channel, image] of images.entries()) {
    for (let i = 0; i < data.length; i += 4) {
      const value = data[i + channel]
      // RGB 只点亮对应的颜色，A 用三个相同的分量显示灰度。
      image.data[i] = channel === 0 || channel === 3 ? value : 0
      image.data[i + 1] = channel === 1 || channel === 3 ? value : 0
      image.data[i + 2] = channel === 2 || channel === 3 ? value : 0
      image.data[i + 3] = 255
    }
  }
}
