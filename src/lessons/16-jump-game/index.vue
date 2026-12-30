<script setup lang="ts">
import { watch } from 'vue'
import { useJumpGame } from './jumpGame'
import { isRisingEdge } from '../15-edge-detection/edgeDetection'
import LessonPanel from '../../components/LessonPanel.vue'
import TrackingFrame from '../../components/TrackingFrame.vue'
import CalibrationControls from '../../components/CalibrationControls.vue'
import { reference, gap, relative, latest, upper, lower, raised } from '../../composables/tracking'

const { game, obstacles, finishX, playerX, size, obstacleWidth, jump, advanceGame, resetGame } = useJumpGame()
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
          <span v-else-if="game.phase === 'over'">撞上了「{{ obstacles[game.score].label }}」· 放松后抬眉重试</span>
          <span v-else-if="game.phase === 'won'">新年快乐！放松后抬眉重玩</span>
          <span v-else-if="game.phase === 'ready'">2026 · 抬眉出发</span>
          <span v-else>{{ game.score === obstacles.length ? '跨年啦！' : '跳过「' + obstacles[game.score].label + '」' }}</span>
          <strong>{{ game.score }} / {{ obstacles.length }}</strong>
        </div>
        <svg viewBox="0 0 720 176" role="img" aria-label="抬眉跳过加班、内耗和焦虑，迎接 2027">
          <path d="M0 148L80 84L132 119L224 52L326 131L415 87L482 121L585 45L720 148Z" fill="#142d32"/>
          <path d="M0 148L132 110L232 144L386 96L514 138L666 103L720 125V148Z" fill="#204146"/>
          <path d="M0 148H720" stroke="#63efda" stroke-width="2"/>
          <path d="M0 161H720" stroke="#39615f" stroke-dasharray="12 16" :stroke-dashoffset="game.distance"/>
          <g v-if="game.phase === 'won'" text-anchor="middle">
            <g v-for="(x, i) in [140, 560, 650]" :key="x"
              :transform="'translate(' + x + ' ' + [54, 84, 42][i] + ')'"
              :stroke="i === 1 ? '#ffb764' : '#63efda'" stroke-width="3" stroke-linecap="round">
              <path v-for="n in 12" :key="n" d="M0 16V30" :transform="'rotate(' + n * 30 + ')'"/>
            </g>
            <text x="360" y="78" fill="#63efda" font-size="74" font-weight="900">2027</text>
            <text x="360" y="119" fill="white" font-size="24">把烦恼留在 2026</text>
          </g>
          <g v-else :transform="'translate(' + finishX + ' 0)'">
            <path d="M0 148V12H120" stroke="#63efda" stroke-width="3" stroke-dasharray="6 5"/>
            <path d="M120 12H228L215 32L228 52H120Z" fill="#63efda"/>
            <text x="134" y="42" font-size="29" font-weight="900" fill="#09181b">2027</text>
          </g>
          <g :transform="'translate(' + playerX + ' ' + (148 - size - game.height) + ')'">
            <rect :width="size" :height="size" rx="6" :fill="game.phase === 'over' ? '#ff726e' : 'var(--accent)'"/>
            <path d="M12 9v6M21 9v6" stroke="#09181b" stroke-width="3"/>
          </g>
          <g v-for="block in obstacles" :key="block.label" :transform="'translate(' + (block.x - game.distance) + ' ' + (148 - block.height) + ')'">
            <rect :width="obstacleWidth" :height="block.height" rx="5" fill="#ff943d"/>
            <text :x="obstacleWidth / 2" :y="block.height / 2 + 7" text-anchor="middle"
              font-size="21" font-weight="bold" fill="#291706">{{ block.label }}</text>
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
