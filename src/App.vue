<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { startCamera, drawCameraFrame } from './camera'
import { drawChannels } from './drawChannels'
import { drawGrayscale } from './drawGrayscale'
import { drawGrayMatrix } from './formatGrayMatrix'

const steps = [
  { name: '获取图像', title: '从一帧开始', description: '摄像头画面被缩小到 64 × 48。每个方格都是一个像素。进入下一步时，画面会定格。' },
  { name: '拆解通道', title: '分离红、绿、蓝', description: '同一个像素，分别看它的红、绿、蓝分量。第四张图用明暗表示透明度，白色代表完全不透明。' },
  { name: '灰度化', title: '把颜色变成亮度', description: '将红、绿、蓝分别乘以权重，再求和取整。绿色的权重最大，透明度保持原值。' },
  { name: '灰度矩阵', title: '用数字看见图像', description: '每个数字对应原来的一格像素。0 是黑色，255 是白色。观察眉毛附近，数值比额头更低吗？' },
]
const channels = ['R', 'G', 'B', 'A']
const video = useTemplateRef('video')
const color = useTemplateRef('color')
const red = useTemplateRef('red')
const green = useTemplateRef('green')
const blue = useTemplateRef('blue')
const alpha = useTemplateRef('alpha')
const grayscale = useTemplateRef('grayscale')
const matrix = useTemplateRef('matrix')
const step = ref(0)
const playing = ref(false)
const progress = ref(0)
const status = ref('请允许浏览器访问摄像头。')
const pixel = ref<number[]>([])
const gray = ref(0)
const width = 64
const height = 48
const center = (height / 2 * width + width / 2) * 4
let stream: MediaStream | undefined
let animation: number
let lastTime = 0

function selectStep(index: number) {
  playing.value = false
  progress.value = 0
  step.value = index
}

function togglePlayback() {
  if (step.value === steps.length - 1) selectStep(0)
  playing.value = !playing.value
}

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
    const matrixCtx = matrix.value!.getContext('2d')!
    let frozen = false
    status.value = ''

    function update(time: number) {
      if (playing.value) {
        progress.value += Math.min(time - lastTime, 100) / 5000
        if (progress.value >= 1) {
          step.value++
          progress.value = 0
          if (step.value === steps.length - 1) playing.value = false
        }
      }
      lastTime = time

      if (step.value === 0) {
        const frame = drawCameraFrame(source, colorCtx)
        pixel.value = Array.from(frame.data.slice(center, center + 4))
        frozen = false
      } else if (!frozen) {
        // 从已显示的原图读取一次，后续三步共用这一帧。
        const frame = colorCtx.getImageData(0, 0, width, height)
        drawChannels(frame, channelContexts)
        drawGrayscale(frame, grayCtx)
        gray.value = frame.data[center]
        drawGrayMatrix(frame, matrixCtx)
        frozen = true
      }
      animation = requestAnimationFrame(update)
    }
    update(performance.now())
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
      <h1>从零学面部追踪<span>：用眉毛控制游戏</span></h1>
      <div class="status" :class="{ ready: !status }">{{ status ? '等待画面' : step === 0 ? '实时采集' : '已定格' }}</div>
    </header>
    <video ref="video" hidden autoplay muted playsinline></video>
    <nav aria-label="演示步骤">
      <button v-for="(item, index) in steps" :key="item.name" :disabled="!!status"
        :aria-current="step === index ? 'step' : undefined" @click="selectStep(index)">
        <b>0{{ index + 1 }}</b>{{ item.name }}
        <i v-if="step === index" :style="{ transform: 'scaleX(' + progress + ')' }"></i>
      </button>
    </nav>

    <section>
      <div class="stage">
        <p v-if="status" role="status">{{ status }}</p>
        <div class="frame" :class="'step-' + step" v-show="!status">
          <canvas class="original" ref="color" :width="width" :height="height"></canvas>
          <div class="channel"><canvas ref="red" :width="width" :height="height"></canvas><b>R</b></div>
          <div class="channel"><canvas ref="green" :width="width" :height="height"></canvas><b>G</b></div>
          <div class="channel"><canvas ref="blue" :width="width" :height="height"></canvas><b>B</b></div>
          <div class="channel"><canvas ref="alpha" :width="width" :height="height"></canvas><b>A</b></div>
          <canvas class="gray" ref="grayscale" :width="width" :height="height"></canvas>
          <canvas class="matrix" ref="matrix" :width="width * 32" :height="height * 32" aria-label="64 列 48 行灰度矩阵"></canvas>
          <div class="grid"></div>
          <div v-if="step !== 1" class="marker"></div>
        </div>
      </div>
      <aside>
        <article :key="step">
          <small>0{{ step + 1 }} / 04</small>
          <h2>{{ steps[step].title }}</h2>
          <p>{{ steps[step].description }}</p>
          <div v-if="pixel.length" class="sample">
            <div class="label">中心像素 <code>(32, 24)</code></div>
            <div v-if="step < 2" class="values">
              <div v-for="(name, i) in channels" :key="name">{{ name }}<strong>{{ pixel[i] }}</strong></div>
            </div>
            <code v-else-if="step === 2" class="formula">
              {{ pixel[0] }} × 0.299 + {{ pixel[1] }} × 0.587<br>
              + {{ pixel[2] }} × 0.114 ≈ <strong>{{ gray }}</strong>
            </code>
            <code v-else>matrix[24][32] = <strong>{{ gray }}</strong></code>
          </div>
        </article>
        <div class="controls">
          <button aria-label="上一步" :disabled="!!status || step === 0" @click="selectStep(step - 1)">←</button>
          <button class="play" :disabled="!!status" @click="togglePlayback">
            {{ playing ? 'Ⅱ　暂停' : step === 3 ? '↻　重播' : '▶　播放' }}
          </button>
          <button aria-label="下一步" :disabled="!!status || step === 3" @click="selectStep(step + 1)">→</button>
        </div>
      </aside>
    </section>
  </main>
