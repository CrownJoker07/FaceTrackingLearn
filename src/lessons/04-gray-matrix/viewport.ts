import { width, height } from '../../composables/useCamera'
import { reactive } from 'vue'

// x、y 是可见区域左上角在原图中的坐标。
export function useMatrixView(width: number, height: number) {
  const view = reactive({ zoom: 1, x: 0, y: 0 })
  let drag: { id: number, x: number, y: number } | undefined

  function moveTo(x: number, y: number) {
    view.x = Math.max(0, Math.min(x, width - width / view.zoom))
    view.y = Math.max(0, Math.min(y, height - height / view.zoom))
  }

  function zoomAt(event: WheelEvent) {
    const rect = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1)
    const previous = view.zoom
    view.zoom = Math.max(1, Math.min(128, previous * Math.exp(-delta * 0.003)))
    // 保持鼠标下方的像素位置不变。
    const shift = 1 / previous - 1 / view.zoom
    moveTo(view.x + (event.clientX - rect.left) / rect.width * width * shift,
           view.y + (event.clientY - rect.top) / rect.height * height * shift)
  }

  function startDrag(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    const canvas = event.currentTarget as HTMLCanvasElement
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function pan(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return
    const rect = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
    moveTo(view.x - (event.clientX - drag.x) * width / rect.width / view.zoom,
           view.y - (event.clientY - drag.y) * height / rect.height / view.zoom)
    drag.x = event.clientX
    drag.y = event.clientY
  }

  function endDrag() {
    drag = undefined
  }

  function reset() {
    view.zoom = 1
    moveTo(0, 0)
  }

  return { view, zoomAt, startDrag, pan, endDrag, reset }
}

export const { view, zoomAt, startDrag, pan, endDrag, reset } = useMatrixView(width, height)
