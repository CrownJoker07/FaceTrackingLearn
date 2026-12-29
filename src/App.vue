<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { drawImages } from './drawImages'
import { formatPixelValues } from './formatPixelValues'

const video = useTemplateRef('video')
const color = useTemplateRef('color')
const canvas = useTemplateRef('canvas')
const width = 64
const height = 48
const status = ref('请允许浏览器访问摄像头。')
const showPixels = ref(false)
const channel = ref(0)
const colorValues = ref('')
const grayValues = ref('')
const colorMatrix = useTemplateRef('colorMatrix')
const grayMatrix = useTemplateRef('grayMatrix')
let stream: MediaStream | undefined
let animation: number

function syncScroll(source: HTMLElement, target: HTMLElement) {
  target.scrollLeft = source.scrollLeft
  target.scrollTop = source.scrollTop
}

function stop() {
  cancelAnimationFrame(animation)
  stream?.getTracks().forEach(track => track.stop())
}

onMounted(async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true })
    const source = video.value
    if (!source) return stop()
    source.srcObject = stream
    await source.play()

    const target = canvas.value
    if (!target) return
    const colorCtx = color.value!.getContext('2d')!
    const ctx = target.getContext('2d', { willReadFrequently: true })!
    const scale = Math.min(source.videoWidth / width, source.videoHeight / height)
    const cropWidth = width * scale
    const cropHeight = height * scale
    const x = (source.videoWidth - cropWidth) / 2
    const y = (source.videoHeight - cropHeight) / 2
    status.value = ''

    const drawFrame = () => {
      ctx.drawImage(source, x, y, cropWidth, cropHeight, 0, 0, width, height)
      const frame = ctx.getImageData(0, 0, width, height)
      if (showPixels.value) {
        const { colors, grays } = formatPixelValues(frame, channel.value)
        colorValues.value = colors
        grayValues.value = grays
      } else {
        drawImages(frame, colorCtx, ctx)
      }
      animation = requestAnimationFrame(drawFrame)
    }
    drawFrame()
  } catch (error) {
    stop()
    status.value = '无法启动摄像头：' + (error instanceof Error ? error.message : String(error))
  }
})

onUnmounted(stop)
</script>

<template>
  <main>
    <header>
      <h1>实时灰度对比</h1>
      <button :disabled="!!status" @click="showPixels = !showPixels">
        {{ showPixels ? '图像视图' : '像素值视图' }}
      </button>
    </header>
    <section>
      <figure>
        <figcaption>
          {{ showPixels ? '颜色通道' : '原始彩色画面' }}
          <select v-if="showPixels" v-model="channel" aria-label="颜色通道">
            <option :value="0">R</option>
            <option :value="1">G</option>
            <option :value="2">B</option>
          </select>
        </figcaption>
        <video ref="video" hidden autoplay muted playsinline></video>
        <canvas v-show="!showPixels" ref="color" :width="width" :height="height"></canvas>
        <pre v-show="showPixels" ref="colorMatrix" @scroll="syncScroll(colorMatrix!, grayMatrix!)">{{ colorValues }}</pre>
      </figure>
      <figure>
        <figcaption>{{ showPixels ? '灰度值' : '手写灰度画面' }}</figcaption>
        <canvas v-show="!showPixels" ref="canvas" :width="width" :height="height"></canvas>
        <pre v-show="showPixels" ref="grayMatrix" @scroll="syncScroll(grayMatrix!, colorMatrix!)">{{ grayValues }}</pre>
      </figure>
    </section>
    <p v-if="status" role="status">{{ status }}</p>
  </main>
</template>

<style>
body { margin: 4px; background: #101215; color: #eef1f5; font-family: system-ui, sans-serif; }
header, figcaption { padding: 0 4px; }
h1 { margin: 6px 0; font-size: 20px; }
header { display: flex; align-items: center; justify-content: space-between; }
button, select { color: inherit; background: #292d33; border: 1px solid #50555d; border-radius: 6px; padding: 5px 10px; cursor: pointer; }
figcaption { display: flex; align-items: center; gap: 8px; min-height: 32px; }
canvas, pre {
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 4 / 3;
  display: block;
  margin: 4px 0 0;
}
pre {
  padding: 0;
  background: #202328;
  text-align: center;
  font: max(4px, 0.645cqw) / 1.5625cqw ui-monospace, monospace;
  overflow: auto;
}
section { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
figure { margin: 0; min-width: 0; container-type: inline-size; }
</style>
