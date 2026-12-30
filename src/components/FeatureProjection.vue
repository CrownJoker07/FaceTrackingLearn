<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import LessonPanel from './LessonPanel.vue'
import PixelAxes from './PixelAxes.vue'
import { onFrame, width, height } from '../composables/useCamera'
import { useFaceDetection } from '../lessons/25-geometry/useFaceDetection'
import { estimateFeatures } from '../lessons/26-face-proportions/proportions'
import { locateDarkCenter } from '../lessons/27-brow-localization/locateDarkCenter'

const props = defineProps<{ feature: '眉毛' | '眼睛' }>()
const detectFaces = useFaceDetection()
const canvas = useTemplateRef('canvas')
const left = useTemplateRef('left')
const right = useTemplateRef('right')
const samples = ref<Array<{ threshold: number, y: number } | null>>([])

onFrame(frame => {
  const ctx = canvas.value!.getContext('2d')!
  ctx.putImageData(frame, 0, 0)
  const { best } = detectFaces(frame)
  if (!best) {
    samples.value = []
    return
  }

  const boxes = estimateFeatures(best)
  const eyes = props.feature === '眼睛'
  const top = eyes ? boxes.eyeY : boxes.browY
  const roiHeight = eyes ? boxes.eyeHeight : boxes.browHeight
  const previews = [left.value!, right.value!]
  samples.value = [boxes.left, boxes.right].map((x, index) => {
    const roi = { x, y: top, width: boxes.width, height: roiHeight }
    ctx.lineWidth = 2
    ctx.strokeStyle = eyes ? '#75bcff' : '#ffad62'
    ctx.strokeRect(x, roi.y, roi.width, roi.height)

    // 左半显示二值图，右半逐行画出黑点数量，两边共用同一行坐标。
    const preview = previews[index]
    if (preview.width !== roi.width * 2) preview.width = roi.width * 2
    if (preview.height !== roi.height) preview.height = roi.height
    const plot = preview.getContext('2d')!
    plot.clearRect(0, 0, preview.width, preview.height)
    const result = locateDarkCenter(frame, roi)
    if (!result) return null

    const { mask, counts, threshold, y } = result
    plot.putImageData(mask, 0, 0)
    plot.fillStyle = '#528b86'
    counts.forEach((count, row) => plot.fillRect(roi.width, row, count, 1))
    plot.fillStyle = ctx.fillStyle = '#60efd6'
    plot.fillRect(0, Math.round(y - roi.y), preview.width, 1)
    ctx.fillRect(x, Math.round(y) - 1, roi.width, 3)
    return { threshold, y }
  })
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
        <span v-if="!samples.length">未找到人脸候选框，请正对镜头或检查第 22 步的肤色范围。</span>
        <div v-show="samples.length" class="projections">
          <div class="label">二值图 <span>水平投影</span></div>
          <template v-for="(sample, i) in samples" :key="i">
            <div class="label">
              画面{{ i === 0 ? '左' : '右' }}侧
              <template v-if="sample">
                <code>阈值 {{ sample.threshold }}</code>
                <strong>y ≈ {{ sample.y.toFixed(1) }} px</strong>
              </template>
              <span v-else>无法区分明暗</span>
            </div>
          </template>
          <canvas ref="left" :aria-label="`画面左侧${feature}二值图与水平投影`"></canvas>
          <canvas ref="right" :aria-label="`画面右侧${feature}二值图与水平投影`"></canvas>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.projections { display: grid; gap: 10px; }
.projections .label { margin: 0; }
.projections canvas { position: static; height: auto; background: #080c0e; }
.projections canvas:first-of-type { grid-row: 3; }
</style>
