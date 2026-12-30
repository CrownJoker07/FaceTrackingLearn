export interface Region {
  area: number
  x: number
  y: number
  width: number
  height: number
}

// labels 和队列逐帧复用。编号 0 表示背景或尚未访问。
export function analyzeComponents(mask: ImageData, labels: Uint32Array, queue: Uint32Array) {
  const { data, width, height } = mask
  labels.fill(0)
  const regions: Region[] = []
  let largest: Region | null = null
  let tail = 0

  function enqueue(index: number) {
    if (labels[index] || data[index * 4] === 0) return
    labels[index] = regions.length + 1
    queue[tail++] = index
  }

  for (let start = 0; start < labels.length; start++) {
    if (labels[start] || data[start * 4] === 0) continue
    tail = 0
    enqueue(start)
    let minX = width, maxX = 0
    let minY = height, maxY = 0

    // 广度优先搜索。入队时就编号，每个白点只会入队一次。
    for (let head = 0; head < tail; head++) {
      const i = queue[head]
      const x = i % width
      const y = Math.floor(i / width)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)

      if (x > 0) enqueue(i - 1)
      if (x < width - 1) enqueue(i + 1)
      if (y > 0) enqueue(i - width)
      if (y < height - 1) enqueue(i + width)
    }

    // 队列长度就是这片区域的像素数，外接框包含两端的像素。
    const region = { area: tail, x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
    regions.push(region)
    if (!largest || region.area > largest.area) largest = region
  }
  return { count: regions.length, largest, regions }
}
