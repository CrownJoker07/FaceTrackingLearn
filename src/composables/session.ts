import { ref } from 'vue'

// 切换课程时保留用户的选择和参数。
// 前言不占用课程编号。
export const step = ref(-1)
export const threshold = ref(100)
export const automatic = ref(true)
export const samples = ref<{ x: number, y: number }[]>([])
export const skinRanges = ref({ Cb: { min: 77, max: 127 }, Cr: { min: 133, max: 173 } })
