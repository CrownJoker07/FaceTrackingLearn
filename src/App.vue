<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'

const camera = useTemplateRef<HTMLVideoElement>('camera')
const color = useTemplateRef<HTMLCanvasElement>('color')
const gray = useTemplateRef<HTMLCanvasElement>('gray')
const status = ref('请允许浏览器访问摄像头。')
let animation: number
let stream: MediaStream | undefined

onMounted(async () => {
  const video = camera.value!
  const canvas = color.value!
  const grayCanvas = gray.value!
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const grayCtx = grayCanvas.getContext('2d')!

  function drawFrame() {
    ctx.drawImage(video, 0, 0)
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
    // frame.data 中每四个值依次为一个像素的红、绿、蓝和透明度。
    const data = frame.data
    for (let y = 0; y < frame.height; y++) {
      for (let x = 0; x < frame.width; x++) {
        const index = (y * frame.width + x) * 4
        const gray = Math.round(
          0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]
        )
        data[index] = gray
        data[index + 1] = gray
        data[index + 2] = gray
      }
    }
    grayCtx.putImageData(frame, 0, 0)
    animation = requestAnimationFrame(drawFrame)
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true })
    if (!camera.value) {
      stream.getTracks().forEach(track => track.stop())
      return
    }
    video.srcObject = stream
    await video.play()
    if (!camera.value) return
    canvas.width = grayCanvas.width = video.videoWidth
    canvas.height = grayCanvas.height = video.videoHeight
    status.value = ''
    animation = requestAnimationFrame(drawFrame)
  } catch (error) {
    status.value = '无法启动摄像头：' + (error instanceof Error ? error.message : String(error))
  }
})

onUnmounted(() => {
  cancelAnimationFrame(animation)
  stream?.getTracks().forEach(track => track.stop())
})
</script>

<template>
  <main>
    <h1>实时灰度对比</h1>
    <video ref="camera" hidden muted playsinline></video>
    <section>
      <figure>
        <figcaption>原始彩色画面</figcaption>
        <canvas ref="color"></canvas>
      </figure>
      <figure>
        <figcaption>手写灰度画面</figcaption>
        <canvas ref="gray"></canvas>
      </figure>
    </section>
    <p v-if="status" role="status">{{ status }}</p>
  </main>
</template>

<style>
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #101215;
  color: #eef1f5;
  font: 16px system-ui, sans-serif;
}
main { width: min(92vw, 1440px); }
h1 { font-size: 20px; }
section { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
figure { margin: 0; min-width: 0; }
figcaption { margin-bottom: 8px; }
canvas {
  display: block;
  width: 100%;
  max-height: 80vh;
  object-fit: contain;
  background: #050608;
  border-radius: 12px;
}
</style>
