<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { bestThreshold, scoreThresholds } from './otsu'
import GrayHistogram from '../06-histogram/GrayHistogram.vue'
import VarianceCurve from './VarianceCurve.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const mode = ref<'live' | 'manual' | 'search' | 'done'>('live')
const manual = ref(threshold.value)
const cursor = ref(1)
const compare = ref(false)
const scanning = computed(() => mode.value === 'search')
const result = computed(() => scoreThresholds(counts.value))
const best = computed(() => bestThreshold(result.value, scanning.value ? cursor.value : 255))
const active = computed(() => scanning.value ? cursor.value :
  mode.value === 'done' && !compare.value ? best.value! : manual.value)
const valid = computed(() => best.value !== null && active.value >= result.value.first && active.value <= result.value.last)

// 同一帧的总方差不变，减去类间方差即为加权组内方差。
const errors = computed(() => {
  const mean = counts.value.reduce((s, n, g) => s + n * g, 0) / (width * height)
  const total = counts.value.reduce((s, n, g) => s + n * (g - mean) ** 2, 0) / (width * height)
  return result.value.scores.map(score => Math.max(0, total - score))
})
let snapshot: ImageData
let started = 0

function freeze() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
  mode.value = 'manual'
}

function search() {
  freeze()
  compare.value = false
  cursor.value = 1
  started = performance.now()
  mode.value = 'search'
}

onFrame(frame => {
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
  } else {
    frame.data.set(snapshot.data)
    if (scanning.value) {
      cursor.value = Math.min(255, 1 + Math.floor((performance.now() - started) / 24))
      if (performance.now() - started >= 255 * 24) mode.value = 'done'
    }
  }
  binarize(frame, active.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="step-7">
        <div>灰度图 · {{ mode === 'live' ? '实时' : '已定格' }}
          <canvas ref="grayscale" :width="width" :height="height"></canvas>
        </div>
        <div>二值图 · 阈值 <b>{{ active }}</b>
          <canvas ref="binary" :width="width" :height="height"></canvas>
        </div>
        <GrayHistogram :counts="counts" :threshold="active">
          <div class="split"><strong>← 灰度小于 {{ active }} 变黑</strong><span>其余变白 →</span></div>
        </GrayHistogram>
        <input aria-label="手选阈值" type="range" min="0" max="255" :value="active" :disabled="scanning"
          @input="freeze(); manual = +($event.target as HTMLInputElement).value" />
        <VarianceCurve v-if="scanning || mode === 'done'" :errors="errors" :first="result.first" :last="result.last"
          :threshold="active" :best="best" :scanning="scanning" />
        <div v-else class="preview">
          <template v-if="valid">
            <span>手选阈值 <b>{{ manual }}</b>　组内方差 <strong>{{ errors[manual].toFixed(2) }}</strong></span>
            <span>拖动滑块定格画面。换个阈值，能让组内方差更小吗？</span>
          </template>
          <span v-else>{{ best === null ? '画面只有一种灰度，无法分组。' : '所有像素都在同一组，试着把橙线移到柱子之间。' }}</span>
        </div>
        <div class="modes">
          <template v-if="mode === 'done'">
            <button :aria-pressed="compare" @click="compare = true">手选 {{ manual }}</button>
            <button :aria-pressed="!compare" @click="compare = false">自动 {{ best }}</button>
          </template>
          <button :disabled="scanning || best === null" @click="search">{{ scanning ? '搜索中' : mode === 'done' ? '重新搜索' : '自动寻找阈值' }}</button>
          <button v-if="mode !== 'live'" @click="mode = 'live'">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <b>用 4 个像素试一试</b>
        <p>数字是灰度。橙线放在哪儿，能把相近的灰度分到一起？</p>
        <div class="example" v-for="cut in [40, 100]" :key="cut">
          <span>阈值 {{ cut }}</span>
          <span v-for="g in [30, 50, 150, 160]" :key="g" :class="{ cut: g === (cut === 40 ? 50 : 150) }"
            :style="{ background: 'rgb(' + g + ' ' + g + ' ' + g + ')', color: g < 128 ? 'white' : 'black' }">{{ g }}</span>
        </div>
        <p>选 40，灰度 50 和 160 都变白。选 100，每组内只差 10。</p>
        <b>一组里有上万个像素，怎么算？</b>
        <p>看每个像素离本组均值有多远。比如 30 和 50 的均值是 40，偏差 −10 和 +10 会抵消，所以先平方再平均。</p>
        <strong>暗组方差 = (10² + 10²) ÷ 2 = 100</strong>
        <p>把全图每个像素的偏差平方后一起平均，就是组内方差。它越小，同组像素越相似。</p>
        <p>阈值 40 得到 1850，阈值 100 只得到 62.5，所以这两种分法里选 100。</p>
        <p v-if="scanning" class="action">橙线逐个试阈值，黄点记住目前最低的组内方差。空组跳过。</p>
        <p v-else-if="mode === 'done'" class="action">选出组内方差最小的阈值，这就是大津法。切换手选和自动，看看眉毛分出来了吗？</p>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; align-self: start; margin-top: 14px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
canvas { position: static; display: block; width: min(100%, 52cqh, calc(94cqh - 400px)); height: auto; margin: 6px auto 0; }
.histogram, .variance, .preview, input, .modes { grid-column: 1 / -1; }
.step-7 :deep(.plot) { height: 15cqh; }
.split { display: flex; justify-content: space-between; margin-bottom: 6px; }
input { margin: 0 7px 0 51px; accent-color: #ffbe70; min-width: 0; }
.preview { display: grid; align-content: center; gap: 12px; min-height: calc(10cqh + 78px); }
.step-7 b { color: #ffbe70; }
.modes { justify-self: center; width: min(100%, 620px); }
.modes button { background: #121a1d; font-size: clamp(12px, 2cqw, 15px); }
.sample { margin-top: 14px; padding-top: 14px; }
.sample p { margin: 8px 0; line-height: 1.6; }
.example { display: grid; grid-template-columns: 72px repeat(4, 1fr); gap: 6px; margin: 6px 0; font-size: 14px; line-height: 32px; text-align: center; }
.example .cut { box-shadow: -4px 0 #ffbe70; }
</style>
