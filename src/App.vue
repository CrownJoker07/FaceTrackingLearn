<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { startCamera, drawCameraFrame } from './camera'
import { drawChannels } from './drawChannels'
import { drawGrayscale } from './drawGrayscale'
import { formatGrayMatrix } from './formatGrayMatrix'

const video = useTemplateRef('video')
const color = useTemplateRef('color')
const red = useTemplateRef('red')
const green = useTemplateRef('green')
const blue = useTemplateRef('blue')
const alpha = useTemplateRef('alpha')
const grayscale = useTemplateRef('grayscale')
const width = 64
const height = 48
const status = ref('请允许浏览器访问摄像头。')
const matrix = ref('')
const centerPixel = ref('')
let stream: MediaStream | undefined
let animation: number

function stop() {
  cancelAnimationFrame(animation)
  stream?.getTracks().forEach(track => track.stop())
}

onMounted(async () => {
  try {
    const source = video.value!
    stream = await startCamera(source)
    if (!video.value) return stop()
    await source.play()
    if (!color.value) return

    const colorCtx = color.value.getContext('2d', { willReadFrequently: true })!
    const channelContexts = [red, green, blue, alpha].map(canvas => canvas.value!.getContext('2d')!)
    const grayCtx = grayscale.value!.getContext('2d')!
    status.value = ''

    const drawFrame = () => {
      const frame = drawCameraFrame(source, colorCtx)
      centerPixel.value = drawChannels(frame, channelContexts)
      drawGrayscale(frame, grayCtx)
      matrix.value = formatGrayMatrix(frame)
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
    <h1>从零学面部追踪：用眉毛控制游戏</h1>
    <p v-if="status" role="status">{{ status }}</p>
    <video ref="video" hidden autoplay muted playsinline></video>

    <section>
      <h2>第一步 · 获取摄像头画面</h2>
      <p>把当前帧绘制到 {{ width }} × {{ height }} 的画布上，读取每个像素的红、绿、蓝和透明度。</p>
      <canvas ref="color" :width="width" :height="height"></canvas>
      <h3>拆解 RGBA 通道</h3>
      <p>R、G、B 分别显示红、绿、蓝的强度。A 用黑白表示透明度，黑色为完全透明，白色为完全不透明。</p>
      <div class="channels">
        <figure>
          <figcaption>R 红色</figcaption>
          <canvas ref="red" :width="width" :height="height"></canvas>
        </figure>
        <figure>
          <figcaption>G 绿色</figcaption>
          <canvas ref="green" :width="width" :height="height"></canvas>
        </figure>
        <figure>
          <figcaption>B 蓝色</figcaption>
          <canvas ref="blue" :width="width" :height="height"></canvas>
        </figure>
        <figure>
          <figcaption>A 透明度</figcaption>
          <canvas ref="alpha" :width="width" :height="height"></canvas>
        </figure>
      </div>
      <p v-if="centerPixel">四张图中心位置的数值合起来，就是原图的一个像素 <code>[{{ centerPixel }}]</code></p>
    </section>

    <section>
      <h2>第二步 · 绘制灰度图</h2>
      <p>按 RGB 的权重计算亮度，再把同一个灰度值写入三个颜色通道。</p>
      <code>灰度值 = round(0.299 × R + 0.587 × G + 0.114 × B)</code>
      <canvas ref="grayscale" :width="width" :height="height"></canvas>
    </section>

    <section>
      <h2>第三步 · 查看灰度矩阵</h2>
      <p>按灰度图上的位置逐行排列数字。每个数字对应一个像素，0 是黑色，255 是白色。</p>
      <pre>{{ matrix }}</pre>
    </section>
  </main>
</template>

<style>
body { margin: 0; background: #101215; color: #eef1f5; font-family: system-ui, sans-serif; }
main { width: min(96%, 1200px); margin: 32px auto; container-type: inline-size; }
h1 { font-size: 26px; }
section { margin-top: 32px; }
h2 { font-size: 20px; margin: 0; }
h3 { font-size: 18px; margin: 24px 0 0; }
.channels { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
figure { margin: 0; }
figcaption { font-size: 14px; }
.channels canvas { margin-top: 6px; }
p, code { color: #c1c8d1; line-height: 1.6; }
p { margin: 8px 0; }
canvas, pre {
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 4 / 3;
  display: block;
  margin: 12px 0 0;
}
pre {
  background: #202328;
  text-align: center;
  font: max(6px, 0.645cqw) / 1.5625cqw ui-monospace, monospace;
  overflow: auto;
}
</style>
