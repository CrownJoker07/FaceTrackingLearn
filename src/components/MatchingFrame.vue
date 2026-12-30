<script setup lang="ts">
import { step } from '../composables/session'
import { onMounted, useTemplateRef } from 'vue'
import type { matchTemplate } from '../lessons/18-template-matching/templateMatching'
import { toGrayscale } from '../lessons/03-grayscale/toGrayscale'
import PixelAxes from './PixelAxes.vue'
import { onFrame, width, height } from '../composables/useCamera'
import { origin, match, templateBox, template as saved } from '../composables/templateState'

const props = defineProps<{
  locate: (frame: ImageData, template: ImageData) => ReturnType<typeof matchTemplate>
}>()
const grayscale = useTemplateRef('grayscale')
const templatePreview = useTemplateRef('templatePreview')
const matchPreview = useTemplateRef('matchPreview')

function showTemplate(image: ImageData) {
  for (const canvas of [templatePreview.value!, matchPreview.value!]) {
    canvas.width = image.width
    canvas.height = image.height
  }
  templatePreview.value!.getContext('2d')!.putImageData(image, 0, 0)
}

onMounted(() => {
  if (saved.value) showTemplate(saved.value)
})

function captureTemplate(event: PointerEvent) {
  templateBox.select(event)
  if (!origin.value) return
  const { x, y, width, height } = origin.value
  saved.value = grayscale.value!.getContext('2d')!.getImageData(x, y, width, height)
  showTemplate(saved.value)
}

onFrame(frame => {
  const grayCtx = grayscale.value!.getContext('2d')!
  toGrayscale(frame)
  grayCtx.putImageData(frame, 0, 0)
  if (!saved.value) return
  const result = props.locate(frame, saved.value)
  match.value = result
  const { width, height } = saved.value
  matchPreview.value!.getContext('2d')!.drawImage(grayCtx.canvas, result.x, result.y, width, height, 0, 0, width, height)
})
</script>

<template>
  <div class="frame" :class="'step-' + step">
    <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
    <PixelAxes :x="0" :y="0" />
    <div class="roi-surface" @pointerdown="templateBox.begin($event)"
      @pointermove="templateBox.select($event)" @pointerup="captureTemplate" @lostpointercapture="templateBox.end()">
      <div v-if="match" class="roi-box search-area" :style="{
        left: match.search.x / width * 100 + '%', top: match.search.y / height * 100 + '%',
        width: match.search.width / width * 100 + '%', height: match.search.height / height * 100 + '%',
      }"></div>
      <div v-if="origin" class="roi-box" :style="{
        left: (match?.x ?? origin.x) / width * 100 + '%', top: (match?.y ?? origin.y) / height * 100 + '%',
        width: origin.width / width * 100 + '%', height: origin.height / height * 100 + '%',
      }"></div>
    </div>
    <div v-show="match" class="roi-previews">
      <div>固定模板<canvas ref="templatePreview"></canvas></div>
      <div>最佳匹配<canvas ref="matchPreview"></canvas></div>
    </div>
  </div>
</template>

<style scoped>
:is(.step-18, .step-19) .roi-box { box-shadow: none; }
:is(.step-18, .step-19) .search-area { border: 2px dashed #ff943d; box-shadow: 0 0 0 200vmax #0006; }
</style>
