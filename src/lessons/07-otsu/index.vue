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

const act = ref(1)
const prompts = [
  '橙线移到哪里，能让两个眉毛像素都变黑、皮肤都变白？',
  '看每个像素到本组均值的距离。距离越短，同组的灰度越接近。',
  '同一张图的总方差固定。绿色缩短时，黄色会怎样变化？',
]
let startExperiment = false

function finishLesson() {
  act.value = 0
  startExperiment = true
}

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
const totalVariance = computed(() => {
  const mean = counts.value.reduce((s, n, g) => s + n * g, 0) / (width * height)
  return counts.value.reduce((s, n, g) => s + n * (g - mean) ** 2, 0) / (width * height)
})
const errors = computed(() => result.value.scores.map(score => Math.max(0, totalVariance.value - score)))
const within = computed(() => errors.value[active.value])
const between = computed(() => result.value.scores[active.value])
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
  if (act.value) return
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
    if (startExperiment) {
      startExperiment = false
      if (best.value !== null) search()
    }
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
      <div class="step-7" :inert="!!act">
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
        <div class="breakdown">
          <div class="values">
            <strong>组内 {{ valid ? within.toFixed(2) : '—' }}</strong>
            <span>总方差 {{ totalVariance.toFixed(2) }}</span>
            <span>组间 {{ valid ? between.toFixed(2) : '—' }}</span>
          </div>
          <div class="bar" :class="{ valid }">
            <div v-if="valid" :style="{ width: within / totalVariance * 100 + '%' }"></div>
          </div>
        </div>
        <VarianceCurve v-if="scanning || mode === 'done'" :errors="errors" :first="result.first" :last="result.last"
          :threshold="active" :best="best" :scanning="scanning" />
        <div v-else class="preview">
          <span v-if="valid">拖动滑块定格画面。绿色缩短时，黄色怎么变？</span>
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
      <Transition name="fade">
        <PixelLesson v-if="act" :act="act" @advance="act++" @finish="finishLesson" />
      </Transition>
    </template>
    <template #panel>
      <p v-if="act" class="action">{{ prompts[act - 1] }}</p>
      <p v-else-if="scanning" class="action">橙线逐个试阈值，黄点标出目前最小的组内方差。</p>
      <p v-else-if="mode === 'done'" class="action">切换手选和自动，看看哪张图里的眉毛更完整。</p>
      <p v-else class="action">拖动滑块，看阈值怎样改变眉毛的轮廓。</p>
      <p v-if="!act" class="next">头发和背景也参与了计算。能只看眉毛附近吗？</p>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; align-self: start; margin-top: 14px; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
canvas { position: static; display: block; width: min(100%, 50cqh, calc(94cqh - 440px)); height: auto; margin: 6px auto 0; }
.histogram, .variance, .preview, input, .modes { grid-column: 1 / -1; }
.step-7 :deep(.plot) { height: 13cqh; }
.split { display: flex; justify-content: space-between; margin-bottom: 6px; }
input { margin: 0 7px 0 51px; accent-color: #ffbe70; min-width: 0; }
.breakdown { grid-column: 1 / -1; margin: 0 14px 0 58px; }
.values { display: flex; justify-content: space-between; font: 13px system-ui; font-variant-numeric: tabular-nums; }
.values span:last-child { color: #ffda81; }
.bar { margin-top: 5px; height: 10px; background: var(--line); border-radius: 5px; overflow: hidden; }
.bar.valid { background: #ffda81; }
.bar div { height: 100%; background: var(--accent); }
@container (max-width: 460px) {
  .breakdown { margin: 0; }
  .values { font-size: 11px; }
}
.preview { display: grid; align-content: center; gap: 12px; min-height: calc(10cqh + 78px); }
.step-7 b { color: #ffbe70; }
.modes { justify-self: center; width: min(100%, 620px); }
.modes button { background: #121a1d; font-size: clamp(12px, 2cqw, 15px); }
.fade-leave-active { transition: opacity .35s; pointer-events: none; }
.fade-leave-to { opacity: 0; }
</style>
