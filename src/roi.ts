import { ref } from 'vue'
import { drawGrayscale } from './drawGrayscale'
import { countGrayValues } from './histogram'
import { otsu } from './otsu'
import { drawBinary } from './drawBinary'

export interface Region {
  x: number
  y: number
  width: number
  height: number
}

export function useRegion(width: number, height: number) {
  const region = ref<Region>()
  let start: { id: number, x: number, y: number } | undefined

  // 将页面坐标换算成原图的像素边界，拖到画面外时停在边缘。
  function position(event: PointerEvent) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = Math.round((event.clientX - rect.left) * width / rect.width)
    const y = Math.round((event.clientY - rect.top) * height / rect.height)
    return { x: Math.max(0, Math.min(width, x)), y: Math.max(0, Math.min(height, y)) }
  }

  function begin(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    const surface = event.currentTarget as HTMLElement
    surface.setPointerCapture(event.pointerId)
    start = { id: event.pointerId, ...position(event) }
  }

  function select(event: PointerEvent) {
    if (start?.id !== event.pointerId) return
    const { x, y } = position(event)
    if (x === start.x || y === start.y) return
    region.value = {
      x: Math.min(start.x, x),
      y: Math.min(start.y, y),
      width: Math.abs(x - start.x),
      height: Math.abs(y - start.y),
    }
  }

  function end() {
    start = undefined
  }

  return { region, begin, select, end }
}

export function drawRegion(
  source: CanvasRenderingContext2D,
  region: Region,
  color: CanvasRenderingContext2D,
  gray: CanvasRenderingContext2D,
  binary: CanvasRenderingContext2D,
) {
  const { x, y, width, height } = region
  for (const { canvas } of [color, gray, binary]) {
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
  }

  const crop = source.getImageData(x, y, width, height)
  color.putImageData(crop, 0, 0)
  drawGrayscale(crop, gray)
  const { threshold } = otsu(countGrayValues(crop))
  drawBinary(crop, binary, threshold ?? 0)
  return { threshold, binaryFrame: crop }
}
