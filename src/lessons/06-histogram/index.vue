<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from './histogram'
import GrayHistogram from './GrayHistogram.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const blackCount = computed(() => counts.value.subarray(0, threshold.value).reduce((sum, n) => sum + n, 0))
const whiteCount = computed(() => counts.value.subarray(threshold.value).reduce((sum, n) => sum + n, 0))

onFrame((frame) => {
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  counts.value = countGrayValues(frame)
  binarize(frame, threshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-6">
        <div class="images">
          <div>灰度图<canvas ref="grayscale" aria-label="灰度图" :width="width" :height="height"></canvas></div>
          <div>二值图<canvas ref="binary" aria-label="二值图" :width="width" :height="height"></canvas></div>
        </div>
        <GrayHistogram :counts="counts" :threshold="threshold">
          <div class="regions">
            <span>← 转为黑色</span>
            <b>阈值 {{ threshold }}</b>
            <span>转为白色 →</span>
          </div>
          <div class="split" :style="{ '--cut': threshold / 256 * 100 + '%' }"></div>
        </GrayHistogram>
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
        <div class="label">当前阈值 <b>{{ threshold }}</b></div>
        <div class="label"><span>黑色 · 灰度 ＜ {{ threshold }}</span><strong>{{ blackCount.toLocaleString('zh-CN') }} 个像素</strong></div>
        <div class="label"><span>白色 · 灰度 ≥ {{ threshold }}</span><strong>{{ whiteCount.toLocaleString('zh-CN') }} 个像素</strong></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-6 { width: 94cqw; aspect-ratio: auto; text-align: center; }
.images {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: min(100%, 132cqh, calc(200cqh - 510px));
  margin: 0 auto 12px;
  font-size: 14px;
}
.images canvas { position: static; display: block; height: auto; margin-top: 6px; }
.regions { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.regions span:first-child { color: var(--accent); }
.regions span:last-child { color: white; }
b, .threshold strong { color: #ffbe70; }
.split {
  height: 12px;
  background: linear-gradient(to right, black var(--cut), white var(--cut));
  outline: 1px solid #637579;
}
.label span::before {
  content: '';
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 6px;
  border: 1px solid #637579;
  background: black;
  vertical-align: -2px;
}
.label:last-child span::before { background: white; }
.step-6 .slider { margin-inline: 30px 0; }
.step-6 .slider input { accent-color: #ffbe70; }
</style>
