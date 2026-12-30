<script setup lang="ts">
import { step } from './composables/session'
import LessonPanel from './components/LessonPanel.vue'
import LessonNav from './components/LessonNav.vue'
import { lessons } from './lessons'
import { useCamera, status } from './composables/useCamera'
import { watchTracking } from './composables/tracking'

useCamera()
watchTracking()
</script>

<template>
  <main>
    <header>
      <h1>从零学面部追踪<span>：用眉毛控制游戏</span></h1>
      <div class="status" :class="{ ready: !status }">{{ status ? '等待画面' : '实时采集' }}</div>
    </header>
    <video ref="video" hidden autoplay muted playsinline></video>
    <LessonNav />
    <LessonPanel v-if="status && step !== 0" />
    <component v-else :is="lessons[step].component" />
  </main>
</template>
