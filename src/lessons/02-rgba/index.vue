<script setup lang="ts">
import { ref } from 'vue'
import { splitChannels } from './splitChannels'
import LessonPanel from '../../components/LessonPanel.vue'
import ChannelGrid from '../../components/ChannelGrid.vue'
import { width, height } from '../../composables/useCamera'
import { point, column, row } from '../01-pixel/pixel'

const channels = ['R', 'G', 'B', 'A']
const pixel = ref<number[]>([])
const planes = Array.from({ length: 4 }, () => new ImageData(width, height))

function images(frame: ImageData) {
  const i = (point.value.y * width + point.value.x) * 4
  pixel.value = Array.from(frame.data.subarray(i, i + 4))
  splitChannels(frame, planes)
  return planes
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <ChannelGrid :labels="channels" :images="images" />
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
        <div class="values">
          <div v-for="(name, i) in channels" :key="name">{{ name }}<strong>{{ pixel[i] }}</strong></div>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.values { display: grid; grid-template-columns: repeat(4, 1fr); }
.values div:nth-child(1) { color: #ff8686; }
.values div:nth-child(2) { color: #86eda5; }
.values div:nth-child(3) { color: #86baff; }
.values strong { display: block; color: white; font-size: 20px; margin-top: 6px; }
</style>
