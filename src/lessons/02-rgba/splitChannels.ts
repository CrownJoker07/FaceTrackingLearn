export function splitChannels(frame: ImageData, images: ImageData[]) {
  const { data } = frame

  for (const [channel, image] of images.entries()) {
    for (let i = 0; i < data.length; i += 4) {
      image.data[i + channel] = data[i + channel]
      image.data[i + 3] = 255
    }
  }
}
