import { computed, ref, type Ref } from 'vue'

export function useDisplacement(currentY: Ref<number | null>) {
  const baseline = ref<number | null>(null)
  // 图像的 y 轴向下，抬眉时当前位置变小，位移为正。
  const displacement = computed(() => {
    if (baseline.value === null || currentY.value === null) return null
    return baseline.value - currentY.value
  })
  return { baseline, displacement }
}
