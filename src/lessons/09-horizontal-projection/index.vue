<script setup lang="ts">
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import { region, browY } from '../../composables/tracking'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">框内行号 y 从 0 开始</div>
        <code>平均 y = Σ(y × P(y)) / ΣP(y)</code>
        <p v-if="!region">在画面上拖框选中眉毛。</p>
        <p v-else-if="browY === null">框内没有黑色像素，请重新框选。</p>
        <template v-else>
          <p>原图 y = 选框顶部 + 平均 y</p>
          <code>{{ region.y }} + {{ browY.toFixed(1) }} ≈ <strong>{{ (region.y + browY).toFixed(1) }} px</strong></code>
        </template>
      </div>
    </template>
  </LessonPanel>
</template>
