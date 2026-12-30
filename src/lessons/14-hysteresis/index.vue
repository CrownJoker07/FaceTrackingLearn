<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import SignalChart from '../../components/SignalChart.vue'
import { reference, gap, latest, upper, lower, raised } from '../../composables/tracking'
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
        <p v-if="gap !== null && !reference">放松眉毛，校准后开始判定。</p>
        <label class="label" for="upper">进入阈值 ≥ <b>{{ upper }} px</b></label>
        <input id="upper" type="range" :min="lower + 1" max="30" v-model.number="upper">
        <label class="label" for="lower">退出阈值 ≤ <b class="release">{{ lower }} px</b></label>
        <input id="lower" type="range" min="0" :max="upper - 1" v-model.number="lower">
        <div class="label">平滑位移 <code>{{ latest?.smooth.toFixed(2) ?? '—' }} px</code></div>
        <div class="label">当前状态
          <output :class="{ raised }">{{ raised === null ? '—' : raised ? '抬眉' : '未抬眉' }}</output>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>