</template>

<style>
:root { color-scheme: dark; --accent: #62efd1; --line: #283437; }
body { margin: 0; background: #0b1012; color: #edf4f3; font: 16px system-ui, sans-serif; }
main { max-width: 1540px; width: 94%; margin: auto; }
header, h1, .controls, .label { display: flex; align-items: center; }
header, .label { justify-content: space-between; }
header { min-height: 80px; }
h1 { font-size: 21px; }
h1 span { color: #a3b4b7; font-size: 18px; font-weight: 400; }
.status, small, strong, button[aria-current] { color: var(--accent); }
.status { font-size: 13px; color: #a3b4b7; }
.ready::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 8px; border-radius: 50%; background: var(--accent); }
nav { display: grid; grid-template-columns: repeat(4, 1fr); }
button { cursor: pointer; font: inherit; color: inherit; border: 0; background: transparent; }
button:disabled { opacity: .45; cursor: default; }
button:enabled:hover { background: #203033; }
nav button { position: relative; padding: 14px 0; border-bottom: 2px solid var(--line); color: #97a9ad; }
nav b, small, code, .values { font-family: ui-monospace, monospace; }
nav b { margin-right: 12px; font-size: 13px; }
nav button[aria-current] { border-color: #327c70; }
nav i { position: absolute; inset: auto 0 -2px; height: 2px; background: var(--accent); transform-origin: left; }
section { display: grid; grid-template-columns: minmax(0, 1fr) clamp(300px, 26vw, 390px); margin: 24px 0; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
.stage { display: grid; place-items: center; height: clamp(400px, calc(100dvh - 192px), 840px); container-type: size; background: radial-gradient(#293237 1px, transparent 1px) 0 0 / 18px 18px, #080c0e; }
.stage p { padding: 20px; }
.frame { position: relative; width: min(96cqw, 126cqh); aspect-ratio: 4 / 3; }
canvas, .channel, .grid { position: absolute; inset: 0; width: 100%; height: 100%; }
canvas { image-rendering: pixelated; }
.original, .gray, .matrix, .grid, .channel { opacity: 0; transition: opacity .55s, transform .85s cubic-bezier(.22,.75,.2,1); }
.step-0 .original, .step-1 .channel, .step-2 .gray, .step-3 .matrix { opacity: 1; }
.channel { transform: scale(.5); }
.channel b { position: absolute; top: 3%; left: 3%; padding: 6px 14px; background: #080c0ee6; border-radius: 8px; font: bold 28px monospace; }
.step-1 .channel:nth-child(2) { transform: translate(-25.5%, -25.5%) scale(.49); }
.step-1 .channel:nth-child(3) { transform: translate(25.5%, -25.5%) scale(.49); }
.step-1 .channel:nth-child(4) { transform: translate(-25.5%, 25.5%) scale(.49); }
.step-1 .channel:nth-child(5) { transform: translate(25.5%, 25.5%) scale(.49); }
.step-2 .channel { transform: scale(1); }
.step-2 .gray { transition-delay: .28s; }
.matrix { image-rendering: auto; background: #090f10; }
.step-3 .matrix { transition-duration: 1.2s; }
.grid { background-image: linear-gradient(#101414 1px, transparent 1px), linear-gradient(90deg,#101414 1px, transparent 1px); background-size: calc(100% / 64) calc(100% / 48); }
.step-0 .grid, .step-2 .grid { opacity: .24; transition-delay: .55s; }
.marker { position: absolute; top: 50%; left: 50%; width: calc(100% / 64); height: calc(100% / 48); outline: 1px solid var(--accent); box-shadow: 0 0 0 2px #07191999; }
aside { background: #121a1d; padding: clamp(20px, 2.3vw, 38px); display: flex; flex-direction: column; justify-content: space-between; gap: 22px; }
article { animation: enter .4s ease-out; }
@keyframes enter { from { opacity: 0; transform: translateY(8px); } }
small { letter-spacing: 2px; }
h2 { margin: 12px 0; font-size: clamp(22px, 2vw, 30px); }
p { color: #b4c2c5; line-height: 1.8; margin: 0; }
.sample { border-top: 1px solid var(--line); margin-top: 24px; padding-top: 18px; }
.label { font-size: 14px; margin-bottom: 14px; color: #a8babc; }
.values { display: grid; grid-template-columns: repeat(4, 1fr); }
.values div:nth-child(1) { color: #ff8686; }
.values div:nth-child(2) { color: #86eda5; }
.values div:nth-child(3) { color: #86baff; }
.values strong { display: block; color: white; font-size: 20px; margin-top: 6px; }
.formula { line-height: 2; font-size: 14px; }
.controls { gap: 10px; }
.controls button { height: 44px; min-width: 44px; border-radius: 9px; border: 1px solid #39484a; font-size: 19px; }
.controls .play { flex: 1; background: var(--accent); color: #08231e; font-size: 15px; font-weight: 650; border: none; }
.play:enabled:hover { background: #98fae4; }
@media (max-width: 820px) {
  header { min-height: 68px; }
  h1 { display: block; font-size: 17px; }
  h1 span { font-size: 13px; }
  nav button { font-size: 13px; }
  nav b { display: block; margin: 0 0 4px; }
  section { grid-template-columns: 1fr; margin: 12px 0; }
  .stage { height: min(71vw, 48dvh); }
  aside { padding: 16px; gap: 16px; }
  .sample { margin-top: 14px; padding-top: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .frame > *, article { transition: none; animation: none; }
}
</style>
