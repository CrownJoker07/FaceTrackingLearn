<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from './binarize'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'
import { column, row } from '../01-pixel/pixel'

const color = useTemplateRef('color')
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const gray = ref(0)

onFrame((frame) => {
  color.value!.getContext('2d')!.putImageData(frame, 0, 0)
  const center = (row.value * width + column.value) * 4
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  gray.value = frame.data[center]
  binarize(frame, threshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-5">
        <canvas class="original" ref="color" :width="width" :height="height"></canvas>
        <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
        <canvas class="binary" ref="binary" :width="width" :height="height"></canvas>
        <PixelAxes v-for="n in 3" :key="n" :x="0" :y="0" :style="{ gridColumn: n, gridRow: 2 }" />
        <span>原始画面</span><span>灰度图</span><span>二值图</span>
        <div class="threshold">
          <label for="threshold">阈值 <strong>{{ threshold }}</strong></label>
          <div class="slider">
            0
            <input id="threshold" v-model.number="threshold" type="range" min="0" max="255">
            255
          </div>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <code>{{ gray }} {{ gray < threshold ? '&lt;' : '≥' }} {{ threshold }} → <strong>{{ gray < threshold ? '0 黑色' : '255 白色' }}</strong></code>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-5 .axes { position: relative; inset: auto; font-size: clamp(9px, 1.2cqw, 12px); }
</style>
