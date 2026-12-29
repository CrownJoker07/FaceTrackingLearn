<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'

const video = useTemplateRef('video')
const color = useTemplateRef('color')
const canvas = useTemplateRef('canvas')
const status = ref('请允许浏览器访问摄像头。')
let stream: MediaStream | undefined
let animation: number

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
    status.value = ''

    const drawFrame = () => {
      ctx.drawImage(source, 0, 0, target.width, target.height)
      colorCtx.drawImage(target, 0, 0)
      const frame = ctx.getImageData(0, 0, target.width, target.height)
      const { data } = frame
      for (let i = 0; i < data.length; i += 4) {
        const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
        data[i] = data[i + 1] = data[i + 2] = gray
      }
      ctx.putImageData(frame, 0, 0)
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
    <h1>实时灰度对比</h1>
    <section>
      <figure>
        <figcaption>原始彩色画面</figcaption>
        <video ref="video" hidden autoplay muted playsinline></video>
        <canvas ref="color" width="64" height="48"></canvas>
      </figure>
      <figure>
        <figcaption>手写灰度画面</figcaption>
        <canvas ref="canvas" width="64" height="48"></canvas>
      </figure>
    </section>
    <p v-if="status" role="status">{{ status }}</p>
  </main>
</template>

<style>
body { background: #101215; color: #eef1f5; font-family: system-ui, sans-serif; }
main { width: min(92vw, 1440px); margin: 5vh auto; }
h1 { font-size: 20px; }
section { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
figure { margin: 0; min-width: 0; }
video, canvas { width: 100%; max-height: 80vh; object-fit: contain; margin-top: 8px; }
</style>
