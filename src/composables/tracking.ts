import { ref, computed, watch } from 'vue'
import { updateBrowState } from '../lessons/14-hysteresis/hysteresis'
import { isBrowRaised } from '../lessons/13-threshold/browThreshold'
import { useEma } from '../lessons/12-ema/ema'
import { useRelativeDisplacement } from '../lessons/11-relative-displacement/relativeDisplacement'
import { useDisplacement } from '../lessons/10-displacement/displacement'
import { useRegion } from '../lessons/08-roi/roi'
import { width, height } from './useCamera'
import { step } from './session'

export const browBox = useRegion(width, height)
export const eyeBox = useRegion(width, height)
export const region = browBox.region
export const eye = eyeBox.region
export const editingEye = ref(false)
export const localThreshold = ref<number | null>(null)
export const browY = ref<number | null>(null)
export const currentY = computed(() => region.value && browY.value !== null ? region.value.y + browY.value : null)
export const { baseline, displacement } = useDisplacement(currentY)
export const eyeY = ref<number | null>(null)
export const { baseline: reference, gap, calibrate, absolute, relative } = useRelativeDisplacement(currentY, eyeY)
export const { alpha, latest, previous, sample, clear, limit, points, capacity } = useEma()
export const browThreshold = ref(5)
export const upper = ref(5)
export const lower = ref(2)
export const entryThreshold = computed(() => step.value >= 14 ? upper.value : browThreshold.value)
export const raised = ref<boolean | null>(null)
export const chartLimit = computed(() => step.value >= 13
  ? Math.max(limit.value, Math.ceil((entryThreshold.value + 1) / 5) * 5)
  : limit.value)

export function watchTracking() {
  watch(step, () => { editingEye.value = !!region.value })
  watch([step, latest, entryThreshold, lower], (_, [previousStep]) => {
    const prior = raised.value
    const value = latest.value?.smooth
    if (step.value >= 14 && value !== undefined) {
      raised.value = updateBrowState(value, previousStep >= 14 && prior === true, upper.value, lower.value)
    } else {
      raised.value = step.value === 13 ? isBrowRaised(value, browThreshold.value) : null
    }
  })
  watch(reference, clear)
  watch(step, () => {
    if (step.value < 12) clear()
  })
  watch([region, eye], () => {
    reference.value = null
    eyeY.value = null
  })
  watch(region, () => {
    baseline.value = null
    browY.value = null
  })
}
