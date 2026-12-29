import { computed, ref, type Ref } from 'vue'

export function useRelativeDisplacement(browY: Ref<number | null>, eyeY: Ref<number | null>) {
  const baseline = ref<{ brow: number, gap: number } | null>(null)
  // 同一帧中，眉毛和眼睛共同的上下平移量在相减时抵消。
  const gap = computed(() => eyeY.value === null || browY.value === null
    ? null : eyeY.value - browY.value)

  function calibrate() {
    if (browY.value !== null && gap.value !== null) {
      baseline.value = { brow: browY.value, gap: gap.value }
    }
  }

  const absolute = computed(() => baseline.value && browY.value !== null
    ? baseline.value.brow - browY.value : null)
  const relative = computed(() => baseline.value && gap.value !== null
    ? gap.value - baseline.value.gap : null)

  return { baseline, gap, calibrate, absolute, relative }
}
