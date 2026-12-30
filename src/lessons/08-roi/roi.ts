import { ref } from 'vue'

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

export function cropRegion(frame: ImageData, region: Region) {
  const { x, y, width, height } = region
  const crop = new ImageData(width, height)
  for (let row = 0; row < height; row++) {
    const offset = ((y + row) * frame.width + x) * 4
    crop.data.set(frame.data.subarray(offset, offset + width * 4), row * width * 4)
  }
  return crop
}
