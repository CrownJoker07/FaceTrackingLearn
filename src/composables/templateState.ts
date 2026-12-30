import { watch, shallowRef } from 'vue'
import type { trackRegion } from '../lessons/19-dynamic-roi/dynamicRoi'
import type { matchTemplate } from '../lessons/18-template-matching/templateMatching'
import { useRegion } from '../lessons/08-roi/roi'
import { width, height } from './useCamera'

export const templateBox = useRegion(width, height)
export const origin = templateBox.region
export const match = shallowRef<ReturnType<typeof matchTemplate> | ReturnType<typeof trackRegion>>()
export const template = shallowRef<ImageData>()
watch(origin, () => {
  template.value = undefined
  match.value = undefined
}, { flush: 'sync' })
