import { grayValue } from './drawImages'

export function formatPixelValues(frame: ImageData, channel: number) {
  const { data, width } = frame
  let colors = ''
  let grays = ''

  for (let i = 0; i < data.length; i += 4) {
    const separator = (i / 4 + 1) % width === 0 ? '\n' : ' '
    colors += String(data[i + channel]).padStart(3) + separator
    grays += String(grayValue(data, i)).padStart(3) + separator
  }
  return { colors, grays }
}
