<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import { region, currentY, baseline, displacement } from '../../composables/tracking'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
    </template>
    <template #panel>
      <div class="sample">
        <div class="modes">
          <button :disabled="currentY === null" @click="baseline = currentY">
            {{ baseline === null ? '校准基准位置' : '重新校准' }}
          </button>
        </div>
        <p v-if="!region">先拖框选中一侧眉毛。</p>
        <p v-else-if="currentY === null">未检测到黑色像素，请检查选框。</p>
        <div class="label">虚线 · 基准 y <code>{{ baseline?.toFixed(1) ?? '—' }}</code></div>
        <div class="label">橙线 · 当前 y <code>{{ currentY?.toFixed(1) ?? '—' }}</code></div>
        <p>位移 = 基准 y − 当前 y</p>
        <code v-if="displacement !== null && baseline !== null && currentY !== null">
          {{ baseline.toFixed(1) }} − {{ currentY.toFixed(1) }} ≈
          <strong>{{ displacement >= 0.05 ? '+' : '' }}{{ Number(displacement.toFixed(1)) }} px</strong>
        </code>
      </div>
    </template>
  </LessonPanel>
</template>
