import { width, height } from '../../composables/useCamera'
import { skinRanges } from '../../composables/session'
import { createSkinMasks } from '../22-skin-detection/skinDetection'
import { analyzeComponents } from '../23-cca/connectedComponents'
import { morphology } from '../24-morphology/morphology'
import { filterFaces } from './geometry'

// 每次进入课程时分配一次缓冲区，逐帧复用第 22～25 步的处理流程。
export function useFaceDetection() {
  const masks = Array.from({ length: 3 }, () => new ImageData(width, height))
  const temp = new ImageData(width, height)
  const cleaned = new ImageData(width, height)
  const labels = new Uint32Array(width * height)
  const queue = new Uint32Array(width * height)

  return function detectFaces(frame: ImageData) {
    createSkinMasks(frame, masks, skinRanges.value)
    // 沿用第 24 步的开运算和闭运算。
    morphology(masks[2], temp, 'erode')
    morphology(temp, cleaned, 'dilate')
    morphology(cleaned, temp, 'dilate')
    morphology(temp, cleaned, 'erode')

    const { regions, largest } = analyzeComponents(cleaned, labels, queue)
    const { candidates, best } = filterFaces(regions, width * height)
    return { regions, largest, candidates, best }
  }
}
