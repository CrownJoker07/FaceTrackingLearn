// 达到上限才进入抬眉状态，回落到下限才退出。中间区域沿用上次状态。
export function updateBrowState(
  displacement: number,
  wasRaised: boolean,
  upper: number,
  lower: number,
) {
  if (displacement >= upper) return true
  if (displacement <= lower) return false
  return wasRaised
}
