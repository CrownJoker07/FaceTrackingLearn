// 没有有效位移时暂停判定，避免把信号丢失当成放下眉毛。
export function isBrowRaised(displacement: number | undefined, threshold: number) {
  if (displacement === undefined) return null
  return displacement >= threshold
}
