<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import type { Region } from '../23-cca/connectedComponents'
import { useFaceDetection } from './useFaceDetection'
import { minAreaFraction, minRatio, maxRatio, minFill } from './geometry'

const canvas = useTemplateRef('canvas')
const detectFaces = useFaceDetection()
const total = ref(0)
const passed = ref(0)
const sample = ref<Region | null>(null)

onFrame(frame => {
  const { regions, largest, candidates, best } = detectFaces(frame)
  total.value = regions.length
  passed.value = candidates.length
  // 无候选时展示最大的被排除区域，方便对照筛选条件。
  sample.value = best ?? largest

  const ctx = canvas.value!.getContext('2d')!
  ctx.putImageData(frame, 0, 0)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#ffad62'
  for (const box of regions) ctx.strokeRect(box.x, box.y, box.width, box.height)
  ctx.strokeStyle = '#ffffff'
  for (const box of candidates) ctx.strokeRect(box.x, box.y, box.width, box.height)
  if (best) {
    ctx.lineWidth = 5
    ctx.strokeStyle = '#60efd6'
    ctx.strokeRect(best.x, best.y, best.width, best.height)
  }
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame">
        <canvas ref="canvas" :width="width" :height="height"></canvas>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">通过筛选 <code>{{ passed }} / {{ total }}</code></div>
        <template v-if="sample">
          <div class="label">
            <strong v-if="passed">人脸候选</strong>
            <span v-else class="rejected">无候选 · 最大被排除区域</span>
            <code>{{ sample.width }} × {{ sample.height }} px</code>
          </div>
          <div class="label">面积 ≥ {{ width * height * minAreaFraction }} 像素
            <code>{{ sample.area }}</code>
          </div>
          <div class="label">宽高比 {{ minRatio }} ~ {{ maxRatio }}
            <code>{{ (sample.width / sample.height).toFixed(2) }}</code>
          </div>
          <div class="label">填充率 ≥ {{ minFill * 100 }}%
            <code>{{ (100 * sample.area / (sample.width * sample.height)).toFixed(1) }}%</code>
          </div>
        </template>
        <span v-else>没有肤色区域，可回到第 22 步调整范围。</span>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.rejected { color: #ffad62; }
</style>
