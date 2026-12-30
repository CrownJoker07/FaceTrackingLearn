import { ref, computed } from 'vue'
import { width, height } from '../../composables/useCamera'

export const point = ref({ x: 320, y: 240 })
export const column = computed(() => point.value.x)
export const row = computed(() => point.value.y)
export const pixelStyle = computed(() => ({
  '--x': (column.value + 0.5) / width * 100 + '%',
  '--y': (row.value + 0.5) / height * 100 + '%',
}))

export function pickPixel(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
  const x = Math.min(width - 1, Math.floor((event.clientX - rect.left) * width / rect.width))
  const y = Math.min(height - 1, Math.floor((event.clientY - rect.top) * height / rect.height))
  point.value = { x, y }
}
