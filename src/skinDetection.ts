import { rgbToYCbCr } from './yCbCr'

interface Range {
  min: number
  max: number
}

export function drawSkinMasks(
  frame: ImageData,
  contexts: CanvasRenderingContext2D[],
  masks: ImageData[],
  ranges: { Cb: Range, Cr: Range },
) {
  const { data } = frame
  const { min: cbMin, max: cbMax } = ranges.Cb
  const { min: crMin, max: crMax } = ranges.Cr
  const [cbMask, crMask, skinMask] = masks
  contexts[0].putImageData(frame, 0, 0)

  for (let i = 0; i < data.length; i += 4) {
    const [, cb, cr] = rgbToYCbCr(data[i], data[i + 1], data[i + 2])
    const cbPass = cbMin <= cb && cb <= cbMax
    const crPass = crMin <= cr && cr <= crMax
    // 只有两个色差都在范围内，最终掩膜才保留这个像素。
    const skin = cbPass && crPass
    for (let c = i; c < i + 3; c++) {
      cbMask.data[c] = cbPass ? 255 : 0
      crMask.data[c] = crPass ? 255 : 0
      skinMask.data[c] = skin ? 255 : 0
    }
    cbMask.data[i + 3] = crMask.data[i + 3] = skinMask.data[i + 3] = 255
  }
  masks.forEach((mask, i) => contexts[i + 1].putImageData(mask, 0, 0))
}
