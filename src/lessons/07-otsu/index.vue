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
  { id: 'balance', name: '数量均衡', metric: '占比乘积',
    rule: '黑色像素占比 × 白色像素占比，越大越好。' },
  { id: 'gap', name: '灰度差距', metric: '平均灰度差',
    rule: '亮组平均灰度减去暗组平均灰度，差值越大越好。' },
  { id: 'within', name: '组内相似度', metric: '类内方差',
    rule: '每个像素与本组平均灰度的差先平方，再对所有像素取平均，越小越好。' },
  { id: 'between', name: '大津法', metric: '类间方差',
    rule: '两组占比的乘积 × 两组平均灰度差的平方，越大越好。' },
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
const active = computed(() => scanning.value ? cursor.value : best.value ?? 0)
const valid = computed(() => best.value !== null && active.value >= result.value.first && active.value <= result.value.last)
const groups = computed(() => {
  const t = active.value
  return [counts.value.subarray(0, t), counts.value.subarray(t)].map((bins, index) => {
    const start = index === 0 ? 0 : t
    const count = bins.reduce((sum, n) => sum + n, 0)
    const sum = bins.reduce((sum, n, i) => sum + (start + i) * n, 0)
    const mean = count ? sum / count : 0
    return { weight: count / (width * height), mean }
  })
})
const gap = computed(() => groups.value[1].mean - groups.value[0].mean)
let snapshot: ImageData
let started = 0

function search() {
  if (mode.value === 'live') snapshot = grayscale.value!.getContext('2d')!.getImageData(0, 0, width, height)
  started = performance.now()
  cursor.value = 1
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
            {{ i + 1 }} {{ item.name }}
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
        <VarianceCurve v-bind="result" :name="method.metric" :best="best" :threshold="active" :scanning="scanning" />
        <div class="search">
          <button :disabled="scanning || result.first > result.last || !result.first" @click="search">
            {{ scanning ? '搜索中 ' + cursor + ' / 255' : '寻找最佳阈值' }}
          </button>
          <button v-if="mode !== 'live'" @click="mode = 'live'">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample"><b>{{ method.name }}</b> · {{ method.rule }}</div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
.methods, .histogram, .variance, .search { grid-column: 1 / -1; }
.methods { margin: 0; }
.methods button { font-size: clamp(12px, 1.7cqw, 15px); background: #121a1d; }
.methods button[aria-pressed=true] { background: #12322f; }
.step-7 canvas { position: static; display: block; width: min(100%, 50cqh, calc(95cqh - 438px)); height: auto; margin: 6px auto 0; }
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
@keyframes grow { from { transform: scaleX(0); } }
@keyframes converge { 0%, 20% { margin-left: 0; } 80%, 100% { margin-left: var(--dx); } }
@container (max-width: 600px) {
  .methods { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
  .methods button { padding: 5px 0; }
  .step-7 { font-size: 12px; gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .step-7 * { animation: none; }
}
</style>
