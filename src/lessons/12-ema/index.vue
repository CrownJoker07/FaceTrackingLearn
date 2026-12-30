<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import SignalChart from '../../components/SignalChart.vue'
import { reference, gap, alpha, latest, previous } from '../../composables/tracking'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
      <SignalChart />
    </template>
    <template #panel>
      <div class="sample comparison">
        <CalibrationControls />
        <p v-if="gap !== null && !reference">放松眉毛，校准后开始采样。</p>
        <label class="label" for="alpha">平滑系数 α <strong>{{ alpha.toFixed(1) }}</strong></label>
        <input id="alpha" type="range" min="0.1" max="1" step="0.1" v-model.number="alpha">
        <div class="label">原始位移 <code>{{ latest?.raw.toFixed(2) ?? '—' }} px</code></div>
        <div class="label">平滑位移 <strong>{{ latest?.smooth.toFixed(2) ?? '—' }} px</strong></div>
        <code>Sₜ = α × xₜ + (1 − α) × Sₜ₋₁</code>
        <p v-if="latest && previous" class="calculation">
          {{ alpha.toFixed(1) }} × ({{ latest.raw.toFixed(2) }}) +
          {{ (1 - alpha).toFixed(1) }} × ({{ previous.smooth.toFixed(2) }})
          ≈ {{ latest.smooth.toFixed(2) }}
        </p>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
#alpha { width: 100%; margin: 0 0 12px; accent-color: var(--accent); }
.comparison .calculation { margin: 6px 0; font-size: 13px; line-height: 1.65; font-variant-numeric: tabular-nums; }
</style>
