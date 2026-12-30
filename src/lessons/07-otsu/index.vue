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

const methods = [
  { id: 'gap', name: '① 只比较明暗差异', metric: '平均灰度差',
    rule: '亮组平均灰度 − 暗组平均灰度' },
  { id: 'between', name: '② 再考虑像素数量', metric: '加权得分',
    rule: '暗组占比 × 亮组占比 × 平均灰度差²' },
] as const
const method = ref<typeof methods[number]>(methods[0])
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const result = computed(() => scoreThresholds(counts.value, method.value.id))
const mode = ref<'live' | 'rescore' | 'search' | 'frozen'>('live')
const scanning = computed(() => mode.value === 'search')
const cursor = ref(1)
const best = computed(() => bestThreshold(result.value, scanning.value ? cursor.value : 255))
const original = ref(0)
const active = computed(() => mode.value === 'rescore' ? original.value : scanning.value ? cursor.value : best.value ?? 0)
const valid = computed(() => best.value !== null && active.value >= result.value.first && active.value <= result.value.last)
const groups = computed(() => {
  const t = active.value
  return [counts.value.subarray(0, t), counts.value.subarray(t)].map((bins, index) => {
    const start = index === 0 ? 0 : t
    const count = bins.reduce((sum, n) => sum + n, 0)
    const sum = bins.reduce((sum, n, i) => sum + (start + i) * n, 0)
    const mean = count ? sum / count : 0
    const weight = count / (width * height)
    const percent = weight < 0.00005 ? '< 0.01%' : weight > 0.99995 ? '> 99.99%' : (weight * 100).toFixed(2) + '%'
    return { weight, mean, percent }
  })
})
const gap = computed(() => groups.value[1].mean - groups.value[0].mean)
let snapshot: ImageData
let started = 0

function freeze() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
}

function search() {
  freeze()
  started = performance.now()
  cursor.value = 1
  mode.value = 'search'
}

function select(item: typeof methods[number]) {
  if (item.id === method.value.id) return
  if (item.id === 'between' && result.value.first && result.value.first <= result.value.last) {
    freeze()
    original.value = scanning.value ? bestThreshold(result.value, 255)! : active.value
    started = performance.now()
    mode.value = 'rescore'
  } else if (mode.value === 'rescore') {
    mode.value = 'frozen'
  } else if (scanning.value) {
    search()
  }
  method.value = item
}

