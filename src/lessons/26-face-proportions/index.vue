<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import LessonPanel from '../../components/LessonPanel.vue'
import PixelAxes from '../../components/PixelAxes.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import type { Region } from '../23-cca/connectedComponents'
import { useFaceDetection } from '../25-geometry/useFaceDetection'
import { estimateFeatures } from './proportions'

const canvas = useTemplateRef('canvas')
const detectFaces = useFaceDetection()
const face = ref<Region | null>(null)
const features = computed(() => face.value && estimateFeatures(face.value))

onFrame(frame => {
  const { best } = detectFaces(frame)
  face.value = best
  const ctx = canvas.value!.getContext('2d')!
  ctx.putImageData(frame, 0, 0)
  const boxes = features.value
  if (!best || !boxes) return

  ctx.lineWidth = 3
  ctx.strokeStyle = '#60efd6'
  ctx.strokeRect(best.x, best.y, best.width, best.height)
  ctx.lineWidth = 2
  for (const x of [boxes.left, boxes.right]) {
    ctx.strokeStyle = '#ffad62'
    ctx.strokeRect(x, boxes.browY, boxes.width, boxes.browHeight)
    ctx.strokeStyle = '#75bcff'
    ctx.strokeRect(x, boxes.eyeY, boxes.width, boxes.eyeHeight)
  }
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame">
        <canvas ref="canvas" :width="width" :height="height"></canvas>
        <PixelAxes :x="0" :y="0" />
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <template v-if="face && features">
          <div class="label"><strong>人脸框 W × H</strong><code>{{ face.width }} × {{ face.height }} px</code></div>
          <div class="label">左上角 (x, y)<code>({{ face.x }}, {{ face.y }})</code></div>
          <div class="label">左侧 x + 12% W<code>{{ features.left }}</code></div>
          <div class="label">右侧 x + 54% W<code>{{ features.right }}</code></div>
          <div class="label"><span class="brow">眉毛 y + 22% H</span><code>{{ features.browY }}</code></div>
          <div class="label"><span class="eye">眼睛 y + 36% H</span><code>{{ features.eyeY }}</code></div>
          <div class="label">小框宽 × 高<code>34% W × 14% H</code></div>
        </template>
        <span v-else>未找到人脸候选框。请正对镜头，或回到第 22 步调整肤色范围。</span>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.brow { color: #ffad62; }
.eye { color: #75bcff; }
</style>
