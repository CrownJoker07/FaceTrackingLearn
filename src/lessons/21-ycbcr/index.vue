<script setup lang="ts">
import { ref, computed } from 'vue'
import { splitYCbCr, rgbToYCbCr } from './yCbCr'
import LessonPanel from '../../components/LessonPanel.vue'
import ChannelGrid from '../../components/ChannelGrid.vue'
import { width, height } from '../../composables/useCamera'
import { point, column, row } from '../01-pixel/pixel'

const channels = ['RGB 原图', 'Y 亮度', 'Cb 蓝色色差', 'Cr 红色色差']
const pixel = ref<number[]>([])
const yCbCr = computed(() => rgbToYCbCr(pixel.value[0], pixel.value[1], pixel.value[2]))
const planes = Array.from({ length: 3 }, () => new ImageData(width, height))

function images(frame: ImageData) {
  const i = (point.value.y * width + point.value.x) * 4
  pixel.value = Array.from(frame.data.subarray(i, i + 4))
  splitYCbCr(frame, planes)
  return [frame, ...planes]
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <ChannelGrid :labels="channels" :images="images" />
    </template>
    <template #panel>
      <div class="sample conversion">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <template v-if="pixel.length">
          <div class="label">RGB <code>[{{ pixel.slice(0, 3).join(', ') }}]</code></div>
          <code>Y = 0.299 × {{ pixel[0] }} + 0.587 × {{ pixel[1] }} + 0.114 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[0] }}</strong></code>
          <code>Cb = 128 − 0.168736 × {{ pixel[0] }} − 0.331264 × {{ pixel[1] }} + 0.5 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[1] }}</strong></code>
          <code>Cr = 128 + 0.5 × {{ pixel[0] }} − 0.418688 × {{ pixel[1] }} − 0.081312 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[2] }}</strong></code>
          <div class="label">YCbCr <strong>[{{ yCbCr.join(', ') }}]</strong></div>
        </template>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.conversion > code { display: block; margin-bottom: 12px; font-size: 14px; line-height: 1.6; }
</style>