onFrame(frame => {
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
  } else {
    // 二值化会覆盖 RGB，始终从同一份灰度快照开始比较。
    frame.data.set(snapshot.data)
    if (mode.value === 'rescore' && performance.now() - started >= 5000) search()
    if (scanning.value) {
      const elapsed = performance.now() - started
      cursor.value = Math.min(255, 1 + Math.floor(elapsed / 24))
      if (elapsed >= 255 * 24) mode.value = 'frozen'
    }
  }
  binarize(frame, active.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-7">
        <div class="methods modes" role="group" aria-label="阈值评分方法">
          <button v-for="item in methods" :key="item.id" :aria-pressed="method.id === item.id" @click="select(item)">
            {{ item.name }}
          </button>
        </div>
        <div>灰度图 · {{ mode === 'live' ? '实时' : '已定格' }}
          <canvas ref="grayscale" :width="width" :height="height"></canvas>
        </div>
        <div>二值图 · 阈值 <b>{{ active }}</b>
          <canvas ref="binary" :width="width" :height="height"></canvas>
        </div>
        <GrayHistogram :counts="counts" :threshold="active">
          <div class="guide" :key="method.id">
            <div class="weights">
              <div :style="{ width: groups[0].weight * 100 + '%' }"></div>
            </div>
            <div v-if="valid" class="measure" :style="{
              '--dark': (groups[0].mean + .5) / 256 * 100 + '%',
              '--light': (groups[1].mean + .5) / 256 * 100 + '%'
            }">
              <div class="distance"></div>
              <div class="mean" style="left: var(--dark)"></div>
              <div class="mean" style="left: var(--light)"></div>
              <span class="dark">暗组均值 {{ groups[0].mean.toFixed(2) }}</span>
              <strong>灰度差 {{ gap.toFixed(2) }}</strong>
              <span class="light">亮组均值 {{ groups[1].mean.toFixed(2) }}</span>
            </div>
          </div>
        </GrayHistogram>
        <div v-if="mode === 'rescore'" class="rescore">
          <span>保留阈值 {{ original }} · 灰度差 {{ gap.toFixed(2) }} · 重新评分</span>
          <b>{{ groups[0].weight.toFixed(6) }} × {{ groups[1].weight.toFixed(6) }} × {{ gap.toFixed(2) }}² ≈ {{ result.scores[original].toFixed(2) }}</b>
        </div>
        <VarianceCurve v-else v-bind="result" :name="method.metric" :best="best" :threshold="active" :scanning="scanning" />
        <div class="search">
          <button v-if="mode === 'rescore'" @click="search">跳过讲解，立即搜索</button>
          <button v-else :disabled="scanning || result.first > result.last || !result.first" @click="search">
            {{ scanning ? '搜索中 ' + cursor + ' / 255' : '寻找最佳阈值' }}
          </button>
          <button v-if="mode !== 'live'" @click="mode = 'live'; original = 0">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <b v-if="method.id === 'gap'">两组均值相差越大，眉毛和皮肤就分得越开吗？</b>
        <template v-else-if="mode !== 'frozen'">
          <b>试试把两组的像素占比相乘。</b>
          <div class="products" aria-label="两组像素占比相乘">
            <span>50% × 50%<strong>0.25</strong></span>
            <span>10% × 90%<strong>0.09</strong></span>
            <span>1% × 99%<strong>0.0099</strong></span>
          </div>
          <p>用这个乘积作权重。一组占比接近零时，即使灰度差很大，得分也会被压低。</p>
        </template>
        <b v-else>选出加权得分最高的阈值，这就是<strong>大津法（Otsu）</strong>。</b>
        <p class="formula">得分 = {{ method.rule }}</p>
        <p v-if="valid">暗组（黑）{{ groups[0].percent }} · 亮组（白）{{ groups[1].percent }}</p>
        <template v-if="method.id === 'gap'">
          <p v-if="mode === 'live'" class="action">点击「寻找最佳阈值」，观察二值图里的眉毛。</p>
          <p v-else-if="scanning">黄色箭头越长，两组均值相差越大。</p>
          <template v-else>
            <p>这个分数忽略了每组有多少像素。只分出几个极暗的点，均值差也可能很大。其余像素都变白，眉毛就可能跟着消失。</p>
            <p class="action">点「{{ methods[1].name }}」，看看同一分法得几分。</p>
          </template>
        </template>
        <p v-else-if="mode === 'rescore'" class="action">先给原阈值打分，稍后自动搜索。</p>
        <template v-else-if="mode === 'frozen' && valid">
          <p v-if="original">原阈值 {{ original }} 得 {{ result.scores[original].toFixed(2) }} 分，最佳阈值 {{ active }} 得 {{ result.scores[active].toFixed(2) }} 分。</p>
          <p class="action">对比两种分法，哪张二值图里的眉毛更清楚？</p>
        </template>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
.rescore { display: grid; align-content: center; gap: 10px; min-height: calc(10cqh + 42px); font-variant-numeric: tabular-nums; }
.methods, .rescore, .histogram, .variance, .search { grid-column: 1 / -1; }
.methods { margin: 0; }
.methods button { font-size: clamp(12px, 1.7cqw, 15px); background: #121a1d; }
.methods button[aria-pressed=true] { background: #12322f; }
.step-7 canvas { position: static; display: block; width: min(100%, 50cqh, calc(95cqh - 438px)); height: auto; margin: 6px auto 0; }
.step-7 :deep(.plot) { height: 13cqh; }
.step-7 b { color: #ffbe70; }
.guide { position: relative; height: 36px; margin-bottom: 5px; }
.weights { position: absolute; inset: auto 0 0; height: 6px; background: #a2b6c3; overflow: hidden; }
.weights div { height: 100%; background: var(--accent); animation: grow .7s ease-out; transform-origin: left; }
.distance { position: absolute; top: 21px; border-top: 2px solid #ffda81; left: var(--dark); right: calc(100% - var(--light)); }
.distance::before, .distance::after { position: absolute; top: -5px; content: ''; width: 6px; height: 6px; border: solid #ffda81; border-width: 0 0 2px 2px; }
.distance::before { left: 0; transform: rotate(45deg); }
.distance::after { right: 0; transform: rotate(225deg); }
.mean { position: absolute; top: 16px; height: calc(20px + 13cqh); border-left: 1px dashed white; pointer-events: none; z-index: 1; }
.measure {
  --middle: clamp(150px, (var(--dark) + var(--light)) / 2, 100% - 150px);
  color: white;
}
.measure span, .measure strong { position: absolute; white-space: nowrap; transform: translateX(-50%); }
.measure strong { left: var(--middle); color: #ffda81; }
.dark { left: clamp(50px, var(--dark), var(--middle) - 100px); }
.light { left: clamp(var(--middle) + 100px, var(--light), 100% - 50px); }
@container (max-width: 410px) {
  .measure { display: flex; justify-content: space-between; margin-left: -52px; font-size: 11px; }
  .measure span, .measure strong { position: static; transform: none; }
}
.search { display: flex; gap: 8px; justify-content: center; }
.search button { border: 1px solid #39484a; padding: 9px 16px; border-radius: 8px; font-size: 14px; }
.search button:first-child { color: var(--accent); }
.search button:disabled { opacity: .8; }
.sample { margin-top: 14px; padding-top: 14px; }
@keyframes grow { from { transform: scaleX(0); } }
.sample p { margin-top: 10px; }
.formula { color: #edf4f3; font-weight: 600; }
.products { display: flex; justify-content: space-between; margin-top: 12px; font-size: 14px; text-align: center; }
.products strong { display: block; margin-top: 4px; }
@container (max-width: 600px) {
  .methods { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
  .methods button { padding: 5px 0; }
  .step-7 { font-size: 12px; gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .step-7 * { animation: none; }
}
</style>
