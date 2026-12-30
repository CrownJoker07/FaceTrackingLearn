<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { toGrayscale } from '../lessons/03-grayscale/toGrayscale'
import { binarize } from '../lessons/05-binary/binarize'
import { countGrayValues } from '../lessons/06-histogram/histogram'
import { otsu } from '../lessons/07-otsu/otsu'
import { horizontalProjection } from '../lessons/09-horizontal-projection/horizontalProjection'
import { cropRegion, type Region } from '../lessons/08-roi/roi'
import PixelAxes from './PixelAxes.vue'
import { onFrame, width, height } from '../composables/useCamera'
import { step } from '../composables/session'
import { browBox, eyeBox, region, eye, editingEye, localThreshold, browY, currentY, baseline, displacement, eyeY, gap, relative, sample } from '../composables/tracking'

const emit = defineEmits<{ measured: [] }>()
const color = useTemplateRef('color')
const activeBox = computed(() => step.value >= 11 && editingEye.value ? eyeBox : browBox)
const projection = useTemplateRef('projection')
const roiColor = useTemplateRef('roiColor')
const roiGray = useTemplateRef('roiGray')
const roiBinary = useTemplateRef('roiBinary')

function preview(canvas: HTMLCanvasElement, image: ImageData) {
  if (canvas.width !== image.width) canvas.width = image.width
  if (canvas.height !== image.height) canvas.height = image.height
  canvas.getContext('2d')!.putImageData(image, 0, 0)
}

// 局部原图 → 灰度 → 局部大津法 → 水平投影。后续课程只需要位置。
function measure(frame: ImageData, box: Region) {
  const crop = cropRegion(frame, box)
  if (step.value === 8) preview(roiColor.value!, crop)
  toGrayscale(crop)
  if (step.value === 8) preview(roiGray.value!, crop)
  const { threshold } = otsu(countGrayValues(crop))
  binarize(crop, threshold ?? 0)
  if (step.value <= 9) preview(roiBinary.value!, crop)
  if (step.value === 8) {
    localThreshold.value = threshold
    return null
  }

  const { counts, center } = horizontalProjection(crop)
  if (step.value === 9) {
    const plot = projection.value!
    if (plot.width !== box.width) plot.width = box.width
    if (plot.height !== box.height) plot.height = box.height
    const ctx = plot.getContext('2d')!
    ctx.clearRect(0, 0, plot.width, plot.height)
    ctx.fillStyle = '#63efda'
    counts.forEach((count, y) => ctx.fillRect(0, y, count, 1))
    if (center !== null) {
      for (const target of [ctx, roiBinary.value!.getContext('2d')!]) {
        target.fillStyle = '#ff943d'
        target.fillRect(0, Math.round(center), box.width, Math.max(1, box.height / 80))
      }
    }
  }
  return center
}

onFrame(frame => {
  color.value!.getContext('2d')!.putImageData(frame, 0, 0)
  if (step.value >= 11 && eye.value) {
    const localY = measure(frame, eye.value)
    eyeY.value = localY === null ? null : eye.value.y + localY
  }
  if (region.value) browY.value = measure(frame, region.value)
  if (step.value >= 12) sample(relative.value)
  emit('measured')
})
</script>

<template>
  <div class="frame" :class="'step-' + step">
    <canvas class="original" ref="color" :width="width" :height="height"></canvas>
    <PixelAxes :x="0" :y="0" />
    <div class="roi-surface" @pointerdown="activeBox.begin($event)" @pointermove="activeBox.select($event)"
      @pointerup="activeBox.select($event)" @lostpointercapture="activeBox.end()">
      <div v-if="step >= 11 && eye" class="roi-box eye-box" :style="{
        left: eye.x / width * 100 + '%', top: eye.y / height * 100 + '%',
        width: eye.width / width * 100 + '%', height: eye.height / height * 100 + '%',
      }">
        <div v-if="eyeY !== null" class="brow-line"
          :style="{ top: (eyeY - eye.y + 0.5) / eye.height * 100 + '%' }"></div>
      </div>
      <div v-if="step >= 11 && gap !== null && currentY !== null && eyeY !== null && region" class="distance"
        :style="{ left: (region.x + region.width / 2) / width * 100 + '%',
          top: (Math.min(currentY, eyeY) + 0.5) / height * 100 + '%', height: Math.abs(gap) / height * 100 + '%' }"></div>
      <div v-if="region" class="roi-box" :style="{
        left: region.x / width * 100 + '%', top: region.y / height * 100 + '%',
        width: region.width / width * 100 + '%', height: region.height / height * 100 + '%',
      }">
        <div v-if="step >= 9 && browY !== null" class="brow-line"
          :style="{ top: (browY + 0.5) / region.height * 100 + '%' }"></div>
        <template v-if="step === 10 && baseline !== null">
          <div class="baseline" :style="{ top: (baseline - region.y + 0.5) / region.height * 100 + '%' }"></div>
          <div v-if="displacement && currentY !== null" class="distance" :style="{
            top: (Math.min(baseline, currentY) - region.y + 0.5) / region.height * 100 + '%',
            height: Math.abs(displacement) / region.height * 100 + '%',
          }"></div>
        </template>
      </div>
    </div>
    <div v-if="step <= 9" v-show="region" class="roi-previews">
      <div v-show="step === 8">局部原图<canvas ref="roiColor"></canvas></div>
      <div v-show="step === 8">灰度图<canvas ref="roiGray"></canvas></div>
      <div>二值图<canvas ref="roiBinary"></canvas></div>
      <div v-show="step === 9">y ↓　黑色像素数 →<canvas ref="projection"></canvas></div>
    </div>
  </div>
</template>

<style scoped>
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .roi-box { box-shadow: none; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .eye-box { border-color: #8abaff; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .eye-box .brow-line { background: #8abaff; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .distance { pointer-events: none; }
.baseline { position: absolute; width: 100%; border-top: 2px dashed var(--accent); transform: translateY(-50%); }
.distance { position: absolute; right: 12%; width: 2px; background: white; filter: drop-shadow(0 0 2px black); }
.distance::before, .distance::after {
  content: '';
  position: absolute;
  left: -3px;
  width: 8px;
  height: 8px;
  border: solid white;
  border-width: 2px 2px 0 0;
}
.distance::before { top: 0; transform: rotate(-45deg); }
.distance::after { bottom: 0; transform: rotate(135deg); }
.brow-line { position: absolute; width: 100%; height: 2px; transform: translateY(-50%); background: #ff943d; }
</style>
