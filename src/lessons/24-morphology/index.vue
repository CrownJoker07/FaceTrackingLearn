<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { skinRanges } from '../../composables/session'
import { createSkinMasks } from '../22-skin-detection/skinDetection'
import { analyzeComponents } from '../23-cca/connectedComponents'
import { morphology } from './morphology'

const original = useTemplateRef('original')
const opening = useTemplateRef('opening')
const closing = useTemplateRef('closing')
const candidate = useTemplateRef('candidate')
const masks = Array.from({ length: 3 }, () => new ImageData(width, height))
const temp = new ImageData(width, height)
const opened = new ImageData(width, height)
const closed = new ImageData(width, height)
const labels = new Uint32Array(width * height)
const queue = new Uint32Array(width * height)
const beforeCount = ref(0)
const afterCount = ref(0)

onFrame(frame => {
  createSkinMasks(frame, masks, skinRanges.value)
  const skin = masks[2]
  original.value!.getContext('2d')!.putImageData(skin, 0, 0)

  // 开运算：小白点被腐蚀掉后，再膨胀也不会恢复。
  morphology(skin, temp, 'erode')
  morphology(temp, opened, 'dilate')
  opening.value!.getContext('2d')!.putImageData(opened, 0, 0)

  // 闭运算：从开运算的结果继续，先让白区向小孔内扩张。
  morphology(opened, temp, 'dilate')
  morphology(temp, closed, 'erode')
  closing.value!.getContext('2d')!.putImageData(closed, 0, 0)

  const before = analyzeComponents(skin, labels, queue)
  const after = analyzeComponents(closed, labels, queue)
  beforeCount.value = before.count
  afterCount.value = after.count
  const ctx = candidate.value!.getContext('2d')!
  ctx.putImageData(frame, 0, 0)
  if (before.largest) {
    const box = before.largest
    ctx.strokeStyle = '#ffad62'
    ctx.lineWidth = 8
    ctx.strokeRect(box.x, box.y, box.width, box.height)
  }
  if (after.largest) {
    const box = after.largest
    ctx.strokeStyle = '#60efd6'
    ctx.lineWidth = 4
    ctx.strokeRect(box.x, box.y, box.width, box.height)
  }
})
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame comparison">
        <div><canvas ref="original" :width="width" :height="height"></canvas><b>肤色掩膜</b></div>
        <div><canvas ref="opening" :width="width" :height="height"></canvas><b>开运算 · 去噪</b></div>
        <div><canvas ref="closing" :width="width" :height="height"></canvas><b>再闭运算 · 填洞</b></div>
        <div><canvas ref="candidate" :width="width" :height="height"></canvas><b>人脸候选框</b></div>
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">连通域数量 <code>{{ beforeCount }} → {{ afterCount }}</code></div>
        <div class="label"><span class="before">橙框 · 处理前</span><strong>青框 · 处理后</strong></div>
        <span v-if="!afterCount">处理后没有保留肤色区域。</span>
      </div>
    </template>
  </LessonPanel>
</template>

<style scoped>
.comparison { display: grid; grid-template-columns: 1fr 1fr; gap: 1%; }
.comparison div { position: relative; }
.comparison b {
  position: absolute;
  bottom: 3%;
  right: 3%;
  padding: 3px 7px;
  border-radius: 4px;
  background: #080c0ee6;
  font-size: clamp(10px, 1.5cqw, 14px);
}
.before { color: #ffad62; }
</style>
