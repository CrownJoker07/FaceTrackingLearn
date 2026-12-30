<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import { currentY, eyeY, reference, gap, absolute, relative } from '../../composables/tracking'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
    </template>
    <template #panel>
      <div class="sample comparison">
        <CalibrationControls />
        <div class="label">眉毛 y / 眼睛 y <code>{{ currentY?.toFixed(1) ?? '—' }} / {{ eyeY?.toFixed(1) ?? '—' }}</code></div>
        <div class="label">基准间距 <code>{{ reference?.gap.toFixed(1) ?? '—' }} px</code></div>
        <div class="label">当前间距 <code>{{ gap?.toFixed(1) ?? '—' }} px</code></div>
        <div class="label">绝对位移 <code>{{ absolute?.toFixed(1) ?? '—' }} px</code></div>
        <div class="label">相对位移 <strong>{{ relative?.toFixed(1) ?? '—' }} px</strong></div>
      </div>
    </template>
  </LessonPanel>
</template>
