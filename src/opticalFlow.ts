// Lucas–Kanade 光流：假设窗口内的像素一起平移，移动前后亮度近似不变。
const radius = 10
export const arrowScale = 6

export function estimateFlow(before: ImageData, after: ImageData, x: number, y: number) {
  const { width, height, data: a } = before
  const b = after.data
  const stride = width * 4
  const left = Math.max(1, x - radius)
  const right = Math.min(width - 2, x + radius)
  const top = Math.max(1, y - radius)
  const bottom = Math.min(height - 2, y + radius)

  let dx = 0
  let dy = 0
  // 每轮用当前位移对齐两帧，再求剩余的小位移。
  for (let iteration = 0; iteration < 6; iteration++) {
    const u = Math.floor(dx)
    const v = Math.floor(dy)
    const fx = dx - u
    const fy = dy - v
    if (left + u < 0 || right + u + 1 >= width || top + v < 0 || bottom + v + 1 >= height) return null

    let xx = 0, xy = 0, yy = 0, xt = 0, yt = 0
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const i = row * stride + col * 4
        const ix = (a[i + 4] - a[i - 4]) / 2
        const iy = (a[i + stride] - a[i - stride]) / 2
        // 用双线性插值读取下一帧中非整数坐标的亮度。
        const j = i + v * stride + u * 4
        const upper = b[j] * (1 - fx) + b[j + 4] * fx
        const lower = b[j + stride] * (1 - fx) + b[j + stride + 4] * fx
        const it = upper * (1 - fy) + lower * fy - a[i]
        xx += ix * ix
        xy += ix * iy
        yy += iy * iy
        xt += ix * it
        yt += iy * it
      }
    }

    // 最小二乘求解 Ix·Δx + Iy·Δy ≈ −It。平坦区和单一边缘缺少二维约束。
    const det = xx * yy - xy * xy
    const count = (right - left + 1) * (bottom - top + 1)
    if (det <= 4 * count * (xx + yy)) return null
    const sx = (xy * yt - yy * xt) / det
    const sy = (xy * xt - xx * yt) / det
    dx += sx
    dy += sy
    if (Math.hypot(dx, dy) > radius) return null
    if (Math.hypot(sx, sy) < 0.03) break
  }
  return { dx, dy, distance: Math.hypot(dx, dy) }
}

export function drawOpticalFlow(ctx: CanvasRenderingContext2D, before: ImageData, after: ImageData, point: { x: number, y: number }) {
  function arrow(x: number, y: number, motion: ReturnType<typeof estimateFlow>) {
    if (!motion || motion.distance < 0.3) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.atan2(motion.dy, motion.dx))
    const length = motion.distance * arrowScale
    const tip = Math.min(5, length / 2)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(length, 0)
    ctx.lineTo(length - tip, -tip)
    ctx.moveTo(length, 0)
    ctx.lineTo(length - tip, tip)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.lineWidth = 2
  ctx.shadowBlur = 3
  ctx.shadowColor = '#000'
  ctx.strokeStyle = '#63efda'
  for (let y = 16; y < before.height; y += 32) {
    for (let x = 16; x < before.width; x += 32) {
      arrow(x, y, estimateFlow(before, after, x, y))
    }
  }
  const { x, y } = point
  const selected = estimateFlow(before, after, x, y)
  ctx.strokeStyle = '#ff943d'
  ctx.strokeRect(x - radius, y - radius, radius * 2 + 1, radius * 2 + 1)
  arrow(x, y, selected)
  ctx.restore()
  return selected
}
