import type { Region } from '../23-cca/connectedComponents'

// 正面人脸的教学用估计值，左右按画面方向区分。
export function estimateFeatures(face: Region) {
  const { x, y, width, height } = face
  const left = x + Math.round(width * 0.12)
  const right = x + Math.round(width * 0.54)
  const browY = y + Math.round(height * 0.22)
  const eyeY = y + Math.round(height * 0.36)
  const bottom = y + Math.round(height * 0.50)

  return {
    left, right, browY, eyeY,
    width: Math.round(width * 0.34),
    browHeight: eyeY - browY,
    eyeHeight: bottom - eyeY,
  }
}
