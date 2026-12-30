<script setup lang="ts">
import { trackRegion } from './dynamicRoi'
import { searchRadius } from '../18-template-matching/templateMatching'
import LessonPanel from '../../components/LessonPanel.vue'
import MatchingFrame from '../../components/MatchingFrame.vue'
import { origin, match } from '../../composables/templateState'

function locate(frame: ImageData, template: ImageData) {
  return trackRegion(frame, template, match.value ?? origin.value!)
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <MatchingFrame :locate="locate" />
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">橙色虚线 · 搜索范围 <code>±{{ searchRadius }} px</code></div>
        <template v-if="origin && match">
          <div class="label">模板左上角 <code>({{ origin.x }}, {{ origin.y }})</code></div>
          <div v-if="'previousX' in match" class="label">
            上次位置 <code>({{ match.previousX }}, {{ match.previousY }})</code>
          </div>
          <div class="label">青框 · 匹配位置 <code>({{ match.x }}, {{ match.y }})</code></div>
          <div class="label">相对初始位置 <code>({{ match.x - origin.x }}, {{ match.y - origin.y }}) px</code></div>
          <div class="label">最小 SAD <strong>{{ match.sad.toLocaleString() }}</strong></div>
        </template>
        <p v-else>松开鼠标或手指，保存框内的灰度模板。</p>
      </div>
    </template>
  </LessonPanel>
</template>
