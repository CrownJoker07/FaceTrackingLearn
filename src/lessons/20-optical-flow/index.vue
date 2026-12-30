<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
import { radius, estimateFlow } from './opticalFlow'
import { toGrayscale } from '../03-grayscale/toGrayscale'
import PixelAxes from '../../components/PixelAxes.vue'
import LessonPanel from '../../components/LessonPanel.vue'
import { onFrame, width, height } from '../../composables/useCamera'
import { point, pickPixel } from '../01-pixel/pixel'

const arrowScale = 6
const grayscale = useTemplateRef('grayscale')
const motion = shallowRef<ReturnType<typeof drawOpticalFlow>>()
let previousFrame: ImageData | undefined
let lastVideoFrame = -1

onFrame((frame, source) => {
  const frameNumber = source.getVideoPlaybackQuality().totalVideoFrames
  if (frameNumber > 0 && frameNumber === lastVideoFrame) return
  lastVideoFrame = frameNumber
  const grayCtx = grayscale.value!.getContext('2d')!
  toGrayscale(frame)
  grayCtx.putImageData(frame, 0, 0)
  if (previousFrame) motion.value = drawOpticalFlow(grayCtx, previousFrame, frame, point.value)
  previousFrame = frame
})

function drawOpticalFlow(ctx: CanvasRenderingContext2D, before: ImageData, after: ImageData, point: { x: number, y: number }) {
  function arrow(x: number, y: number, motion: ReturnType<typeof estimateFlow>) {
    if (!motion || motion.distance < 0.3) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.atan2(motion.dy, motion.dx))
    const length = motion.distance * arrowScale
    const tip = Math.min(5, length / 2)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(length, 0)
    ctx.lineTo(length - tip, -tip)
    ctx.moveTo(length, 0)
    ctx.lineTo(length - tip, tip)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.lineWidth = 2
  ctx.shadowBlur = 3
  ctx.shadowColor = '#000'
  ctx.strokeStyle = '#63efda'
  for (let y = 16; y < before.height; y += 32) {
    for (let x = 16; x < before.width; x += 32) {
      arrow(x, y, estimateFlow(before, after, x, y))
    }
  }
  const { x, y } = point
  const selected = estimateFlow(before, after, x, y)
  ctx.strokeStyle = '#ff943d'
  ctx.strokeRect(x - radius, y - radius, radius * 2 + 1, radius * 2 + 1)
  arrow(x, y, selected)
  ctx.restore()
  return selected
}
</script>

<template>
  <LessonPanel>
    <template #stage>
      <div class="frame step-20">
        <canvas class="gray" @click="pickPixel" ref="grayscale" :width="width" :height="height"></canvas>
        <PixelAxes :x="0" :y="0" />
      </div>
    </template>
    <template #panel>
      <div class="sample">
        <div class="label">橙框中心 <code>({{ point.x }}, {{ point.y }})</code></div>
        <template v-if="motion">
          <div class="label">水平 Δx <code>{{ motion.dx.toFixed(2) }} px</code></div>
          <div class="label">垂直 Δy <code>{{ motion.dy.toFixed(2) }} px</code></div>
          <div class="label">帧间距离 <strong>{{ motion.distance.toFixed(2) }} px</strong></div>
          <code>距离 = √(Δx² + Δy²)</code>
        </template>
        <p v-else-if="motion === null">无法可靠估计。请点选眉梢等纹理明显的位置，放慢动作。</p>
        <p v-else>等待下一帧…</p>
        <p>向右、向下为正。箭头放大 {{ arrowScale }} 倍，小于 0.3 px 时隐藏。</p>
      </div>
    </template>
  </LessonPanel>
</template>
