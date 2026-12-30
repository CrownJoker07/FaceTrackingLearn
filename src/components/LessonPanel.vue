<script setup lang="ts">
import { computed } from 'vue'
import { lessons } from '../lessons'
import { status } from '../composables/useCamera'
import { step } from '../composables/session'

const lesson = computed(() => lessons[step.value])
</script>

<template>
  <section>
    <div class="stage">
      <p v-if="step !== 0 && status" role="status">{{ status }}</p>
      <slot v-else name="stage" />
    </div>
    <aside>
      <article :key="step">
        <small>{{ step === 0 ? '学习目标' : '步骤 ' + String(step).padStart(2, '0') }}</small>
        <h2>{{ lesson.title }}</h2>
        <p class="goal">{{ lesson.goal }}</p>
        <p class="action">{{ lesson.action }}</p>
        <slot v-if="!status" name="panel" />
        <p class="finding">{{ lesson.finding }}</p>
        <slot name="equation" />
        <ol v-if="lesson.questions">
          <li v-for="question in lesson.questions" :key="question">{{ question }}</li>
        </ol>
        <p class="next">{{ lesson.next }}</p>
      </article>
      <div class="controls">
        <button aria-label="上一步" :disabled="step === 0" @click="step--">← 上一步</button>
        <button aria-label="下一步" :disabled="step === lessons.length - 1" @click="step++">下一步 →</button>
      </div>
    </aside>
  </section>
</template>

<style scoped>
.goal { white-space: pre-line; }
.finding { margin-top: 16px; }
ol { padding-left: 1.5em; line-height: 1.9; }
li::marker { color: var(--accent); }
</style>
