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
import { threshold, automatic } from '../../composables/session'

const methods = [
  { id: 'balance', name: '像素数量', formula: 'w₀ × w₁',
    question: '先试着让两组一样大。',
    reason: 'w 是每组的像素数占比。两组各占一半时，乘积最大。可眉毛只占画面的一小块，平分像素可能把皮肤也涂黑。' },
  { id: 'gap', name: '平均灰度差', formula: '|μ₁ − μ₀|',
    question: '换个思路，让两组的平均灰度尽量远。',
    reason: 'μ 是组内像素的平均灰度。只看距离，少数极黑的像素也可能单独成组。剩下的眉毛和皮肤仍可能混在一起。' },
  { id: 'within', name: '类内方差', formula: 'w₀ × σ₀² + w₁ × σ₁²',
    question: '同组像素的灰度够接近吗？',
    reason: '看光点移向各自的均值。把每个像素移动的距离平方后取平均，得到组内方差 σ²。两组按占比加权，越小越集中。' },
  { id: 'between', name: '类间方差', formula: 'w₀ × w₁ × (μ₁ − μ₀)²',
    question: '怎样同时考虑两组的大小和距离？',
    reason: '均值差越大，距离项越大。但一组太小时，占比乘积会压低得分。同一帧总方差固定，所以类间方差最大时，类内方差最小。这就是大津法。' },
] as const
const method = ref<typeof methods[number]>(methods[0])
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const result = computed(() => scoreThresholds(counts.value, method.value.id))
const mode = ref<'live' | 'search' | 'frozen'>('live')
const scanning = computed(() => mode.value === 'search')
const cursor = ref(1)
const best = computed(() => bestThreshold(result.value, scanning.value ? cursor.value : 255))
const active = computed(() => scanning.value ? cursor.value : automatic.value ? best.value ?? 0 : threshold.value)
const valid = computed(() => best.value !== null && active.value >= result.value.first && active.value <= result.value.last)
const groups = computed(() => {
  const t = active.value
  return [counts.value.subarray(0, t), counts.value.subarray(t)].map((bins, index) => {
    const start = index === 0 ? 0 : t
    const count = bins.reduce((sum, n) => sum + n, 0)
    const sum = bins.reduce((sum, n, i) => sum + (start + i) * n, 0)
    const mean = count ? sum / count : 0
    const variance = count ? bins.reduce((s, n, i) => s + n * (start + i - mean) ** 2, 0) / count : 0
    return { count, weight: count / (width * height), mean, variance }
  })
})
const balance = computed(() => groups.value[0].weight * groups.value[1].weight)
const gap = computed(() => groups.value[1].mean - groups.value[0].mean)
const within = computed(() => groups.value.reduce((s, g) => s + g.weight * g.variance, 0))
const between = computed(() => balance.value * gap.value ** 2)
let snapshot: ImageData
let started = 0

function search() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
  started = performance.now()
  cursor.value = 1
  automatic.value = true
  mode.value = 'search'
}

function select(item: typeof methods[number]) {
  method.value = item
  if (scanning.value) search()
}

