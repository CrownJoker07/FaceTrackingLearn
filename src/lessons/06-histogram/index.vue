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
let matrix: number[][]
const flights = shallowRef<{ x: number, y: number, gray: number, scale: number }[]>([])

function showBinary(frame: ImageData) {
  binarize(frame, threshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
}

watch(threshold, () => {
  if (mode.value === 'frozen') showBinary(new ImageData(snapshot.data.slice(), width, height))
})

function play() {
  const canvas = grayscale.value!
  const ctx = canvas.getContext('2d')!
  snapshot = ctx.getImageData(0, 0, width, height)
  // 每格显示中心像素的灰度，统计仍使用完整快照。
  const cols = Math.max(4, Math.floor(canvas.clientWidth / 30))
  const rows = Math.round(cols * height / width)
  const w = width / cols
  const h = height / rows
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + w * 0.42 + 'px monospace'
  matrix = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const x = (c + 0.5) * w
    const y = (r + 0.5) * h
    const gray = snapshot.data[(Math.floor(y) * width + Math.floor(x)) * 4]
    ctx.fillStyle = 'rgb(' + gray + ' ' + gray + ' ' + gray + ')'
    ctx.fillRect(Math.floor(c * w), Math.floor(r * h), Math.ceil(w) + 1, Math.ceil(h) + 1)
    ctx.fillStyle = gray < 128 ? '#fff' : '#000'
    ctx.fillText(String(gray), x, y)
    return gray
  }))
  peak.value = Math.max(...countGrayValues(snapshot))
  counts.value = new Uint32Array(256)
  progress.value = 0
  started = performance.now()
  mode.value = 'playing'
}

const previewMs = 1800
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
  const elapsed = now - started - previewMs
  if (elapsed < 0) return
  const rows = matrix.length
  const rowMs = 4800 / rows
  const source = grayscale.value!.getBoundingClientRect()
  const target = histogram.value!.bars!.getBoundingClientRect()
  const origin = stage.value!.getBoundingClientRect()
  const launched = Math.min(rows, Math.floor(elapsed / rowMs) + 1)
  const landed = Math.max(0, Math.floor((elapsed - flightMs) / rowMs) + 1)
  ctx.clearRect(0, 0, width, Math.floor(launched * height / rows))
  const end = Math.floor(Math.min(landed, rows) * height / rows) * width
  if (end > progress.value) {
    const next = counts.value.slice()
    addPixels(snapshot, next, progress.value, end)
    counts.value = next
    progress.value = end
  }

  const dots: typeof flights.value = []
  for (let row = landed; row < launched; row++) {
    const t = (elapsed - row * rowMs) / flightMs
    const y = source.top + (row + 0.5) / rows * source.height
    matrix[row].forEach((gray, col) => {
      const x = source.left + (col + 0.5) / matrix[row].length * source.width
      const destX = target.left + (gray + 0.5) / 256 * target.width
      const destY = target.bottom - counts.value[gray] / peak.value * target.height
      dots.push({ gray, scale: 1 - t ** 3,
        x: x + (destX - x) * t - origin.left,
        y: y + (destY - y) * t * t - origin.top })
    })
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
          <div>{{ playing ? '灰度值 · 0～255' : '灰度图' }}<canvas @click="!playing && play()" ref="grayscale" aria-label="灰度图" :width="width" :height="height"></canvas></div>
          <div v-if="playing" class="explain">
            <strong>每个数字代表一个像素的灰度</strong>
            <span>相同的数字落到同一根柱子上</span>
            <span>动画抽样展示，统计全部像素</span>
          </div>
          <div v-show="!playing">二值图<canvas ref="binary" aria-label="二值图" :width="width" :height="height"></canvas></div>
        </div>
        <div v-for="(dot, i) in flights" :key="i" class="dot"
          :style="{ left: dot.x + 'px', top: dot.y + 'px', scale: dot.scale }">{{ dot.gray }}</div>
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
.dot { position: absolute; pointer-events: none; z-index: 4; translate: -50% -50%; font: bold 13px monospace; color: var(--accent); background: #081212; padding: 2px; border-radius: 3px; }
</style>
