<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { bestThreshold, scoreThresholds } from './otsu'
import GrayHistogram from '../06-histogram/GrayHistogram.vue'
import VarianceCurve from './VarianceCurve.vue'
import VarianceDemo from './VarianceDemo.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'

const methods = [
  { id: 'gap', name: '① 比较明暗差异', metric: '平均灰度差',
    rule: '亮组平均灰度 − 暗组平均灰度' },
  { id: 'weighted', name: '② 加入像素占比', metric: '加权灰度差',
    rule: '暗组占比 × 亮组占比 × 平均灰度差' },
  { id: 'between', name: '③ 比较组内差异', metric: '组间方差',
    rule: '暗组占比 × 亮组占比 × 平均灰度差²' },
] as const
const method = ref<typeof methods[number]>(methods[0])
const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const result = computed(() => scoreThresholds(counts.value, method.value.id))
const mode = ref<'live' | 'gather' | 'rescore' | 'search' | 'frozen'>('live')
const scanning = computed(() => mode.value === 'search')
const explaining = computed(() => mode.value === 'gather' || mode.value === 'rescore')
const cursor = ref(1)
const best = computed(() => bestThreshold(result.value, scanning.value ? cursor.value : 255))
const original = ref(0)
const active = computed(() => explaining.value ? original.value : scanning.value ? cursor.value : best.value ?? 0)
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
const globalMean = computed(() => counts.value.reduce((sum, n, g) => sum + n * g, 0) / (width * height))
const totalVariance = computed(() =>
  counts.value.reduce((sum, n, g) => sum + n * (g - globalMean.value) ** 2, 0) / (width * height))
const withinVariance = computed(() =>
  counts.value.reduce((sum, n, g) => sum + n * (g - groups.value[g < active.value ? 0 : 1].mean) ** 2, 0) / (width * height))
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

function explain() {
  started = performance.now()
  mode.value = method.value.id === 'between' ? 'gather' : 'rescore'
}

function select(item: typeof methods[number]) {
  if (item.id === method.value.id) return
  const previous = explaining.value ? original.value : bestThreshold(result.value, 255)
  method.value = item
  if (item.id !== 'gap' && previous !== null) {
    freeze()
    original.value = previous
    explain()
  } else if (explaining.value) {
    mode.value = 'frozen'
  } else if (scanning.value) {
    search()
  }
}

