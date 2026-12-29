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

// 预先绘制 0～255 的字形。缩小时按显示尺寸缓存，避免每帧排版 307200 次。
function createDigits(size: number) {
  const atlas = document.createElement('canvas')
  atlas.width = 256 * 32
  atlas.height = 32
  const ctx = atlas.getContext('2d')!
  ctx.font = 'bold 16px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#090f10'
  ctx.fillRect(0, 0, atlas.width, atlas.height)
  for (let value = 0; value < 256; value++) {
    ctx.fillStyle = `rgba(218, 255, 244, ${0.32 + 0.68 * value / 255})`
    ctx.fillText(String(value), value * 32 + 16, 16)
  }

  const digits = document.createElement('canvas')
  digits.width = 256 * size
  digits.height = size
  const scaled = digits.getContext('2d')!
  scaled.imageSmoothingQuality = 'high'
  scaled.drawImage(atlas, 0, 0, digits.width, digits.height)
  return new Uint32Array(scaled.getImageData(0, 0, digits.width, size).data.buffer)
}

export function createMatrixRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const output = ctx.createImageData(canvas.width, canvas.height)
  const pixels = new Uint32Array(output.data.buffer)
  const cache = new Map<number, Uint32Array>()

  return function drawGrayMatrix(frame: ImageData, view: { zoom: number, x: number, y: number }) {
    const cell = canvas.width * view.zoom / frame.width
    const size = Math.min(32, Math.ceil(cell))
    if (!cache.has(size)) cache.set(size, createDigits(size))
    const digits = cache.get(size)!
    // 只遍历屏幕上的像素。每个 32 位数复制一个完整的 RGBA 像素。
    const columns = new Uint16Array(canvas.width)
    const offsets = new Uint8Array(canvas.width)
    for (let x = 0; x < canvas.width; x++) {
      const column = view.x + (x + 0.5) / cell
      columns[x] = Math.floor(column)
      offsets[x] = Math.floor((column % 1) * size)
    }
    for (let y = 0; y < canvas.height; y++) {
      const row = view.y + (y + 0.5) / cell
      const source = Math.floor(row) * frame.width
      const digitRow = Math.floor((row % 1) * size) * size * 256
      const target = y * canvas.width
      for (let x = 0; x < canvas.width; x++) {
        const value = frame.data[(source + columns[x]) * 4]
        pixels[target + x] = digits[digitRow + value * size + offsets[x]]
      }
    }
    ctx.putImageData(output, 0, 0)
  }
}
