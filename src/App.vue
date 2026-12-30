<script setup lang="ts">
import { step } from './composables/session'
import Preface from './components/Preface.vue'
import LessonPanel from './components/LessonPanel.vue'
import LessonNav from './components/LessonNav.vue'
import { lessons } from './lessons'
import { useCamera, status } from './composables/useCamera'
import { watchTracking } from './composables/tracking'

const { canStart, start } = useCamera()
watchTracking()
</script>

<template>
  <main>
    <header>
      <h1>从零学面部追踪<span>：用眉毛控制游戏</span></h1>
      <div v-if="step >= 0 || !status || canStart" class="camera-status">
        <div v-if="step === 0 && status" role="status">{{ status }}</div>
        <div v-else-if="!canStart" class="status" :class="{ ready: !status }">{{ status ? '等待画面' : '实时采集' }}</div>
        <button v-if="canStart" class="camera" @click="start">开启摄像头</button>
      </div>
    </header>
    <video ref="video" hidden autoplay muted playsinline></video>
    <LessonNav />
    <Preface v-if="step === -1" />
    <LessonPanel v-else-if="status && step !== 0" />
    <component v-else :is="lessons[step].component" />
  </main>
</template>

<style scoped>
.camera-status { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
.camera { flex: none; padding: 8px 12px; border: 1px solid var(--accent); border-radius: 8px; color: var(--accent); font-size: 14px; }
[role="status"] { color: #a8babc; font-size: 14px; }
</style>
