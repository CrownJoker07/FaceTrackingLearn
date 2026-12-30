<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import { region, localThreshold } from '../../composables/tracking'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
    </template>
    <template #panel>
      <div class="sample">
        <template v-if="region">
          <div class="label">左上角 <code>({{ region.x }}, {{ region.y }})</code></div>
          <div class="label">选区尺寸 <code>{{ region.width }} × {{ region.height }} px</code></div>
          <div class="label">局部 Otsu 阈值 <strong>{{ localThreshold ?? '—' }}</strong></div>
          <p v-if="localThreshold === null">只有一种灰度，无法分组，暂时显示为白色。</p>
        </template>
        <span v-else>框选后查看局部图像和阈值。</span>
      </div>
    </template>
  </LessonPanel>
</template>
