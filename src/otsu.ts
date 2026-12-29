export function otsu(counts: Uint32Array) {
  const scores = new Float64Array(256)
  const total = counts.reduce((sum, n) => sum + n, 0)
  const sum = counts.reduce((sum, n, gray) => sum + n * gray, 0)
  let darkCount = 0
  let darkSum = 0
  let threshold = 0

  // 与二值化共用 gray < t 的规则。每次只把灰度 t - 1 加入暗组。
  for (let t = 1; t <= 255; t++) {
    darkCount += counts[t - 1]
    darkSum += counts[t - 1] * (t - 1)
    const lightCount = total - darkCount
    if (!darkCount || !lightCount) continue

    const darkMean = darkSum / darkCount
    const lightMean = (sum - darkSum) / lightCount
    scores[t] = (darkCount / total) * (lightCount / total) * (darkMean - lightMean) ** 2
    if (scores[t] > scores[threshold]) threshold = t
  }

  // 只有一种灰度时无法分组。连续阈值并列最高时取这一段的中点。
  if (!threshold) return { scores, threshold: null }
  let end = threshold
  while (end < 255 && scores[end + 1] === scores[threshold]) end++
  return { scores, threshold: Math.floor((threshold + end) / 2) }
}
