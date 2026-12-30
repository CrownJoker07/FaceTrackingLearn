<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import { binarize } from '../05-binary/binarize'
import { countGrayValues } from '../06-histogram/histogram'
import { otsu } from './otsu'
import GrayHistogram from '../06-histogram/GrayHistogram.vue'
import VarianceCurve from './VarianceCurve.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { threshold, automatic } from '../../composables/session'

const grayscale = useTemplateRef('grayscale')
const binary = useTemplateRef('binary')
const counts = shallowRef(new Uint32Array(256))
const result = computed(() => otsu(counts.value))
const activeThreshold = computed(() =>
  automatic.value ? result.value.threshold ?? 0 : threshold.value
)
const groups = computed(() => {
  const t = activeThreshold.value
  return [counts.value.subarray(0, t), counts.value.subarray(t)].map((bins, index) => {
    const start = index === 0 ? 0 : t
    const count = bins.reduce((sum, n) => sum + n, 0)
    const sum = bins.reduce((sum, n, i) => sum + (start + i) * n, 0)
    return { count, weight: count / (width * height), mean: count ? sum / count : null }
  })
})

onFrame((frame) => {
  toGrayscale(frame)
  grayscale.value!.getContext('2d')!.putImageData(frame, 0, 0)
  counts.value = countGrayValues(frame)
  binarize(frame, activeThreshold.value)
  binary.value!.getContext('2d')!.putImageData(frame, 0, 0)
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-7">
        <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
        <canvas class="binary" ref="binary" :width="width" :height="height"></canvas>
        <span>灰度图</span><span>二值图</span>
        <GrayHistogram :counts="counts" :threshold="activeThreshold" />
        <VarianceCurve :scores="result.scores" :best="result.threshold" :threshold="activeThreshold" />
      </div>
    </template>
    <template #equation>
      <div class="equation">
        <strong>σ²<sub>B</sub>(t) = w₀ × w₁ × (μ₀ − μ₁)²</strong>
        <div>w = 组内像素数 ÷ 总像素数</div>
        <div>μ = 组内灰度总和 ÷ 组内像素数</div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="modes">
          <button :aria-pressed="automatic" @click="automatic = true">自动 {{ result.threshold ?? '—' }}</button>
          <button :aria-pressed="!automatic" @click="automatic = false">手动 {{ threshold }}</button>
        </div>
        <div v-if="!automatic" class="slider">
          0
          <input aria-label="手动阈值" v-model.number="threshold" type="range" min="0" max="255">
          255
        </div>
        <p v-if="automatic && result.threshold === null">整帧只有一种灰度，暂时全部显示为白色。</p>
        <template v-else>
          <table>
            <thead><tr><th>分组</th><th>像素数</th><th>占比 w</th><th>均值 μ</th></tr></thead>
            <tbody>
              <tr v-for="(group, i) in groups" :key="i">
                <th>{{ i === 0 ? '暗 ₀' : '亮 ₁' }}</th>
                <td>{{ group.count.toLocaleString() }}</td>
                <td>{{ group.weight.toFixed(4) }}</td>
                <td>{{ group.mean?.toFixed(1) ?? '—' }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="groups.some(group => !group.count)">有一组为空，无法比较均值。请调整阈值。</p>
          <div v-else class="calculation">
            {{ groups[0].weight.toFixed(4) }} × {{ groups[1].weight.toFixed(4) }}
            × ({{ groups[0].mean?.toFixed(1) }} − {{ groups[1].mean?.toFixed(1) }})²
            ≈ <strong>{{ result.scores[activeThreshold].toFixed(1) }}</strong>
          </div>
        </template>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.step-7 { width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: center; font-size: 14px; }
.step-7 > span { grid-row: 1; }
.step-7 .gray, .step-7 .binary {
  position: static;
  grid-row: 2;
  justify-self: center;
  width: min(100%, 53cqh);
  height: auto;
  opacity: 1;
}
.step-7 .histogram, .step-7 .variance { grid-column: 1 / -1; }
.step-7 :deep(.plot) { height: 15cqh; }
.equation, .calculation { margin-top: 10px; font-size: 14px; line-height: 1.65; font-variant-numeric: tabular-nums; }
.equation strong { font-size: 17px; }
.equation ~ .sample { margin-top: 12px; padding-top: 12px; }
.sample table { width: 100%; text-align: right; font-size: 13px; font-variant-numeric: tabular-nums; }
.sample th { color: #b4c2c5; font-weight: 400; }
.sample th:first-child { text-align: left; }
</style>
