<script setup lang="ts">
import { region, eye, editingEye, currentY, reference, gap, calibrate } from '../composables/tracking'
</script>

<template>
  <div class="modes">
    <button :aria-pressed="!editingEye" @click="editingEye = false">框选眉毛</button>
    <button :aria-pressed="editingEye" @click="editingEye = true">框选眼睛</button>
  </div>
  <div class="modes">
    <button :disabled="gap === null" @click="calibrate">{{ reference ? '重新校准' : '校准眉眼间距' }}</button>
  </div>
  <p v-if="!region || !eye">请选择目标，再在画面上拖框。</p>
  <p v-else-if="gap === null">未找到{{ currentY === null ? '眉毛' : '眼睛' }}暗像素，请检查选框。</p>
</template>
