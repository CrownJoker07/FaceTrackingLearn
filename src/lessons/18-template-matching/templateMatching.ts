import type { Region } from '../08-roi/roi'

export const searchRadius = 16

// 搜索框包含所有候选块，靠近边缘时裁到画面内。
export function matchTemplate(frame: ImageData, template: ImageData, origin: Region) {
  const { width, height } = template
  const left = Math.max(0, origin.x - searchRadius)
  const top = Math.max(0, origin.y - searchRadius)
  const right = Math.min(frame.width - width, origin.x + searchRadius)
  const bottom = Math.min(frame.height - height, origin.y + searchRadius)

  function sadAt(x: number, y: number, best: number) {
    let sum = 0
    for (let row = 0; row < height; row++) {
      const start = ((y + row) * frame.width + x) * 4
      const offset = row * width * 4
      for (let i = 0; i < width * 4; i += 4) {
        sum += Math.abs(frame.data[start + i] - template.data[offset + i])
      }
      // 差值非负，已达到当前最小值就无需再算剩下的行。
      if (sum >= best) break
    }
    return sum
  }

  // 先比较原位置，画面静止或整片同色时优先留在原处。
  let x = origin.x
  let y = origin.y
  let sad = sadAt(x, y, Infinity)
  for (let row = top; row <= bottom && sad > 0; row++) {
    for (let col = left; col <= right && sad > 0; col++) {
      if (col === origin.x && row === origin.y) continue
      const score = sadAt(col, row, sad)
      if (score < sad) {
        sad = score
        x = col
        y = row
      }
    }
  }
  return {
    x, y, sad,
    search: { x: left, y: top, width: right - left + width, height: bottom - top + height },
  }
}
