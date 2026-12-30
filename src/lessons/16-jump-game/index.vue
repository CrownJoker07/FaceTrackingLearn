<script setup lang="ts">
import { watch } from 'vue'
import { useJumpGame } from './jumpGame'
import { isRisingEdge } from '../15-edge-detection/edgeDetection'
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import { reference, gap, relative, latest, upper, lower, raised } from '../../composables/tracking'

const { game, playerX, size, obstacleWidth, jump, advanceGame, resetGame } = useJumpGame()
watch(reference, resetGame)
watch(raised, (current, prior) => {
  if (isRisingEdge(prior, current)) jump()
})

function advance() {
  advanceGame(performance.now(), relative.value !== null)
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <TrackingFrame @measured="advance" />
      <div class="signal game">
        <div class="jump-score">
          <span v-if="!reference">框选眉眼并校准</span>
          <span v-else-if="relative === null">信号丢失 · 暂停</span>
          <span v-else-if="game.phase === 'over'">碰撞！放松后抬眉重试</span>
          <span v-else>{{ game.phase === 'ready' ? '抬眉开始' : '越过障碍 +1' }}</span>
          <strong>得分 {{ game.score }}</strong>
        </div>
        <svg viewBox="0 0 720 176" role="img" aria-label="抬眉控制方块跳过障碍">
          <path d="M0 148L80 84L132 119L224 52L326 131L415 87L482 121L585 45L720 148Z" fill="#142d32"/>
          <path d="M0 148L132 110L232 144L386 96L514 138L666 103L720 125V148Z" fill="#204146"/>
          <path d="M0 148H720" stroke="#63efda" stroke-width="2"/>
          <path d="M0 161H720" stroke="#39615f" stroke-dasharray="12 16" :stroke-dashoffset="-game.obstacles[0].x"/>
          <g :transform="'translate(' + playerX + ' ' + (148 - size - game.height) + ')'">
            <rect :width="size" :height="size" rx="6" :fill="game.phase === 'over' ? '#ff726e' : 'var(--accent)'"/>
            <path d="M12 9v6M21 9v6" stroke="#09181b" stroke-width="3"/>
          </g>
          <g v-for="(block, i) in game.obstacles" :key="i" :transform="'translate(' + block.x + ' ' + (148 - block.height) + ')'">
            <rect :width="obstacleWidth" :height="block.height" fill="#ff943d"/>
            <path d="M5 16L13 8L21 16" stroke="#65381a" stroke-width="3" fill="none"/>
          </g>
        </svg>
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
          <output :class="{ raised }">{{ raised === null ? '—' : raised ? '抬眉' : '未抬眉' }}</output>
        </div>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.game svg { display: block; width: 100%; height: 27cqh; background: #0e1d23; }
.game .jump-score { margin-bottom: 4px; }
</style>
