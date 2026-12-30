<script setup lang="ts">
import { step } from '../composables/session'
import { onMounted, useTemplateRef } from 'vue'
import PixelAxes from './PixelAxes.vue'
import { onFrame, width, height } from '../composables/useCamera'
import { pickPixel, pixelStyle } from '../lessons/01-pixel/pixel'

const props = defineProps<{
  labels: string[]
  images: (frame: ImageData) => ImageData[]
}>()
const first = useTemplateRef('first')
const second = useTemplateRef('second')
const third = useTemplateRef('third')
const fourth = useTemplateRef('fourth')
let contexts: CanvasRenderingContext2D[]
onMounted(() => {
  contexts = [first, second, third, fourth].map(canvas => canvas.value!.getContext('2d')!)
})
onFrame(frame => {
  const images = props.images(frame)
  images.forEach((image, i) => contexts[i].putImageData(image, 0, 0))
})
</script>

<template>
  <div class="frame channels" :class="'step-' + step" :style="pixelStyle">
    <div class="channel"><canvas @click="pickPixel" ref="first" :width="width" :height="height"></canvas><b>{{ labels[0] }}</b><PixelAxes :x="0" :y="0" /></div>
    <div class="channel"><canvas @click="pickPixel" ref="second" :width="width" :height="height"></canvas><b>{{ labels[1] }}</b><PixelAxes :x="0" :y="0" /></div>
    <div class="channel"><canvas @click="pickPixel" ref="third" :width="width" :height="height"></canvas><b>{{ labels[2] }}</b><PixelAxes :x="0" :y="0" /></div>
    <div class="channel"><canvas @click="pickPixel" ref="fourth" :width="width" :height="height"></canvas><b>{{ labels[3] }}</b><PixelAxes :x="0" :y="0" /></div>
  </div>
</template>

<style scoped>
.channel { transform: scale(.5); }
.channel .axes { font-size: 22px; }
.channel > b { position: absolute; bottom: 3%; right: 3%; padding: 6px 14px; background: #080c0ee6; border-radius: 8px; font: bold 28px monospace; }
.channels .channel:nth-child(1) { transform: translate(-25.5%, -25.5%) scale(.49); }
.channels .channel:nth-child(2) { transform: translate(25.5%, -25.5%) scale(.49); }
.channels .channel:nth-child(3) { transform: translate(-25.5%, 25.5%) scale(.49); }
.channels .channel:nth-child(4) { transform: translate(25.5%, 25.5%) scale(.49); }
:is(.step-21, .step-22) .channel canvas { pointer-events: auto; cursor: crosshair; }
:is(.step-21, .step-22) .channel > b { pointer-events: none; font-size: clamp(20px, 3cqw, 28px); }
</style>
