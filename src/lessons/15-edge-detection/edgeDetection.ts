// 上升沿只出现在 0 → 1 的瞬间。首次采样或信号恢复时没有上一帧可比较。
export function isRisingEdge(previous: boolean | null, current: boolean | null) {
  return previous === false && current === true
}
