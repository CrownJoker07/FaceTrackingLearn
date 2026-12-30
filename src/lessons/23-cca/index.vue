<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import LessonPanel from '../../components/LessonPanel.vue'
import PixelAxes from '../../components/PixelAxes.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { skinRanges } from '../../composables/session'
import { createSkinMasks } from '../22-skin-detection/skinDetection'
import { analyzeComponents, type Region } from './connectedComponents'

const mask = useTemplateRef('mask')
const regions = useTemplateRef('regions')
const candidate = useTemplateRef('candidate')
const masks = Array.from({ length: 3 }, () => new ImageData(width, height))
const labels = new Uint32Array(width * height)
const queue = new Uint32Array(width * height)
const colors = new ImageData(width, height)
const count = ref(0)
const largest = ref<Region | null>(null)

onFrame(frame => {
  createSkinMasks(frame, masks, skinRanges.value)
  const skin = masks[2]
  mask.value!.getContext('2d')!.putImageData(skin, 0, 0)
  const result = analyzeComponents(skin, labels, queue)
  count.value = result.count
  largest.value = result.largest

  // 用编号生成颜色，背景保持黑色。
  for (let i = 0; i < labels.length; i++) {
    const id = labels[i]
    colors.data[i * 4] = id ? 64 + id * 137 % 192 : 0
    colors.data[i * 4 + 1] = id ? 64 + id * 83 % 191 : 0
    colors.data[i * 4 + 2] = id ? 64 + id * 47 % 189 : 0
    colors.data[i * 4 + 3] = 255
  }
  regions.value!.getContext('2d')!.putImageData(colors, 0, 0)

  const ctx = candidate.value!.getContext('2d')!
  ctx.putImageData(frame, 0, 0)
  if (result.largest) {
    const box = result.largest
    ctx.strokeStyle = '#60efd6'
    ctx.lineWidth = 5
    ctx.strokeRect(box.x, box.y, box.width, box.height)
  }
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="comparison">
        <span>肤色二值图</span><span>连通域着色</span><span>人脸候选框</span>
        <canvas ref="mask" :width="width" :height="height"></canvas>
        <canvas ref="regions" :width="width" :height="height"></canvas>
        <div class="preview">
          <canvas ref="candidate" :width="width" :height="height"></canvas>
          <PixelAxes :x="0" :y="0" />
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">连通域数量 <code>{{ count }}</code></div>
        <template v-if="largest">
          <div class="label">最大区域 <strong>{{ largest.area }} 个像素</strong></div>
          <div class="label">左上角 <code>({{ largest.x }}, {{ largest.y }})</code></div>
          <div class="label">框宽 × 高 <code>{{ largest.width }} × {{ largest.height }} px</code></div>
        </template>
        <span v-else>未检测到肤色，请回到上一步调整范围。</span>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.comparison {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1cqw;
  width: 96cqw;
  text-align: center;
  font-size: clamp(12px, 2cqw, 16px);
}
.comparison > canvas, .preview { position: relative; height: auto; aspect-ratio: 4 / 3; }
.preview .axes { font-size: clamp(9px, 1.2cqw, 12px); }
</style>
