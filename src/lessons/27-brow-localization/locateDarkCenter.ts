import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { otsu } from '../07-otsu/otsu'
import { cropRegion, type Region } from '../08-roi/roi'
import { horizontalProjection } from '../09-horizontal-projection/horizontalProjection'

export function locateDarkCenter(frame: ImageData, roi: Region) {
  const mask = cropRegion(frame, roi)
  toGrayscale(mask)
  const { threshold } = otsu(countGrayValues(mask))
  // 整个框只有一种灰度，无法区分明暗区域。
  if (threshold === null) return null

  binarize(mask, threshold)
  const { counts, center } = horizontalProjection(mask)
  if (center === null) return null
  return { mask, counts, threshold, y: roi.y + center }
}
