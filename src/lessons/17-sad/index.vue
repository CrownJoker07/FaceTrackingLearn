<script setup lang="ts">
import { ref, computed, useTemplateRef } from 'vue'
import { calculateSad } from './sad'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const sadReference = useTemplateRef('sadReference')
let referenceFrame: ImageData | null = null
const sad = ref(0)
const similarity = computed(() => 100 * (1 - sad.value / (width * height * 255)))
const difference = new ImageData(width, height)

onFrame((frame) => {
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  if (!referenceFrame) {
    referenceFrame = frame
    sadReference.value!.getContext('2d')!.putImageData(frame, 0, 0)
  }
  sad.value = calculateSad(referenceFrame, frame, difference)
  binary.value!.getContext('2d')!.putImageData(difference, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-17">
        <canvas ref="sadReference" class="sad-reference" :width="width" :height="height"></canvas>
        <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
        <canvas class="binary" ref="binary" :width="width" :height="height"></canvas>
        <span>参考灰度图 A</span><span>实时灰度图 B</span><span>绝对差值 |A − B|</span>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="modes">
          <button @click="referenceFrame = null">重新采集参考图</button>
        </div>
        <code>SAD = Σ |A(x, y) − B(x, y)|</code>
        <div class="label">绝对差之和 <strong>{{ sad.toLocaleString() }}</strong></div>
        <div class="label">平均每像素差值 <code>{{ (sad / (width * height)).toFixed(2) }}</code></div>
        <div class="label">灰度相似度 <strong>{{ similarity.toFixed(2) }}%</strong></div>
        <code>(1 − SAD / (640 × 480 × 255)) × 100%</code>
      </div>
    </template>
  </LessonPanel>
</template>
