<script setup lang="ts">
import { ref, watch } from 'vue'
import { isRisingEdge } from './edgeDetection'
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import { reference, gap, latest, upper, lower, raised } from '../../composables/tracking'

const jumps = ref(0)
watch(reference, () => { jumps.value = 0 })
watch(raised, (current, prior) => {
  if (isRisingEdge(prior, current)) jumps.value++
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame />
      <div class="signal jump-demo">
        <div class="jump-score">上升沿 · 0 → 1 <strong>跳跃 {{ jumps }} 次</strong></div>
        <div class="ground">
          <div :key="jumps" class="jumper" :class="{ jumping: jumps > 0 }"></div>
        </div>
      </div>
    </template>
    <template #panel>
      <div class="sample comparison">
        <CalibrationControls />
        <p v-if="gap !== null && !reference">放松眉毛，校准后开始判定。</p>
        <div class="label">进入 / 退出阈值 <code>{{ upper }} / {{ lower }} px</code></div>
        <code>上次为 0 且这次为 1 → 跳跃</code>
        <div class="label">平滑位移 <code>{{ latest?.smooth.toFixed(2) ?? '—' }} px</code></div>
        <div class="label">当前状态
          <output :class="{ raised }"><template v-if="raised !== null">{{ raised ? 1 : 0 }} · </template>{{ raised === null ? '—' : raised ? '抬眉' : '未抬眉' }}</output>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.ground { height: 22cqh; margin-bottom: 2cqh; border-bottom: 2px solid #59706e; display: flex; justify-content: center; align-items: end; }
.jumper { width: 8cqh; aspect-ratio: 1; border-radius: 22%; background: var(--accent); position: relative; }
.jumper::before { content: ''; position: absolute; top: 31%; left: 36%; width: 9%; height: 19%; background: #0b1012; box-shadow: 2.3cqh 0 #0b1012; }
.jumping { animation: jump-once .58s; }
@keyframes jump-once {
  0% { transform: translateY(0); animation-timing-function: ease-out; }
  50% { transform: translateY(-13cqh); animation-timing-function: ease-in; }
  100% { transform: translateY(0); }
}
</style>
