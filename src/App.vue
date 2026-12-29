<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { startCamera, drawCameraFrame } from './camera'
import { drawChannels } from './drawChannels'
import { drawGrayscale } from './drawGrayscale'
import { createMatrixRenderer, useMatrixView } from './formatGrayMatrix'
import { drawBinary } from './drawBinary'

const steps = [
  { name: '获取图像', title: '从一帧开始', description: '每帧有 640 × 480 个像素。试着移动头部，观察中心像素的数值变化。' },
  { name: '拆解通道', title: '分离红、绿、蓝', description: '同一个像素，分别看它的红、绿、蓝分量。第四张图用明暗表示透明度，白色代表完全不透明。' },
  { name: '灰度化', title: '把颜色变成亮度', description: '将红、绿、蓝分别乘以权重，再求和取整。绿色的权重最大，透明度保持原值。' },
  { name: '灰度矩阵', title: '用数字看见图像', description: '每个数字代表一个像素的灰度值。放大眉毛附近的区域，比较眉毛和额头的数值。' },
  { name: '二值化', title: '用阈值划分黑白', description: '灰度低于阈值的像素变黑，其余变白。拖动滑块，试着让眉毛轮廓更清楚。改变光照后，眼睛、头发和阴影也会被选中吗？' },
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
const binary = useTemplateRef('binary')
const threshold = ref(100)
const step = ref(0)
const status = ref('请允许浏览器访问摄像头。')
const pixel = ref<number[]>([])
const gray = ref(0)
const width = 640
const height = 480
const { view, zoomAt, startDrag, pan, endDrag, reset } = useMatrixView(width, height)
const column = computed(() => step.value === 3 ? Math.floor(view.x + width / (2 * view.zoom)) : width / 2)
const row = computed(() => step.value === 3 ? Math.floor(view.y + height / (2 * view.zoom)) : height / 2)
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
    const drawGrayMatrix = createMatrixRenderer(matrix.value!)
    const binaryCtx = binary.value!.getContext('2d')!
    status.value = ''

    function update() {
      const frame = drawCameraFrame(source, colorCtx)
      const center = (row.value * width + column.value) * 4
      pixel.value = Array.from(frame.data.subarray(center, center + 4))

      if (step.value === 1) {
        drawChannels(frame, channelContexts)
      } else if (step.value >= 2) {
        drawGrayscale(frame, grayCtx)
        gray.value = frame.data[center]
        if (step.value === 3) drawGrayMatrix(frame, view)
        if (step.value === 4) drawBinary(frame, binaryCtx, threshold.value)
      }
      animation = requestAnimationFrame(update)
    }
    update()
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
      <div class="status" :class="{ ready: !status }">{{ status ? '等待画面' : '实时采集' }}</div>
    </header>
    <video ref="video" hidden autoplay muted playsinline></video>
    <nav aria-label="演示步骤">
      <button v-for="(item, index) in steps" :key="item.name" :disabled="!!status"
        :aria-current="step === index ? 'step' : undefined" @click="step = index">
        <b>0{{ index + 1 }}</b>{{ item.name }}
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
          <canvas class="matrix" ref="matrix" :width="width * 3" :height="height * 3"
            aria-label="640 列 480 行灰度矩阵" @wheel.prevent="zoomAt" @dblclick="reset"
            @pointerdown="startDrag" @pointermove="pan" @lostpointercapture="endDrag"></canvas>
          <div v-if="step !== 1 && step !== 4" class="marker"
            :style="step === 3 ? {
              left: (column - view.x) * view.zoom / width * 100 + '%',
              top: (row - view.y) * view.zoom / height * 100 + '%',
              width: view.zoom / width * 100 + '%',
              height: view.zoom / height * 100 + '%'
            } : undefined"></div>
          <canvas v-show="step === 4" class="binary" ref="binary" :width="width" :height="height"></canvas>
          <template v-if="step === 4">
            <span>原始画面</span><span>灰度图</span><span>二值图</span>
            <div class="threshold">
              <label for="threshold">阈值 <strong>{{ threshold }}</strong></label>
              <div class="slider">
                0
                <input id="threshold" v-model.number="threshold" type="range" min="0" max="255">
                255
              </div>
            </div>
          </template>
        </div>
      </div>
      <aside>
        <article :key="step">
          <small>0{{ step + 1 }} / 0{{ steps.length }}</small>
          <h2>{{ steps[step].title }}</h2>
          <p>{{ steps[step].description }}</p>
          <div v-if="pixel.length" class="sample">
            <div class="label">中心像素 <code>({{ column }}, {{ row }})</code></div>
            <div v-if="step < 2" class="values">
              <div v-for="(name, i) in channels" :key="name">{{ name }}<strong>{{ pixel[i] }}</strong></div>
            </div>
            <code v-else-if="step === 2" class="formula">
              {{ pixel[0] }} × 0.299 + {{ pixel[1] }} × 0.587<br>
              + {{ pixel[2] }} × 0.114 ≈ <strong>{{ gray }}</strong>
            </code>
            <code v-else-if="step === 3">matrix[{{ row }}][{{ column }}] = <strong>{{ gray }}</strong></code>
            <code v-else>{{ gray }} {{ gray < threshold ? '&lt;' : '≥' }} {{ threshold }} → <strong>{{ gray < threshold ? '0 黑色' : '255 白色' }}</strong></code>
          </div>
          <p v-if="step === 3" class="hint">
            <strong>{{ view.zoom.toFixed(1) }}×</strong>　滚轮缩放 · 拖动平移 · 双击复位
          </p>
        </article>
        <div class="controls">
          <button aria-label="上一步" :disabled="!!status || step === 0" @click="step--">← 上一步</button>
          <button aria-label="下一步" :disabled="!!status || step === steps.length - 1" @click="step++">下一步 →</button>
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
nav { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; }
button { cursor: pointer; font: inherit; color: inherit; border: 0; background: transparent; }
button:disabled { opacity: .45; cursor: default; }
button:enabled:hover { background: #203033; }
nav button { padding: 14px 0; border-bottom: 2px solid var(--line); color: #97a9ad; }
nav b, small, code, .values { font-family: ui-monospace, monospace; }
nav b { margin-right: 12px; font-size: 13px; }
nav button[aria-current] { border-color: #327c70; }
section { display: grid; grid-template-columns: minmax(0, 1fr) clamp(300px, 26vw, 390px); margin: 24px 0; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
.stage { display: grid; place-items: center; height: clamp(400px, calc(100dvh - 192px), 840px); container-type: size; background: radial-gradient(#293237 1px, transparent 1px) 0 0 / 18px 18px, #080c0e; }
.stage p { padding: 20px; }
.frame { position: relative; width: min(96cqw, 126cqh); aspect-ratio: 4 / 3; }
canvas, .channel { position: absolute; inset: 0; width: 100%; height: 100%; }
canvas { image-rendering: pixelated; }
.original, .gray, .matrix, .channel { opacity: 0; transition: opacity .55s, transform .85s cubic-bezier(.22,.75,.2,1); }
.step-0 .original, .step-1 .channel, .step-2 .gray, .step-3 .matrix { opacity: 1; }
.channel { transform: scale(.5); }
.channel b { position: absolute; top: 3%; left: 3%; padding: 6px 14px; background: #080c0ee6; border-radius: 8px; font: bold 28px monospace; }
.step-1 .channel:nth-child(2) { transform: translate(-25.5%, -25.5%) scale(.49); }
.step-1 .channel:nth-child(3) { transform: translate(25.5%, -25.5%) scale(.49); }
.step-1 .channel:nth-child(4) { transform: translate(-25.5%, 25.5%) scale(.49); }
.step-1 .channel:nth-child(5) { transform: translate(25.5%, 25.5%) scale(.49); }
.step-2 .channel { transform: scale(1); }
.step-2 .gray { transition-delay: .28s; }
.matrix { pointer-events: none; image-rendering: auto; background: #090f10; }
.step-3 .matrix { pointer-events: auto; touch-action: none; cursor: grab; transition-duration: 1.2s; }
.step-3 .matrix:active { cursor: grabbing; }
.step-4 {
  width: min(96cqw, calc(400cqh - 420px));
  aspect-ratio: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  text-align: center;
  font-size: 14px;
}
.step-4 .original, .step-4 .gray, .step-4 .binary {
  position: static;
  height: auto;
  grid-row: 2;
  opacity: 1;
}
.step-4 span { grid-row: 1; }
.step-4 .matrix, .step-4 .channel { display: none; }
.threshold { grid-column: 1 / -1; margin-top: 12px; }
.slider { display: flex; align-items: center; gap: 12px; margin-top: 8px; font: 14px monospace; }
.slider input { flex: 1; min-width: 0; accent-color: var(--accent); cursor: pointer; }
.hint { margin-top: 16px; font-size: 13px; }
.marker { pointer-events: none; position: absolute; top: 50%; left: 50%; width: calc(100% / 640); height: calc(100% / 480); outline: 1px solid var(--accent); box-shadow: 0 0 0 2px #07191999; }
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
.controls button { flex: 1; height: 44px; border-radius: 9px; border: 1px solid #39484a; font-size: 15px; }
@media (max-width: 820px) {
  header { min-height: 68px; }
  h1 { display: block; font-size: 17px; }
  h1 span { font-size: 13px; }
  nav button { font-size: 13px; }
  nav b { display: block; margin: 0 0 4px; }
  section { grid-template-columns: 1fr; margin: 12px 0; }
  .stage { height: min(71vw, 48dvh); }
  .stage:has(.step-4) { min-height: 220px; }
  aside { padding: 16px; gap: 16px; }
  .sample { margin-top: 14px; padding-top: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .frame > *, article { transition: none; animation: none; }
}
</style>
