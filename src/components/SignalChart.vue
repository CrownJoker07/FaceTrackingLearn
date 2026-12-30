<script setup lang="ts">
import { step } from '../composables/session'
import { points, capacity, lower, entryThreshold, chartLimit } from '../composables/tracking'
</script>

<template>
  <div class="signal">
    <div class="legend">
      <span v-if="step === 12">原始位移</span>
      <span v-else>┄ {{ step === 14 ? '进入' : '阈值' }} {{ entryThreshold }} px</span>
      <span v-if="step === 14" class="release">┄ 退出 {{ lower }} px</span>
      <strong>EMA 平滑位移 (px)</strong>
    </div>
    <div class="chart">
      <span>+{{ chartLimit }}</span><span>0</span><span>−{{ chartLimit }}</span>
      <svg :viewBox="'0 0 ' + (capacity - 1) + ' 100'" preserveAspectRatio="none" aria-label="眉毛位移曲线">
        <line v-if="step >= 13" x1="0" x2="100%" :y1="50 - entryThreshold / chartLimit * 50"
          :y2="50 - entryThreshold / chartLimit * 50" stroke="#ff943d" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" />
        <polyline v-else :points="points('raw', chartLimit)" stroke="#ff943d" />
        <line v-if="step === 14" x1="0" x2="100%" :y1="50 - lower / chartLimit * 50"
          :y2="50 - lower / chartLimit * 50" stroke="#8abaff" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" />
        <polyline :points="points('smooth', chartLimit)" stroke="var(--accent)" />
      </svg>
    </div>
    最近 {{ capacity }} 次采样 →
  </div>
</template>

<style scoped>
.legend { display: flex; gap: clamp(4px, 1cqw, 14px); flex-wrap: wrap; margin-bottom: 12px; }
.legend span { color: #ff943d; }
.chart { position: relative; margin: 0 0 10px 38px; height: 18cqh; border: 1px solid var(--line); }
.chart::before { content: ''; position: absolute; inset: 50% 0 auto; border-top: 1px dashed #536367; }
.chart span { position: absolute; right: calc(100% + 6px); top: 0; transform: translateY(-50%); }
.chart span:nth-child(2) { top: 50%; }
.chart span:nth-child(3) { top: 100%; }
.chart svg { position: relative; width: 100%; height: 100%; overflow: visible; }
.chart polyline { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
</style>
