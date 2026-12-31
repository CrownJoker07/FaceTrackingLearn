<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { bestThreshold, scoreThresholds } from './otsu'
import GrayHistogram from '../06-histogram/GrayHistogram.vue'
import VarianceCurve from './VarianceCurve.vue'
import PixelLesson from './PixelLesson.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const teaching = ref(false)
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const mode = ref<'live' | 'search' | 'done'>('live')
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
const totalVariance = computed(() => {
  const mean = counts.value.reduce((s, n, g) => s + n * g, 0) / (width * height)
  return counts.value.reduce((s, n, g) => s + n * (g - mean) ** 2, 0) / (width * height)
})
const errors = computed(() => result.value.scores.map(score => Math.max(0, totalVariance.value - score)))
let snapshot: ImageData
let started = 0

function search() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
  teaching.value = false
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
      <div class="step-7" :inert="teaching">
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
          @input="mode = 'live'; manual = +($event.target as HTMLInputElement).value" />
        <VarianceCurve v-if="scanning || mode === 'done'" :errors="errors" :first="result.first" :last="result.last"
          :threshold="active" :best="best" :scanning="scanning" />
        <div v-else class="preview">
          <span v-if="valid">拖动阈值滑块，再换个光照。眉毛还能和皮肤分开吗？</span>
          <span v-else>{{ best === null ? '画面只有一种灰度，无法分组。' : '所有像素都在同一组，试着把橙线移到柱子之间。' }}</span>
        </div>
        <div class="modes">
          <template v-if="mode === 'done'">
            <button :aria-pressed="compare" @click="compare = true">手选 {{ manual }}</button>
            <button :aria-pressed="!compare" @click="compare = false">自动 {{ best }}</button>
          </template>
          <button v-if="mode === 'live'" class="start" @click="teaching = true">看四个像素的例子</button>
          <button :disabled="scanning || best === null" @click="search">{{ scanning ? '搜索中' : mode === 'done' ? '重新搜索' : '自动寻找阈值' }}</button>
          <button v-if="mode !== 'live'" @click="mode = 'live'">恢复实时画面</button>
        </div>
      </div>
      <Transition name="fade">
        <PixelLesson v-if="teaching" @search="best === null ? teaching = false : search()" @skip="teaching = false" />
      </Transition>
    </template>
    <template #panel>
      <p v-if="teaching" class="action">计算机只看灰度。怎样让同组的灰度尽量接近，让两组的明暗分得开？</p>
      <p v-else-if="scanning" class="action">橙线逐个试阈值，黄点标出目前最小的组内方差。</p>
      <p v-else-if="mode === 'done'" class="action">切换手选和自动，看看哪张图里的眉毛更完整。</p>
      <p v-else class="action">先手动试一试，再看四个像素的例子。</p>
      <p v-if="mode === 'done'" class="next">头发和背景也参与了计算。能只看眉毛附近吗？</p>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; align-self: start; margin-top: 14px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
canvas { position: static; display: block; width: min(100%, 54cqh, calc(94cqh - 380px)); height: auto; margin: 6px auto 0; }
.histogram, .variance, .preview, input, .modes { grid-column: 1 / -1; }
.step-7 :deep(.plot) { height: 13cqh; }
.split { display: flex; justify-content: space-between; margin-bottom: 6px; }
input { margin: 0 7px 0 51px; accent-color: #ffbe70; min-width: 0; }
.modes button.start { color:var(--accent); border-color:currentColor; }
.preview { display: grid; align-content: center; gap: 12px; min-height: calc(10cqh + 78px); }
.step-7 b { color: #ffbe70; }
.modes { justify-self: center; width: min(100%, 620px); }
.modes button { background: #121a1d; font-size: clamp(12px, 2cqw, 15px); }
.fade-leave-active { transition: opacity .35s; pointer-events: none; }
.fade-leave-to { opacity: 0; }
</style>
