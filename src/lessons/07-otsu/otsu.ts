export type Method = 'balance' | 'gap' | 'within' | 'between'

export function scoreThresholds(counts: Uint32Array, method: Method) {
  const scores = new Float64Array(256)
  const total = counts.reduce((sum, n) => sum + n, 0)
  const sum = counts.reduce((sum, n, gray) => sum + n * gray, 0)
  const squares = method === 'within' ? counts.reduce((s, n, g) => s + n * g * g, 0) : 0
  let darkCount = 0
  let darkSum = 0
  let darkSquares = 0
  // 有效阈值从最小灰度 + 1 到最大灰度，区间外有一组为空。
  const first = counts.findIndex(n => n > 0) + 1
  let last = 255
  while (last > 0 && !counts[last]) last--

  for (let t = 1; t <= last; t++) {
    const g = t - 1
    darkCount += counts[g]
    darkSum += counts[g] * g
    if (!darkCount) continue
    const lightCount = total - darkCount
    const darkMean = darkSum / darkCount
    const lightMean = (sum - darkSum) / lightCount
    const balance = (darkCount / total) * (lightCount / total)
    const gap = Math.abs(lightMean - darkMean)
    if (method === 'balance') scores[t] = balance
    if (method === 'gap') scores[t] = gap
    if (method === 'between') scores[t] = balance * gap ** 2
    if (method === 'within') {
      // 方差 = 平方的均值 − 均值的平方。
      darkSquares += counts[g] * g * g
      const v0 = darkSquares / darkCount - darkMean ** 2
      const v1 = (squares - darkSquares) / lightCount - lightMean ** 2
      scores[t] = (darkCount * v0 + lightCount * v1) / total
    }
  }
  return { scores, first, last, minimize: method === 'within' }
}

export function bestThreshold(result: ReturnType<typeof scoreThresholds>, through: number) {
  const { first, last, scores, minimize } = result
  const limit = Math.min(last, through)
  if (!first || first > limit) return null
  let best = first
  for (let t = first + 1; t <= limit; t++) {
    if (minimize ? scores[t] < scores[best] : scores[t] > scores[best]) best = t
  }
  // 连续阈值并列时，取第一个最优区间的中点。
  let end = best
  while (end < limit && scores[end + 1] === scores[best]) end++
  return Math.floor((best + end) / 2)
}

export function otsu(counts: Uint32Array) {
  const result = scoreThresholds(counts, 'between')
  return { scores: result.scores, threshold: bestThreshold(result, 255) }
}