onFrame(frame => {
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
  } else {
    // 二值化会覆盖 RGB，始终从同一份灰度快照开始比较。
    frame.data.set(snapshot.data)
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
          <button v-for="(item, i) in methods" :key="item.id" :aria-pressed="method.id === item.id" @click="select(item)">
            {{ i + 1 }} {{ item.name }}{{ i === 3 ? '（大津法）' : '' }}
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
            <div v-if="method.id === 'balance' || method.id === 'between'" class="weights">
              <div :style="{ width: groups[0].weight * 100 + '%' }"></div>
            </div>
            <template v-if="valid && method.id !== 'balance'">
              <div v-if="method.id !== 'within'" class="distance"
                :style="{ left: (groups[0].mean + .5) / 256 * 100 + '%', width: gap / 256 * 100 + '%' }"></div>
              <template v-for="(group, i) in groups" :key="i">
                <div class="mean" :style="{ left: (group.mean + .5) / 256 * 100 + '%' }">
                  <span>{{ i ? 'μ₁' : 'μ₀' }}</span>
                </div>
              </template>
              <template v-if="method.id === 'within'">
                <template v-for="(n, g) in counts" :key="g">
                  <i v-if="n" class="deviation" :style="{
                    left: (g + .5) / 256 * 100 + '%',
                    '--dx': (groups[g < active ? 0 : 1].mean - g) / 256 * 100 + '%'
                  }"></i>
                </template>
              </template>
            </template>
          </div>
        </GrayHistogram>
        <VarianceCurve v-bind="result" :name="method.name" :best="best" :threshold="active" :scanning="scanning" />
        <div class="search">
          <button :disabled="scanning || result.first > result.last || !result.first" @click="search">
            {{ scanning ? '搜索中 ' + cursor + ' / 255' : '寻找最佳阈值' }}
          </button>
          <button v-if="mode !== 'live'" @click="mode = 'live'">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample" :class="{ scanning }">
        <div class="modes">
          <button :aria-pressed="automatic" :disabled="scanning" @click="automatic = true">自动 {{ best ?? '—' }}</button>
          <button :aria-pressed="!automatic" :disabled="scanning" @click="automatic = false">手动 {{ threshold }}</button>
        </div>
        <div v-if="!automatic" class="slider">
          0<input aria-label="手动阈值" v-model.number="threshold" type="range" min="0" max="255">255
        </div>
        <div :key="method.id" class="lesson">
          <b>{{ method.question }}</b>
          <table>
            <thead><tr><th>分组</th><th>像素数</th><th>占比 w</th><th>均值 μ</th></tr></thead>
            <tbody>
              <tr v-for="(group, i) in groups" :key="i">
                <th>{{ i ? '亮 ₁' : '暗 ₀' }}</th>
                <td>{{ group.count.toLocaleString() }}</td>
                <td>{{ (group.weight * 100).toFixed(1) }}%</td>
                <td>{{ group.count ? group.mean.toFixed(1) : '—' }}</td>
              </tr>
            </tbody>
          </table>
          <div class="formula">{{ method.formula }}</div>
          <template v-if="valid">
            <div v-if="method.id === 'within'">
              {{ groups[0].weight.toFixed(3) }} × {{ groups[0].variance.toFixed(1) }} +
              {{ groups[1].weight.toFixed(3) }} × {{ groups[1].variance.toFixed(1) }}
            </div>
            <template v-else>
              <div v-if="method.id !== 'gap'">占比乘积 {{ balance.toFixed(4) }}</div>
              <div v-if="method.id !== 'balance'">均值相差 {{ gap.toFixed(2) }}</div>
              <div v-if="method.id === 'between'">{{ balance.toFixed(4) }} × {{ gap.toFixed(2) }}²</div>
            </template>
            <strong>当前得分 {{ result.scores[active].toFixed(method.id === 'balance' ? 4 : 2) }}</strong>
          </template>
          <span v-else>{{ !result.first || result.first > result.last ? '整帧只有一种灰度，无法分组。' : '有一组为空，跳过此阈值。' }}</span>
          <div v-if="valid && (method.id === 'within' || method.id === 'between')" class="partition">
            总方差 {{ (within + between).toFixed(1) }} ≈ 类内 {{ within.toFixed(1) }} + 类间 {{ between.toFixed(1) }}
            <div><i :style="{ width: within / (within + between) * 100 + '%' }"></i></div>
          </div>
          <p>{{ method.reason }}</p>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
.methods, .histogram, .variance, .search { grid-column: 1 / -1; }
.methods { margin: 0; }
.methods button { font-size: clamp(12px, 1.7cqw, 15px); background: #121a1d; }
.methods button[aria-pressed=true] { background: #12322f; }
.step-7 canvas { position: static; display: block; width: min(100%, 52cqh, calc(95cqh - 380px)); height: auto; margin: 6px auto 0; }
.step-7 :deep(.plot) { height: 13cqh; }
.step-7 b { color: #ffbe70; }
.guide { position: relative; height: 36px; margin-bottom: 5px; }
.weights { position: absolute; inset: auto 0 0; height: 6px; background: #a2b6c3; overflow: hidden; }
.weights div { height: 100%; background: var(--accent); animation: grow .7s ease-out; transform-origin: left; }
.distance { position: absolute; top: 21px; border-top: 2px solid #ffda81; animation: grow .8s ease-out; }
.distance::before, .distance::after { position: absolute; top: -5px; content: ''; width: 6px; height: 6px; border: solid #ffda81; border-width: 0 0 2px 2px; }
.distance::before { left: 0; transform: rotate(45deg); }
.distance::after { right: 0; transform: rotate(225deg); }
.mean { position: absolute; top: 16px; height: calc(20px + 13cqh); border-left: 1px dashed white; pointer-events: none; z-index: 1; }
.mean span { position: absolute; bottom: 100%; transform: translateX(-50%); color: white; }
.deviation { position: absolute; top: 22px; width: 3px; height: 3px; background: var(--accent); animation: converge 2.2s ease-in-out infinite; }
.search { display: flex; gap: 8px; justify-content: center; }
.search button { border: 1px solid #39484a; padding: 9px 16px; border-radius: 8px; font-size: 14px; }
.search button:first-child { color: var(--accent); }
.search button:disabled { opacity: .8; }
.sample { margin-top: 14px; padding-top: 14px; }
.slider { margin-bottom: 12px; }
.lesson { font-size: 14px; line-height: 1.65; font-variant-numeric: tabular-nums; }
table { width: 100%; text-align: right; font-size: 13px; margin: 8px 0; }
th { color: #b4c2c5; font-weight: 400; }
th:first-child { text-align: left; }
.formula { font-size: 17px; color: var(--accent); }
.partition { margin-top: 6px; font-size: 12px; color: #b4c2c5; }
.partition div { height: 6px; border-radius: 4px; background: #ffda81; overflow: hidden; }
.partition i { display: block; height: 100%; background: var(--accent); }
.lesson p { font-size: 14px; margin-top: 8px; }
.lesson > div, .lesson > strong { display: block; animation: reveal .4s ease-out backwards; }
.lesson > div:nth-of-type(2) { animation-delay: .25s; }
.lesson > div:nth-of-type(3) { animation-delay: .55s; }
.lesson > div:nth-of-type(4) { animation-delay: .85s; }
.lesson > strong { animation-delay: 1.1s; }
.scanning .lesson > div, .scanning .lesson > strong { animation: none; }
@keyframes grow { from { transform: scaleX(0); } }
@keyframes converge { 0%, 20% { margin-left: 0; } 80%, 100% { margin-left: var(--dx); } }
@keyframes reveal { from { opacity: 0; transform: translateY(4px); } }
@container (max-width: 600px) {
  .methods { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
  .methods button { padding: 5px 0; }
  .step-7 { font-size: 12px; gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .step-7 *, .lesson > div, .lesson > strong { animation: none; }
}
</style>
