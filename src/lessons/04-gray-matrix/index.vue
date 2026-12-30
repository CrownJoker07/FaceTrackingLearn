<script setup lang="ts">
import { ref, computed, onMounted, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { createMatrixRenderer } from './formatGrayMatrix'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { view, zoomAt, startDrag, pan, endDrag, reset } from './viewport'

const matrix = useTemplateRef('matrix')
const gray = ref(0)
const column = computed(() => Math.floor(view.x + width / (2 * view.zoom)))
const row = computed(() => Math.floor(view.y + height / (2 * view.zoom)))
let drawGrayMatrix: ReturnType<typeof createMatrixRenderer>
onMounted(() => { drawGrayMatrix = createMatrixRenderer(matrix.value!) })

onFrame((frame) => {
  const center = (row.value * width + column.value) * 4
  toGrayscale(frame)
  gray.value = frame.data[center]
  drawGrayMatrix(frame, view)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-4">
        <canvas class="matrix" ref="matrix" :width="width * 3" :height="height * 3"
          aria-label="640 列 480 行灰度矩阵" @wheel.prevent="zoomAt" @dblclick="reset"
          @pointerdown="startDrag" @pointermove="pan" @lostpointercapture="endDrag"></canvas>
        <PixelAxes :x="view.x" :y="view.y" />
        <div class="marker"
          :style="{
            left: (column - view.x) * view.zoom / width * 100 + '%',
            top: (row - view.y) * view.zoom / height * 100 + '%',
            width: view.zoom / width * 100 + '%',
            height: view.zoom / height * 100 + '%'
          }"></div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">视野中心 <code>({{ column }}, {{ row }})</code></div>
        <div class="label">灰度值 <strong>{{ gray }}</strong></div>
        <div class="label">缩放比例 <code>{{ view.zoom.toFixed(1) }}×</code></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.matrix { pointer-events: none; image-rendering: auto; background: #090f10; }
.step-4 .matrix { pointer-events: auto; touch-action: none; cursor: grab; transition-duration: 1.2s; }
.step-4 .matrix:active { cursor: grabbing; }
.step-4 .marker { outline: 1px solid var(--accent); box-shadow: 0 0 0 2px #07191999; }
</style>
