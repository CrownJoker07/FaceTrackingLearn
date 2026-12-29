import { computed, ref, shallowRef } from 'vue'

export function useEma() {
  const alpha = ref(0.2)
  const history = shallowRef<{ raw: number, smooth: number }[]>([])
  const latest = computed(() => history.value.at(-1))
  const previous = computed(() => history.value.at(-2))
  const capacity = 180

  function clear() {
    if (history.value.length) history.value = []
  }

  function sample(raw: number | null) {
    if (raw === null) return clear()
    // 第一次直接采用实测值，之后每次只用上一轮的平滑值。
    const last = latest.value
    const smooth = last ? alpha.value * raw + (1 - alpha.value) * last.smooth : raw
    history.value = [...history.value.slice(1 - capacity), { raw, smooth }]
  }

  // 两条线共用以零为中心的纵轴，最新采样始终在最右侧。
  const limit = computed(() => {
    const peak = history.value.reduce((max, point) =>
      Math.max(max, Math.abs(point.raw), Math.abs(point.smooth)), 0)
    return Math.max(5, Math.ceil(peak / 5) * 5)
  })
  function points(key: 'raw' | 'smooth', scale: number) {
    return history.value.map((point, i) => {
      const x = capacity - history.value.length + i
      const y = 50 - point[key] / scale * 50
      return x + ',' + y
    }).join(' ')
  }

  return { alpha, latest, previous, sample, clear, limit, points, capacity }
}
