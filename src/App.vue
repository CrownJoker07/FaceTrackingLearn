<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'

const video = useTemplateRef('video')
const color = useTemplateRef('color')
const canvas = useTemplateRef('canvas')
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
    status.value = ''

    const drawFrame = () => {
      ctx.drawImage(source, 0, 0, target.width, target.height)
      if (!showPixels.value) colorCtx.drawImage(target, 0, 0)
      const frame = ctx.getImageData(0, 0, target.width, target.height)
      const { data } = frame
      let colors = ''
      let grays = ''
      for (let i = 0; i < data.length; i += 4) {
        const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
        if (showPixels.value) {
          const separator = (i / 4 + 1) % target.width === 0 ? '\n' : ' '
          colors += String(data[i + channel.value]).padStart(3) + separator
          grays += String(gray).padStart(3) + separator
        }
        data[i] = data[i + 1] = data[i + 2] = gray
      }
      if (showPixels.value) {
        colorValues.value = colors
        grayValues.value = grays
      } else {
        ctx.putImageData(frame, 0, 0)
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
  <main :class="{ pixels: showPixels }">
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
        <canvas v-show="!showPixels" ref="color" width="64" height="48"></canvas>
        <pre v-show="showPixels" ref="colorMatrix" @scroll="syncScroll(colorMatrix!, grayMatrix!)">{{ colorValues }}</pre>
      </figure>
      <figure>
        <figcaption>{{ showPixels ? '灰度值' : '手写灰度画面' }}</figcaption>
        <canvas v-show="!showPixels" ref="canvas" width="64" height="48"></canvas>
        <pre v-show="showPixels" ref="grayMatrix" @scroll="syncScroll(grayMatrix!, colorMatrix!)">{{ grayValues }}</pre>
      </figure>
    </section>
    <p v-if="status" role="status">{{ status }}</p>
  </main>
</template>

<style>
body { background: #101215; color: #eef1f5; font-family: system-ui, sans-serif; }
main { width: min(92vw, 1440px); margin: 5vh auto; }
.pixels { width: 98%; margin: 0 auto; }
.pixels h1 { margin: 8px 0; }
h1 { font-size: 20px; }
header { display: flex; align-items: center; justify-content: space-between; }
button, select { color: inherit; background: #292d33; border: 1px solid #50555d; border-radius: 6px; padding: 5px 10px; cursor: pointer; }
figcaption { display: flex; align-items: center; gap: 8px; min-height: 32px; }
pre {
  margin: 8px 0 0;
  padding: 6px;
  background: #202328;
  border-radius: 8px;
  /* 每行 64 个三位数和 63 个空格，按列宽调整等宽字体。 */
  font: clamp(4px, 0.62cqw, 12px) ui-monospace, monospace;
  line-height: clamp(1.3em, 1.6vh, 2em);
  max-height: calc(100dvh - 120px);
  overflow: auto;
}
section { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
figure { margin: 0; min-width: 0; container-type: inline-size; }
video, canvas { width: 100%; max-height: 80vh; object-fit: contain; margin-top: 8px; }
</style>
