import type { Region } from '../23-cca/connectedComponents'

// 教学用的经验范围，面积按整帧的比例计算。
export const minAreaFraction = 0.01
export const minRatio = 0.5
export const maxRatio = 1.2
export const minFill = 0.4

export function filterFaces(regions: Region[], frameArea: number) {
  const candidates: Region[] = []
  let best: Region | null = null
  for (const region of regions) {
    if (region.area < frameArea * minAreaFraction) continue

    const ratio = region.width / region.height
    if (ratio < minRatio || ratio > maxRatio) continue

    const fill = region.area / (region.width * region.height)
    if (fill < minFill) continue

    candidates.push(region)
    if (!best || region.area > best.area) best = region
  }
  return { candidates, best }
}
