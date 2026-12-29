export function grayValue(data: Uint8ClampedArray, i: number) {
  return Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
}

export function drawImages(
  frame: ImageData,
  colorCtx: CanvasRenderingContext2D,
  grayCtx: CanvasRenderingContext2D,
) {
  colorCtx.putImageData(frame, 0, 0)

  const { data } = frame
  for (let i = 0; i < data.length; i += 4) {
    const gray = grayValue(data, i)
    data[i] = data[i + 1] = data[i + 2] = gray
  }
  grayCtx.putImageData(frame, 0, 0)
}
