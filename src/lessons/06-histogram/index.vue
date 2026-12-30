<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { addPixels, countGrayValues } from './histogram'
import GrayHistogram from './GrayHistogram.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const blackCount = computed(() => counts.value.subarray(0, threshold.value).reduce((sum, n) => sum + n, 0))
const whiteCount = computed(() => counts.value.subarray(threshold.value).reduce((sum, n) => sum + n, 0))

const stage = useTemplateRef('stage')
const histogram = useTemplateRef('histogram')
const total = width * height
const mode = ref<'live' | 'playing' | 'frozen'>('live')
const playing = computed(() => mode.value === 'playing')
const progress = ref(0)
const peak = ref(0)
let snapshot: ImageData
let started = 0
let finishedAt = 0
const flights = shallowRef<{ x: number, y: number, gray: number }[]>([])

function showBinary(frame: ImageData) {
  binarize(frame, threshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
}

watch(threshold, () => {
  if (mode.value === 'frozen') showBinary(new ImageData(snapshot.data.slice(), width, height))
})

function play() {
  const canvas = grayscale.value!
  snapshot = canvas.getContext('2d')!.getImageData(0, 0, width, height)
  peak.value = Math.max(...countGrayValues(snapshot))
  counts.value = new Uint32Array(256)
  progress.value = 0
  started = performance.now()
  mode.value = 'playing'
}

// 从第一行向下扫描，每行抽一个像素演示飞行，落地时统计整行。
const rowMs = 10
const flightMs = 800
function animate() {
  const now = performance.now()
  const ctx = grayscale.value!.getContext('2d')!
  if (progress.value === total) {
    if (now - finishedAt >= 1500) {
      ctx.putImageData(snapshot, 0, 0)
      mode.value = 'frozen'
    }
    return
  }
  const elapsed = now - started
  const source = grayscale.value!.getBoundingClientRect()
  const target = histogram.value!.bars!.getBoundingClientRect()
  const origin = stage.value!.getBoundingClientRect()
  const launched = Math.min(height, Math.floor(elapsed / rowMs) + 1)
  const landed = Math.max(0, Math.floor((elapsed - flightMs) / rowMs) + 1)
  ctx.clearRect(0, 0, width, launched)
  const end = Math.min(landed, height) * width
  if (end > progress.value) {
    const next = counts.value.slice()
    addPixels(snapshot, next, progress.value, end)
    counts.value = next
    progress.value = end
  }

  const dots = []
  for (let row = landed; row < launched; row++) {
    const t = (elapsed - row * rowMs) / flightMs
    // 相邻行错开取样，覆盖画面左右两侧。
    const column = Math.floor(width * ((row * 0.61803398875) % 1))
    const gray = snapshot.data[(row * width + column) * 4]
    const x = source.left + (column + 0.5) / width * source.width
    const y = source.top + (row + 0.5) / height * source.height
    const destX = target.left + (gray + 0.5) / 256 * target.width
    const destY = target.bottom - counts.value[gray] / peak.value * target.height
    dots.push({ gray,
      x: x + (destX - x) * t - origin.left,
      y: y + (destY - y) * t * t - origin.top })
  }
  flights.value = dots
  if (progress.value === total) finishedAt = now
}

onFrame((frame) => {
  if (playing.value) return animate()
  if (mode.value === 'frozen') return
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  counts.value = countGrayValues(frame)
  showBinary(frame)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div ref="stage" class="frame step-6">
        <div class="summary">
          <div>二维灰度图 · {{ width }} × {{ height }}
            <strong>{{ total.toLocaleString('zh-CN') }} 个灰度值</strong>
            <span>按位置查灰度</span>
          </div>
          <span aria-hidden="true">→</span>
          <div>一维直方图 · 0～255
            <strong>{{ counts.length }} 个计数</strong>
            <span>按灰度查像素数</span>
          </div>
        </div>
        <div class="images" :class="{ hidden: progress === total && playing }">
          <div>灰度图<canvas @click="!playing && play()" ref="grayscale" aria-label="灰度图" :width="width" :height="height"></canvas></div>
          <div v-if="playing" class="explain">
            <strong>相同灰度的像素落在同一根柱子上</strong>
            <span>每落入一个像素，计数加 1</span>
            <span>动画抽样展示，统计全部像素</span>
          </div>
          <div v-show="!playing">二值图<canvas ref="binary" aria-label="二值图" :width="width" :height="height"></canvas></div>
        </div>
        <div v-for="(dot, i) in flights" :key="i" class="dot"
          :style="{ left: dot.x + 'px', top: dot.y + 'px', background: 'rgb(' + [dot.gray, dot.gray, dot.gray].join(',') + ')' }"></div>
        <GrayHistogram ref="histogram" :counting-peak="playing ? peak : undefined" :counts="counts" :threshold="threshold">
          <div class="regions" :class="{ hidden: playing }">
            <span>← 转为黑色</span>
            <b>阈值 {{ threshold }}</b>
            <span>转为白色 →</span>
          </div>
          <div class="split" :class="{ hidden: playing }" :style="{ '--cut': threshold / 256 * 100 + '%' }"></div>
        </GrayHistogram>
        <div v-if="playing" class="progress">
          <span v-if="progress === total">直方图记录每种灰度有多少个像素，不记录它们的位置。</span>
          <span v-else>已统计 {{ progress.toLocaleString() }} / {{ total.toLocaleString() }} 个像素</span>
          <progress :value="progress" :max="total"></progress>
        </div>
        <div v-else class="threshold">
          <label for="threshold">阈值 <strong>{{ threshold }}</strong></label>
          <div class="slider">
            0
            <input id="threshold" v-model.number="threshold" type="range" min="0" max="255">
            255
          </div>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="actions">
        <button :disabled="playing" @click="play()">{{ playing ? '正在统计…' : mode === 'live' ? '播放统计过程' : '重新播放' }}</button>
        <button v-if="mode !== 'live'" @click="mode = 'live'; flights = []">恢复实时画面</button>
      </div>
      <div v-if="!playing" class="sample">
        <div class="label">当前阈值 <b>{{ threshold }}</b></div>
        <div class="label"><span>黑色 · 灰度 ＜ {{ threshold }}</span><strong>{{ blackCount.toLocaleString('zh-CN') }} 个像素</strong></div>
        <div class="label"><span>白色 · 灰度 ≥ {{ threshold }}</span><strong>{{ whiteCount.toLocaleString('zh-CN') }} 个像素</strong></div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-6 { width: 94cqw; aspect-ratio: auto; text-align: center; }
.summary {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  max-width: 760px;
  margin: 0 auto 14px;
  font-size: clamp(11px, 1.5cqw, 14px);
}
.summary strong { display: block; margin: 3px 0; font-size: clamp(15px, 2cqw, 21px); }
.summary div span { color: #b4c2c5; }
.summary > span { color: var(--accent); font-size: 24px; }
.images {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: min(100%, 132cqh, calc(200cqh - 730px));
  margin: 0 auto 12px;
  font-size: 14px;
}
.images canvas { position: static; display: block; height: auto; margin-top: 6px; }
.regions { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.regions span:first-child { color: var(--accent); }
.regions span:last-child { color: white; }
b, .threshold strong { color: #ffbe70; }
.split {
  height: 12px;
  background: linear-gradient(to right, black var(--cut), white var(--cut));
  outline: 1px solid #637579;
}
.label span::before {
  content: '';
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 6px;
  border: 1px solid #637579;
  background: black;
  vertical-align: -2px;
}
.label:last-child span::before { background: white; }
.step-6 .slider { margin-inline: 30px 0; }
.step-6 .slider input { accent-color: #ffbe70; }
.actions { display: flex; gap: 8px; margin-top: 14px; }
.actions button { flex: 1; padding: 10px 2px; border: 1px solid #39484a; border-radius: 8px; font-size: 14px; }
.actions button:first-child { color: var(--accent); }
.images canvas[aria-label="灰度图"] { pointer-events: auto; cursor: crosshair; }
.explain { display: grid; align-content: center; gap: 8px; font-size: clamp(11px, 1.6cqw, 16px); color: #b4c2c5; }
.hidden { visibility: hidden; }
.progress { margin-top: 12px; }
progress { display: block; width: 100%; height: 16px; margin-top: 8px; accent-color: var(--accent); }
.dot { position: absolute; pointer-events: none; z-index: 4; width: 6px; height: 6px; transform: translate(-50%, -50%); outline: 1px solid var(--accent); }
</style>
