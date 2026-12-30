<script setup lang="ts">
import { ref, computed } from 'vue'
import { createSkinMasks } from './skinDetection'
import { rgbToYCbCr } from '../21-ycbcr/yCbCr'
import LessonPanel from '../../components/LessonPanel.vue'
import ChannelGrid from '../../components/ChannelGrid.vue'
import { width, height } from '../../composables/useCamera'
import { skinRanges } from '../../composables/session'
import { point, column, row } from '../01-pixel/pixel'

const channels = ['RGB 原图', 'Cb 范围', 'Cr 范围', '肤色候选']
const pixel = ref<number[]>([])
const yCbCr = computed(() => rgbToYCbCr(pixel.value[0], pixel.value[1], pixel.value[2]))
const skinSample = ref<boolean[]>([])
const planes = Array.from({ length: 3 }, () => new ImageData(width, height))

function images(frame: ImageData) {
  const i = (point.value.y * width + point.value.x) * 4
  pixel.value = Array.from(frame.data.subarray(i, i + 4))
  createSkinMasks(frame, planes, skinRanges.value)
  skinSample.value = planes.map(mask => mask.data[i] === 255)
  return [frame, ...planes]
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <ChannelGrid :labels="channels" :images="images" />
    </template>
    <template #panel>
      <div class="sample skin">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <div v-for="(range, name, index) in skinRanges" :key="name" class="skin-range">
          <div class="label">
            <code>{{ name }} = {{ yCbCr[index + 1] }}</code>
            <strong v-if="skinSample[index]">通过</strong><span v-else>未通过</span>
          </div>
          <label class="slider">下限
            <input type="range" :aria-label="name + ' 下限'" min="0" :max="range.max" v-model.number="range.min">
            <output>{{ range.min }}</output>
          </label>
          <label class="slider">上限
            <input type="range" :aria-label="name + ' 上限'" :min="range.min" max="255" v-model.number="range.max">
            <output>{{ range.max }}</output>
          </label>
        </div>
        <div class="label">Cb 且 Cr
          <strong v-if="skinSample[2]">白色 · 肤色候选</strong><span v-else>黑色 · 排除</span>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.skin-range { margin-bottom: 20px; }
.skin-range output { min-width: 3ch; text-align: right; }
</style>
