<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { toGrayscale } from './toGrayscale'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { samples } from '../../composables/session'
import { point, pickPixel, column, row, pixelStyle } from '../01-pixel/pixel'

const grayscale = useTemplateRef('grayscale')
const readings = ref<number[]>([])
const pixel = ref<number[]>([])
const gray = ref(0)

function samplePixel(event: MouseEvent) {
  pickPixel(event)
  if (samples.value.length === 2) samples.value = []
  samples.value.push(point.value)
}

onFrame((frame) => {
  const center = (row.value * width + column.value) * 4
  pixel.value = Array.from(frame.data.subarray(center, center + 4))
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  gray.value = frame.data[center]
  readings.value = samples.value.map(({ x, y }) => frame.data[(y * width + x) * 4])
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-3" :style="pixelStyle">
        <canvas class="gray" @click="samplePixel" ref="grayscale" :width="width" :height="height"></canvas>
        <PixelAxes :x="0" :y="0" />
        <div v-for="(sample, i) in samples" :key="i" class="sample-point"
          :style="{ left: (sample.x + 0.5) / width * 100 + '%', top: (sample.y + 0.5) / height * 100 + '%' }">{{ i + 1 }}</div>
        <div v-if="!samples.length" class="marker"></div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <code class="formula">
          {{ pixel[0] }} × 0.299 + {{ pixel[1] }} × 0.587<br>
          + {{ pixel[2] }} × 0.114 ≈ <strong>{{ gray }}</strong>
        </code>
      </div>
      <p v-if="samples.length" class="readings">
        ① 眉毛 {{ readings[0] }}　② 额头 {{ readings[1] ?? '待选' }}
      </p>
    </template>
  </LessonPanel>
</template>

<style scoped>
.sample-point { color: #fff; text-indent: 20px; text-shadow: 0 1px 3px #000; font: bold 14px monospace; }
.formula { line-height: 2; font-size: 14px; }
</style>
