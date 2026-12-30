<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { countGrayValues } from './histogram'
import GrayHistogram from './GrayHistogram.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const counts = shallowRef(new Uint32Array(256))
const darkCount = computed(() => counts.value.subarray(0, threshold.value).reduce((sum, n) => sum + n, 0))

onFrame((frame) => {
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  counts.value = countGrayValues(frame)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-6">
        <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
        <GrayHistogram :counts="counts" :threshold="threshold" />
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
        <div class="label">橙线左侧 · 灰度 &lt; {{ threshold }}</div>
        <strong>{{ darkCount.toLocaleString() }} 个像素</strong>
        <p>这些像素在二值图中显示为黑色。</p>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-6 { width: 94cqw; aspect-ratio: auto; text-align: center; }
.step-6 .gray {
  position: static;
  display: block;
  opacity: 1;
  width: min(100%, 64cqh, calc(133cqh - 285px));
  height: auto;
  margin: 0 auto 12px;
}
.step-6 .slider { margin-inline: 30px 0; }
.step-6 .slider input { accent-color: #ffbe70; }
</style>
