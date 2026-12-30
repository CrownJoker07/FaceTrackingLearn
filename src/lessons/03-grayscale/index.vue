<script setup lang="ts">
import { ref } from 'vue'
import { averageGray, weightedGray, renderAverage, toGrayscale } from './toGrayscale'
import { splitChannels } from '../02-rgba/splitChannels'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { pickPixel, column, row, pixelStyle } from '../01-pixel/pixel'

function grayColor(value: number) {
  return `rgb(${value}, ${value}, ${value})`
}

const labels = ['平均灰度法', '加权灰度法', 'R', 'G', 'B']
const primaries = ['纯红', '纯绿', '纯蓝'].map((name, i) => {
  const rgb = [0, 0, 0]
  rgb[i] = 255
  return {
    name, color: 'rgb(' + rgb.join(',') + ')',
    grays: [averageGray(rgb[0], rgb[1], rgb[2]), weightedGray(rgb[0], rgb[1], rgb[2])],
  }
})
const planes = primaries.map(() => new ImageData(width, height))
const average = new ImageData(width, height)
const canvases: HTMLCanvasElement[] = []
const pixel = ref<number[]>([])
const mean = ref(0)
const weighted = ref(0)

onFrame(frame => {
  const i = (row.value * width + column.value) * 4
  pixel.value = Array.from(frame.data.subarray(i, i + 3))
  // 加权转换会覆盖原帧，先用原始 RGB 生成其余四幅图。
  splitChannels(frame, planes)
  renderAverage(frame, average)
  toGrayscale(frame)
  mean.value = average.data[i]
  weighted.value = frame.data[i]
  const images = [average, frame, ...planes]
  canvases.forEach((canvas, index) => canvas.getContext('2d')!.putImageData(images[index], 0, 0))
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="comparison" :style="pixelStyle">
        <div v-for="(label, i) in labels" :key="label" :class="{ large: i < 2 }">
          <div class="frame step-3">
            <canvas :ref="el => canvases[i] = el as HTMLCanvasElement" class="gray" :aria-label="label"
              :width="width" :height="height" @click="pickPixel"></canvas>
            <PixelAxes v-if="i === 0" :x="0" :y="0" />
            <div class="marker"></div>
            <b>{{ label }}</b>
          </div>
          <div v-if="i < 2" class="test-strip" role="img" :aria-label="label + '，上方为红绿蓝原色，下方为对应灰度'">
            <span v-for="color in primaries" :key="color.name"
              :style="{ borderColor: color.color, background: grayColor(color.grays[i]) }"></span>
          </div>
        </div>
        <div v-for="color in primaries" :key="color.name" class="primary">
          <span><i :style="{ background: color.color }"></i>{{ color.name }}</span>
          <span v-for="(value, method) in color.grays" :key="method">
            <i :style="{ background: grayColor(value) }"></i>
            {{ method ? '加权' : '平均' }} {{ value }}
          </span>
        </div>
      </div>
    </template>
    <template #panel>
      <div v-if="pixel.length" class="sample">
        <div class="label">采样位置 <code>({{ column }}, {{ row }})</code></div>
        <div class="label">原色 RGB <i :style="{ background: 'rgb(' + pixel.join(',') + ')' }"></i>
          <code>{{ pixel.join('，') }}</code>
        </div>
        <div class="label">平均灰度 <strong>{{ mean }}</strong></div>
        <code>({{ pixel.join(' + ') }}) ÷ 3</code>
        <div class="label">加权灰度 <strong>{{ weighted }}</strong></div>
        <code>{{ pixel[0] }} × 0.299 + {{ pixel[1] }} × 0.587 + {{ pixel[2] }} × 0.114</code>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.comparison {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: min(1cqw, 1.5cqh);
  width: min(96cqw, 123cqh);
  font-size: clamp(11px, 1.5cqw, 14px);
}
.comparison > div { grid-column: span 2; }
.comparison > .large { grid-column: span 3; }
.test-strip { display: flex; }
.test-strip span { flex: 1; height: clamp(16px, 4cqh, 32px); border-top: clamp(6px, 1.2cqh, 10px) solid; }
.frame { width: 100%; }
.frame b { position: absolute; z-index: 2; bottom: 4%; right: 3%; padding: 3px 6px; border-radius: 4px; background: #080c0ee6; pointer-events: none; }
.primary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; text-align: center; }
i { display: block; height: clamp(18px, 4cqh, 36px); border-radius: 3px; box-shadow: inset 0 0 0 1px #ffffff33; }
.primary i { margin-bottom: 4px; }
.sample i { width: 36px; height: 20px; margin: 0 10px 0 auto; }
.sample > code { display: block; font-size: 14px; line-height: 1.6; margin: -8px 0 16px; }
@container (max-width: 600px) {
  .comparison { width: min(96cqw, 160cqh - 194px); }
  .primary { grid-template-columns: 1fr; text-align: left; }
  .primary span { display: flex; align-items: center; gap: 5px; }
  .primary i { width: 27%; margin: 0; }
}
</style>
