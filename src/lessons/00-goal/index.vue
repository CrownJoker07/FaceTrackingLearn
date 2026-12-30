<script setup lang="ts">
import GoalDemo from './GoalDemo.vue'
import LessonPanel from '../../components/LessonPanel.vue'
</script>

<template>
  <LessonPanel>
    <template #stage>
      <GoalDemo />
    </template>
  </LessonPanel>
</template>