onFrame(frame => {
  if (mode.value === 'live') {
    toGrayscale(frame)
    grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
    counts.value = countGrayValues(frame)
  } else {
    // 二值化会覆盖 RGB，始终从同一份灰度快照开始比较。
    frame.data.set(snapshot.data)
    const elapsed = performance.now() - started
    if (mode.value === 'gather' && elapsed >= 13000) {
      started = performance.now()
      mode.value = 'rescore'
    } else if (mode.value === 'rescore' && elapsed >= (method.value.id === 'between' ? 7500 : 5000)) {
      search()
    } else if (scanning.value) {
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
        <div class="methods modes" role="group" aria-label="阈值评分实验">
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
        <VarianceDemo v-if="explaining && method.id === 'between'" :counts="counts" :threshold="active"
          :mean="globalMean" :groups="groups" :total="totalVariance" :within="withinVariance" />
        <GrayHistogram v-else :counts="counts" :threshold="active">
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
        <div v-if="mode === 'gather'" class="rescore">
          <span>上排用一个均值代表全图，下排用两个均值分别代表暗组和亮组。</span>
          <b>方块移动得越远，用均值代替它的灰度时，误差就越大。</b>
          <span>分成两组后，平均平方误差减少了多少？</span>
        </div>
        <div v-else-if="mode === 'rescore' && method.id === 'between'" class="rescore">
          <span>总方差 − 组内方差 = 组间方差</span>
          <b>{{ totalVariance.toFixed(4) }} − {{ withinVariance.toFixed(4) }} ≈ {{ result.scores[original].toFixed(2) }}</b>
          <span>按占比加权 · {{ groups[0].weight.toFixed(6) }} × {{ (globalMean - groups[0].mean).toFixed(4) }}²
            + {{ groups[1].weight.toFixed(6) }} × {{ (groups[1].mean - globalMean).toFixed(4) }}²</span>
          <span>化简后 · {{ groups[0].weight.toFixed(6) }} × {{ groups[1].weight.toFixed(6) }} × {{ gap.toFixed(4) }}² ≈ {{ result.scores[original].toFixed(2) }}</span>
        </div>
        <div v-else-if="mode === 'rescore'" class="rescore">
          <span>保留阈值 {{ original }} · 灰度差 {{ gap.toFixed(2) }} · 重新评分</span>
          <b>{{ groups[0].weight.toFixed(6) }} × {{ groups[1].weight.toFixed(6) }} × {{ gap.toFixed(2) }} ≈ {{ result.scores[original].toFixed(4) }}</b>
        </div>
        <VarianceCurve v-else v-bind="result" :name="method.metric" :best="best" :threshold="active" :scanning="scanning" />
        <div class="search">
          <button v-if="explaining" @click="search">跳过讲解，立即搜索</button>
          <button v-else :disabled="scanning || result.first > result.last || !result.first" @click="search">
            {{ scanning ? '搜索中 ' + cursor + ' / 255' : '寻找最佳阈值' }}
          </button>
          <button v-if="method.id === 'between' && mode === 'frozen'" @click="original ||= active; explain()">重播聚拢动画</button>
          <button v-if="mode !== 'live'" @click="mode = 'live'; original = 0">恢复实时画面</button>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <template v-if="method.id === 'gap'">
          <b>两组均值相差越大，眉毛和皮肤就分得越开吗？</b>
          <p>组里的像素越少，一个极暗的点就越容易拉低整组的均值。</p>
        </template>
        <b v-else-if="method.id === 'weighted'">把像素占比算进去，避免几个极暗的点单独成组就拿高分。</b>
        <template v-else-if="mode === 'gather'">
          <b>用均值 45 代表暗组的每个像素，哪行更准？</b>
          <p>每格是一个像素。两行的均值和占比相同，上一种方法给了同分。</p>
          <div class="examples">
            <span></span><span>暗组 · 均值 45</span><span>亮组 · 均值 185</span>
            <template v-for="(row, label) in { A: [[40,45,50],[180,185,190]], B: [[10,45,80],[150,185,220]] }" :key="label">
              <b>{{ label }}</b>
              <div v-for="group in row" :key="group[0]">
                <span v-for="g in group" :key="g" :style="{ background: 'rgb(' + g + ' ' + g + ' ' + g + ')', color: g < 128 ? 'white' : 'black' }">{{ g }}</span>
              </div>
            </template>
          </div>
          <p>A 行暗组的灰度与 45 相差 −5、0、+5。直接相加会抵消，B 行也一样。</p>
          <p>把每个偏差平方，再取平均，就能看出哪组更集中。这个数叫<strong>方差</strong>。</p>
          <div class="formula">A　[(−5)² + 0² + 5²] ÷ 3 ≈ 16.67<br>B　[(−35)² + 0² + 35²] ÷ 3 ≈ 816.67</div>
          <p>A 的方差更小，用 45 代表这些像素更准。</p>
        </template>
        <template v-else-if="mode === 'rescore'">
          <b>哪个阈值能让两组内部的误差最小？</b>
          <p>同一张图的总方差固定。组内方差越小，分组省下的误差就越多。这部分叫作<strong>组间方差</strong>。</p>
          <p>把两组均值看成两个点。求它们的方差，就把各自到全图均值的距离平方，再按占比相加。</p>
        </template>
        <b v-else-if="mode === 'frozen'">让组内方差最小，也就是让组间方差最大。这就是<strong>大津法（Otsu）</strong>。</b>
        <b v-else>同一帧的总方差固定。组间方差越大，组内方差就越小。</b>
        <p v-if="mode !== 'gather'" class="formula">得分 = {{ method.rule }}</p>
        <p v-if="valid && method.id === 'between' && !explaining">组内方差 {{ withinVariance.toFixed(2) }} · 组间方差 {{ result.scores[active].toFixed(2) }}</p>
        <p v-else-if="valid && mode !== 'gather'">暗组（黑）{{ groups[0].percent }} · 亮组（白）{{ groups[1].percent }}</p>
        <template v-if="method.id === 'gap'">
          <p v-if="mode === 'live'" class="action">点击「寻找最佳阈值」，观察二值图里的眉毛。</p>
          <p v-else-if="scanning">黄色箭头越长，两组均值相差越大。</p>
          <template v-else>
            <p>灰度值大于或等于 {{ active }} 的像素都显示为白色。如果眉毛和皮肤的灰度值都在这个范围内，二值图就分不出它们了。</p>
            <p class="action">试试「{{ methods[1].name }}」。</p>
          </template>
        </template>
        <template v-else-if="method.id === 'weighted'">
          <p>我们已经考虑了两组之间的明暗差异和像素数量。</p>
          <p class="action">但分到同一组的像素，明暗真的相似吗？</p>
        </template>
        <p v-else-if="mode === 'rescore'" class="action">保留原阈值重新打分，稍后自动搜索。</p>
        <p v-else-if="mode === 'frozen' && valid" class="action">看看二值图，眉毛和皮肤分开了吗？</p>
        <p v-if="method.id === 'between' && mode === 'frozen' && original && original !== active">原阈值 {{ original }} 得 {{ result.scores[original].toFixed(2) }} 分，最佳阈值 {{ active }} 得 {{ result.scores[active].toFixed(2) }} 分。</p>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { align-self: start; margin-top: 12px; width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; text-align: center; font-size: 14px; }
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
.examples { display: grid; grid-template-columns: auto 1fr 1fr; align-items: center; gap: 6px 10px; margin-top: 10px; text-align: center; font-size: 13px; }
.examples div { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; }
.examples div span { line-height: 34px; border: 1px solid #ffffff30; border-radius: 3px; }
.formula { color: #edf4f3; font-weight: 600; }
@container (max-width: 600px) {
  .methods { gap: 4px; }
  .methods button { padding: 7px 0; font-size: clamp(11px, 3cqw, 12px); }
  .search button { padding: 8px 6px; font-size: 12px; }
  .step-7 { font-size: 12px; gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .step-7 * { animation: none; }
}
</style>
