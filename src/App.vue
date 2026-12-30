<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { startCamera, drawCameraFrame } from './camera'
import { drawSkinMasks } from './skinDetection'
import { drawYCbCr, rgbToYCbCr } from './yCbCr'
import { drawChannels } from './drawChannels'
import { arrowScale, drawOpticalFlow } from './opticalFlow'
import { trackRegion } from './dynamicRoi'
import { matchTemplate, searchRadius } from './templateMatching'
import { calculateSad } from './sad'
import { drawGrayscale } from './drawGrayscale'
import { createMatrixRenderer, useMatrixView } from './formatGrayMatrix'
import { drawBinary } from './drawBinary'
import { countGrayValues } from './histogram'
import { useJumpGame } from './jumpGame'
import { isRisingEdge } from './edgeDetection'
import { updateBrowState } from './hysteresis'
import { isBrowRaised } from './browThreshold'
import { useEma } from './ema'
import { useRelativeDisplacement } from './relativeDisplacement'
import { useDisplacement } from './displacement'
import { drawHorizontalProjection } from './horizontalProjection'
import { drawRegion, useRegion } from './roi'
import GrayHistogram from './GrayHistogram.vue'
import { otsu } from './otsu'
import VarianceCurve from './VarianceCurve.vue'

import { lessons } from './lessons'
import GoalDemo from './GoalDemo.vue'
import PixelAxes from './PixelAxes.vue'

const channels = ['R', 'G', 'B', 'A']
const video = useTemplateRef('video')
const color = useTemplateRef('color')
const red = useTemplateRef('red')
const green = useTemplateRef('green')
const blue = useTemplateRef('blue')
const alphaCanvas = useTemplateRef('alpha')
const grayscale = useTemplateRef('grayscale')
const matrix = useTemplateRef('matrix')
const binary = useTemplateRef('binary')
const threshold = ref(100)
const counts = shallowRef(new Uint32Array(256))
const darkCount = computed(() => counts.value.subarray(0, threshold.value).reduce((sum, n) => sum + n, 0))
const step = ref(0)
const stepNav = useTemplateRef('stepNav')
watch(step, () => {
  const nav = stepNav.value!
  const active = nav.querySelector<HTMLButtonElement>('[aria-current]')!
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
}, { flush: 'post' })
const automatic = ref(true)
const result = computed(() => otsu(counts.value))
const activeThreshold = computed(() =>
  step.value === 7 && automatic.value ? result.value.threshold ?? 0 : threshold.value
)
const groups = computed(() => {
  const t = activeThreshold.value
  return [counts.value.subarray(0, t), counts.value.subarray(t)].map((bins, index) => {
    const start = index === 0 ? 0 : t
    const count = bins.reduce((sum, n) => sum + n, 0)
    const sum = bins.reduce((sum, n, i) => sum + (start + i) * n, 0)
    return { count, weight: count / (width * height), mean: count ? sum / count : null }
  })
})
const lesson = computed(() => lessons[step.value])
const detail = useTemplateRef('detail')
const point = ref({ x: 320, y: 240 })
const samples = ref<{ x: number, y: number }[]>([])
const readings = ref<number[]>([])
const status = ref('请允许浏览器访问摄像头。')
const pixel = ref<number[]>([])
const skinRanges = ref({ Cb: { min: 77, max: 127 }, Cr: { min: 133, max: 173 } })
const skinSample = ref<boolean[]>([])
const channelLabels = computed(() => {
  if (step.value === 22) return ['RGB 原图', 'Cb 范围', 'Cr 范围', '肤色候选']
  if (step.value === 21) return ['RGB 原图', 'Y 亮度', 'Cb 蓝色色差', 'Cr 红色色差']
  return channels
})
const yCbCr = computed(() => rgbToYCbCr(pixel.value[0], pixel.value[1], pixel.value[2]))
const gray = ref(0)
const width = 640
const height = 480
const motion = shallowRef<ReturnType<typeof drawOpticalFlow>>()
let previousFrame: ImageData | undefined
let lastVideoFrame = -1
watch(step, () => {
  previousFrame = undefined
  motion.value = undefined
  lastVideoFrame = -1
})
const sadReference = useTemplateRef('sadReference')
let referenceFrame: ImageData | null = null
const sad = ref(0)
const similarity = computed(() => 100 * (1 - sad.value / (width * height * 255)))
watch(step, () => { referenceFrame = null })
const templateBox = useRegion(width, height)
const origin = templateBox.region
const templatePreview = useTemplateRef('templatePreview')
const matchPreview = useTemplateRef('matchPreview')
const match = shallowRef<ReturnType<typeof matchTemplate> | ReturnType<typeof trackRegion>>()
const matching = computed(() => step.value === 18 || step.value === 19)
let template: ImageData | undefined

function captureTemplate(event: PointerEvent) {
  templateBox.select(event)
  if (!origin.value) return
  const { x, y, width, height } = origin.value
  template = grayscale.value!.getContext('2d')!.getImageData(x, y, width, height)
  for (const canvas of [templatePreview.value!, matchPreview.value!]) {
    canvas.width = width
    canvas.height = height
  }
  templatePreview.value!.getContext('2d')!.putImageData(template, 0, 0)
}

watch(origin, () => {
  template = undefined
  match.value = undefined
}, { flush: 'sync' })

const browBox = useRegion(width, height)
const eyeBox = useRegion(width, height)
const region = browBox.region
const eye = eyeBox.region
const editingEye = ref(false)
const activeBox = computed(() => step.value >= 11 && editingEye.value ? eyeBox : browBox)
watch(step, () => { editingEye.value = !!region.value })
const localThreshold = ref<number | null>(null)
const projection = useTemplateRef('projection')
const browY = ref<number | null>(null)
const currentY = computed(() => region.value && browY.value !== null ? region.value.y + browY.value : null)
const { baseline, displacement } = useDisplacement(currentY)
const eyeY = ref<number | null>(null)
const { baseline: reference, gap, calibrate, absolute, relative } = useRelativeDisplacement(currentY, eyeY)
const { alpha, latest, previous, sample, clear, limit, points, capacity } = useEma()
const browThreshold = ref(5)
const upper = ref(5)
const lower = ref(2)
const entryThreshold = computed(() => step.value >= 14 ? upper.value : browThreshold.value)
const raised = ref<boolean | null>(null)
const { game, playerX, size, obstacleWidth, jump, advanceGame, resetGame } = useJumpGame()
watch([step, reference], resetGame)
const jumps = ref(0)
watch([step, reference], () => { jumps.value = 0 })
watch([step, latest, entryThreshold, lower], (_, [previousStep]) => {
  const prior = raised.value
  const value = latest.value?.smooth
  if (step.value >= 14 && value !== undefined) {
    raised.value = updateBrowState(value, previousStep >= 14 && prior === true, upper.value, lower.value)
  } else {
    raised.value = step.value === 13 ? isBrowRaised(value, browThreshold.value) : null
  }
  if (step.value === previousStep && isRisingEdge(prior, raised.value)) {
    if (step.value === 15) jumps.value++
    if (step.value === 16) jump()
  }
})
const chartLimit = computed(() => step.value >= 13
  ? Math.max(limit.value, Math.ceil((entryThreshold.value + 1) / 5) * 5)
  : limit.value)
watch(reference, clear)
watch(step, () => {
  if (step.value < 12) clear()
})
watch([region, eye], () => {
  reference.value = null
  eyeY.value = null
})
watch(region, () => {
  baseline.value = null
  browY.value = null
})
const roiColor = useTemplateRef('roiColor')
const roiGray = useTemplateRef('roiGray')
const roiBinary = useTemplateRef('roiBinary')
const { view, zoomAt, startDrag, pan, endDrag, reset } = useMatrixView(width, height)
const column = computed(() => step.value === 4 ? Math.floor(view.x + width / (2 * view.zoom)) : point.value.x)
const row = computed(() => step.value === 4 ? Math.floor(view.y + height / (2 * view.zoom)) : point.value.y)
function pickPixel(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLCanvasElement).getBoundingClientRect()
  const x = Math.min(width - 1, Math.floor((event.clientX - rect.left) * width / rect.width))
  const y = Math.min(height - 1, Math.floor((event.clientY - rect.top) * height / rect.height))
  point.value = { x, y }
  if (step.value === 3) {
    if (samples.value.length === 2) samples.value = []
    samples.value.push(point.value)
  }
}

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
    const detailCtx = detail.value!.getContext('2d')!
    const channelContexts = [red, green, blue, alphaCanvas].map(canvas => canvas.value!.getContext('2d')!)
    const planes = Array.from({ length: 3 }, () => new ImageData(width, height))
    const grayCtx = grayscale.value!.getContext('2d')!
    const drawGrayMatrix = createMatrixRenderer(matrix.value!)
    const plotCtx = projection.value!.getContext('2d')!
    const roiColorCtx = roiColor.value!.getContext('2d')!
    const roiGrayCtx = roiGray.value!.getContext('2d')!
    const roiBinaryCtx = roiBinary.value!.getContext('2d')!
    const referenceCtx = sadReference.value!.getContext('2d')!
    const difference = new ImageData(width, height)
    const binaryCtx = binary.value!.getContext('2d')!
    status.value = ''

    function update() {
      animation = requestAnimationFrame(update)
      if (step.value === 0) return
      if (step.value === 20) {
        // 屏幕刷新可能快于摄像头，避免把同一视频帧和自己比较。
        const frameNumber = source.getVideoPlaybackQuality().totalVideoFrames
        if (frameNumber > 0 && frameNumber === lastVideoFrame) return
        lastVideoFrame = frameNumber
        const current = drawCameraFrame(source, colorCtx)
        drawGrayscale(current, grayCtx)
        if (previousFrame) motion.value = drawOpticalFlow(grayCtx, previousFrame, current, point.value)
        previousFrame = current
        return
      }
      const frame = drawCameraFrame(source, colorCtx)
      if (step.value === 21 || step.value === 22) {
        const i = (point.value.y * width + point.value.x) * 4
        pixel.value = Array.from(frame.data.subarray(i, i + 4))
        if (step.value === 22) {
          drawSkinMasks(frame, channelContexts, planes, skinRanges.value)
          skinSample.value = planes.map(mask => mask.data[i] === 255)
        } else {
          drawYCbCr(frame, channelContexts, planes)
        }
        return
      }
      if (matching.value) {
        drawGrayscale(frame, grayCtx)
        if (template && origin.value) {
          const result = step.value === 19
            ? trackRegion(frame, template, match.value ?? origin.value)
            : matchTemplate(frame, template, origin.value)
          match.value = result
          const { width, height } = template
          matchPreview.value!.getContext('2d')!.drawImage(grayCtx.canvas, result.x, result.y, width, height, 0, 0, width, height)
        }
        return
      }
      if (step.value === 17) {
        drawGrayscale(frame, grayCtx)
        if (!referenceFrame) {
          referenceFrame = frame
          referenceCtx.putImageData(frame, 0, 0)
        }
        sad.value = calculateSad(referenceFrame, frame, difference)
        binaryCtx.putImageData(difference, 0, 0)
        return
      }
      if (step.value >= 8) {
        if (step.value >= 11 && eye.value) {
          const { binaryFrame } = drawRegion(colorCtx, eye.value, roiColorCtx, roiGrayCtx, roiBinaryCtx)
          const localY = drawHorizontalProjection(binaryFrame, plotCtx)
          eyeY.value = localY === null ? null : eye.value.y + localY
        }
        if (region.value) {
          const { threshold, binaryFrame } = drawRegion(colorCtx, region.value, roiColorCtx, roiGrayCtx, roiBinaryCtx)
          localThreshold.value = threshold
          if (step.value >= 9) {
            browY.value = drawHorizontalProjection(binaryFrame, plotCtx)
            if (step.value === 9 && browY.value !== null) {
              for (const ctx of [roiBinaryCtx, plotCtx]) {
                ctx.fillStyle = '#ff943d'
                ctx.fillRect(0, Math.round(browY.value), binaryFrame.width, Math.max(1, binaryFrame.height / 80))
              }
            }
          }
        }
        if (step.value >= 12) sample(relative.value)
        if (step.value === 16) advanceGame(performance.now(), relative.value !== null)
        return
      }
      const center = (row.value * width + column.value) * 4
      pixel.value = Array.from(frame.data.subarray(center, center + 4))

      if (step.value === 1) {
        detailCtx.clearRect(0, 0, 11, 11)
        detailCtx.drawImage(colorCtx.canvas, column.value - 5, row.value - 5, 11, 11, 0, 0, 11, 11)
      } else if (step.value === 2) {
        drawChannels(frame, channelContexts)
      } else if (step.value >= 3) {
        drawGrayscale(frame, grayCtx)
        gray.value = frame.data[center]
        if (step.value === 3) {
          readings.value = samples.value.map(({ x, y }) => frame.data[(y * width + x) * 4])
        }
        if (step.value === 4) drawGrayMatrix(frame, view)
        if (step.value === 5) drawBinary(frame, binaryCtx, threshold.value)
        if (step.value === 6 || step.value === 7) counts.value = countGrayValues(frame)
        if (step.value === 7) drawBinary(frame, binaryCtx, activeThreshold.value)
      }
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
    <nav ref="stepNav" aria-label="演示步骤">
      <button v-for="(item, index) in lessons" :key="item.name"
        :aria-current="step === index ? 'step' : undefined" @click="step = index">
        <b>{{ String(index).padStart(2, '0') }}</b>{{ item.name }}
      </button>
    </nav>

    <section>
      <div class="stage">
        <GoalDemo v-if="step === 0" />
        <p v-else-if="status" role="status">{{ status }}</p>
        <div class="frame" :style="{ '--x': (column + 0.5) / width * 100 + '%', '--y': (row + 0.5) / height * 100 + '%' }" :class="'step-' + step" v-show="step > 0 && !status">
          <canvas class="original" @click="pickPixel" ref="color" :width="width" :height="height"></canvas>
          <div class="channel"><canvas @click="pickPixel" ref="red" :width="width" :height="height"></canvas><b>{{ channelLabels[0] }}</b><PixelAxes :x="0" :y="0" /></div>
          <div class="channel"><canvas @click="pickPixel" ref="green" :width="width" :height="height"></canvas><b>{{ channelLabels[1] }}</b><PixelAxes :x="0" :y="0" /></div>
          <div class="channel"><canvas @click="pickPixel" ref="blue" :width="width" :height="height"></canvas><b>{{ channelLabels[2] }}</b><PixelAxes :x="0" :y="0" /></div>
          <div class="channel"><canvas @click="pickPixel" ref="alpha" :width="width" :height="height"></canvas><b>{{ channelLabels[3] }}</b><PixelAxes :x="0" :y="0" /></div>
          <canvas class="gray" @click="pickPixel" ref="grayscale" :width="width" :height="height"></canvas>
          <canvas class="matrix" ref="matrix" :width="width * 3" :height="height * 3"
            aria-label="640 列 480 行灰度矩阵" @wheel.prevent="zoomAt" @dblclick="reset"
            @pointerdown="startDrag" @pointermove="pan" @lostpointercapture="endDrag"></canvas>
          <PixelAxes v-if="step === 1 || step === 3 || step === 20 || matching || (step >= 8 && step <= 16)" :x="0" :y="0" />
          <PixelAxes v-if="step === 4" :x="view.x" :y="view.y" />
          <template v-if="step === 3">
            <div v-for="(sample, i) in samples" :key="i" class="sample-point"
              :style="{ left: (sample.x + 0.5) / width * 100 + '%', top: (sample.y + 0.5) / height * 100 + '%' }">{{ i + 1 }}</div>
          </template>
          <div v-if="step === 1 || step === 4 || (step === 3 && !samples.length)" class="marker"
            :style="step === 4 ? {
              left: (column - view.x) * view.zoom / width * 100 + '%',
              top: (row - view.y) * view.zoom / height * 100 + '%',
              width: view.zoom / width * 100 + '%',
              height: view.zoom / height * 100 + '%'
            } : undefined"></div>
          <canvas v-show="step === 17" ref="sadReference" class="sad-reference" :width="width" :height="height"></canvas>
          <template v-if="step === 17">
            <span>参考灰度图 A</span><span>实时灰度图 B</span><span>绝对差值 |A − B|</span>
          </template>
          <canvas v-show="step === 5 || step === 7 || step === 17" class="binary" ref="binary" :width="width" :height="height"></canvas>
          <template v-if="step === 5">
            <PixelAxes v-for="n in 3" :key="n" :x="0" :y="0" :style="{ gridColumn: n, gridRow: 2 }" />
            <span>原始画面</span><span>灰度图</span><span>二值图</span>
          </template>
          <template v-if="step === 7">
            <span>灰度图</span><span>二值图</span>
          </template>
          <div v-if="matching" class="roi-surface" @pointerdown="templateBox.begin($event)"
            @pointermove="templateBox.select($event)" @pointerup="captureTemplate" @lostpointercapture="templateBox.end()">
            <div v-if="match" class="roi-box search-area" :style="{
              left: match.search.x / width * 100 + '%', top: match.search.y / height * 100 + '%',
              width: match.search.width / width * 100 + '%', height: match.search.height / height * 100 + '%',
            }"></div>
            <div v-if="origin" class="roi-box" :style="{
              left: (match?.x ?? origin.x) / width * 100 + '%', top: (match?.y ?? origin.y) / height * 100 + '%',
              width: origin.width / width * 100 + '%', height: origin.height / height * 100 + '%',
            }"></div>
          </div>
          <div v-show="matching && match" class="roi-previews">
            <div>固定模板<canvas ref="templatePreview"></canvas></div>
            <div>最佳匹配<canvas ref="matchPreview"></canvas></div>
          </div>
          <div v-if="step >= 8 && step <= 16" class="roi-surface" @pointerdown="activeBox.begin($event)" @pointermove="activeBox.select($event)"
            @pointerup="activeBox.select($event)" @lostpointercapture="activeBox.end()">
            <div v-if="step >= 11 && eye" class="roi-box eye-box" :style="{
              left: eye.x / width * 100 + '%', top: eye.y / height * 100 + '%',
              width: eye.width / width * 100 + '%', height: eye.height / height * 100 + '%',
            }">
              <div v-if="eyeY !== null" class="brow-line"
                :style="{ top: (eyeY - eye.y + 0.5) / eye.height * 100 + '%' }"></div>
            </div>
            <div v-if="step >= 11 && gap !== null && currentY !== null && eyeY !== null && region" class="distance"
              :style="{ left: (region.x + region.width / 2) / width * 100 + '%',
                top: (Math.min(currentY, eyeY) + 0.5) / height * 100 + '%', height: Math.abs(gap) / height * 100 + '%' }"></div>
            <div v-if="region" class="roi-box" :style="{
              left: region.x / width * 100 + '%', top: region.y / height * 100 + '%',
              width: region.width / width * 100 + '%', height: region.height / height * 100 + '%',
            }">
              <div v-if="step >= 9 && browY !== null" class="brow-line"
                :style="{ top: (browY + 0.5) / region.height * 100 + '%' }"></div>
              <template v-if="step === 10 && baseline !== null">
                <div class="baseline" :style="{ top: (baseline - region.y + 0.5) / region.height * 100 + '%' }"></div>
                <div v-if="displacement && currentY !== null" class="distance" :style="{
                  top: (Math.min(baseline, currentY) - region.y + 0.5) / region.height * 100 + '%',
                  height: Math.abs(displacement) / region.height * 100 + '%',
                }"></div>
              </template>
            </div>
          </div>
          <div v-show="(step === 8 || step === 9) && region" class="roi-previews">
            <div v-show="step === 8">局部原图<canvas ref="roiColor"></canvas></div>
            <div v-show="step === 8">灰度图<canvas ref="roiGray"></canvas></div>
            <div>二值图<canvas ref="roiBinary"></canvas></div>
            <div v-show="step === 9">y ↓　黑色像素数 →<canvas ref="projection"></canvas></div>
          </div>
          <GrayHistogram v-if="step === 6 || step === 7" :counts="counts" :threshold="activeThreshold" />
          <VarianceCurve v-if="step === 7" :scores="result.scores" :best="result.threshold" :threshold="activeThreshold" />
          <template v-if="step === 5 || step === 6">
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
        <div v-if="step === 16 && !status" class="signal game">
          <div class="jump-score">
            <span v-if="!reference">框选眉眼并校准</span>
            <span v-else-if="relative === null">信号丢失 · 暂停</span>
            <span v-else-if="game.phase === 'over'">碰撞！放松后抬眉重试</span>
            <span v-else>{{ game.phase === 'ready' ? '抬眉开始' : '越过障碍 +1' }}</span>
            <strong>得分 {{ game.score }}</strong>
          </div>
          <svg viewBox="0 0 720 176" role="img" aria-label="抬眉控制方块跳过障碍">
            <path d="M0 148L80 84L132 119L224 52L326 131L415 87L482 121L585 45L720 148Z" fill="#142d32"/>
            <path d="M0 148L132 110L232 144L386 96L514 138L666 103L720 125V148Z" fill="#204146"/>
            <path d="M0 148H720" stroke="#63efda" stroke-width="2"/>
            <path d="M0 161H720" stroke="#39615f" stroke-dasharray="12 16" :stroke-dashoffset="-game.obstacles[0].x"/>
            <g :transform="'translate(' + playerX + ' ' + (148 - size - game.height) + ')'">
              <rect :width="size" :height="size" rx="6" :fill="game.phase === 'over' ? '#ff726e' : 'var(--accent)'"/>
              <path d="M12 9v6M21 9v6" stroke="#09181b" stroke-width="3"/>
            </g>
            <g v-for="(block, i) in game.obstacles" :key="i" :transform="'translate(' + block.x + ' ' + (148 - block.height) + ')'">
              <rect :width="obstacleWidth" :height="block.height" fill="#ff943d"/>
              <path d="M5 16L13 8L21 16" stroke="#65381a" stroke-width="3" fill="none"/>
            </g>
          </svg>
        </div>
        <div v-else-if="step === 15 && !status" class="signal jump-demo">
          <div class="jump-score">上升沿 · 0 → 1 <strong>跳跃 {{ jumps }} 次</strong></div>
          <div class="ground">
            <div :key="jumps" class="jumper" :class="{ jumping: jumps > 0 }"></div>
          </div>
        </div>
        <div v-else-if="step >= 12 && step <= 14 && !status" class="signal">
          <div class="legend">
            <span v-if="step === 12">原始位移</span>
            <span v-else>┄ {{ step === 14 ? '进入' : '阈值' }} {{ entryThreshold }} px</span>
            <span v-if="step === 14" class="release">┄ 退出 {{ lower }} px</span>
            <strong>EMA 平滑位移 (px)</strong>
          </div>
          <div class="chart">
            <span>+{{ chartLimit }}</span><span>0</span><span>−{{ chartLimit }}</span>
            <svg :viewBox="'0 0 ' + (capacity - 1) + ' 100'" preserveAspectRatio="none" aria-label="眉毛位移曲线">
              <line v-if="step >= 13" x1="0" x2="100%" :y1="50 - entryThreshold / chartLimit * 50"
                :y2="50 - entryThreshold / chartLimit * 50" stroke="#ff943d" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" />
              <polyline v-else :points="points('raw', chartLimit)" stroke="#ff943d" />
              <line v-if="step === 14" x1="0" x2="100%" :y1="50 - lower / chartLimit * 50"
                :y2="50 - lower / chartLimit * 50" stroke="#8abaff" stroke-dasharray="6 4" vector-effect="non-scaling-stroke" />
              <polyline :points="points('smooth', chartLimit)" stroke="var(--accent)" />
            </svg>
          </div>
          最近 {{ capacity }} 次采样 →
        </div>
        <div v-show="step === 1 && !status" class="detail">
          <canvas ref="detail" width="11" height="11" aria-label="采样点周围的 11 × 11 像素"></canvas>
        </div>
      </div>
      <aside>
        <article :key="step">
          <small>{{ step === 0 ? '学习目标' : '步骤 ' + String(step).padStart(2, '0') }}</small>
          <h2>{{ lesson.title }}</h2>
          <p>{{ lesson.why }}</p>
          <div v-if="step === 7" class="equation">
            <strong>σ²<sub>B</sub>(t) = w₀ × w₁ × (μ₀ − μ₁)²</strong>
            <div>w = 组内像素数 ÷ 总像素数</div>
            <div>μ = 组内灰度总和 ÷ 组内像素数</div>
          </div>
          <p class="action">{{ lesson.action }}</p>
          <div v-if="step === 7 && !status" class="sample">
            <div class="modes">
              <button :aria-pressed="automatic" @click="automatic = true">自动 {{ result.threshold ?? '—' }}</button>
              <button :aria-pressed="!automatic" @click="automatic = false">手动 {{ threshold }}</button>
            </div>
            <div v-if="!automatic" class="slider">
              0
              <input aria-label="手动阈值" v-model.number="threshold" type="range" min="0" max="255">
              255
            </div>
            <p v-if="automatic && result.threshold === null">整帧只有一种灰度，暂时全部显示为白色。</p>
            <template v-else>
              <table>
                <thead><tr><th>分组</th><th>像素数</th><th>占比 w</th><th>均值 μ</th></tr></thead>
                <tbody>
                  <tr v-for="(group, i) in groups" :key="i">
                    <th>{{ i === 0 ? '暗 ₀' : '亮 ₁' }}</th>
                    <td>{{ group.count.toLocaleString() }}</td>
                    <td>{{ group.weight.toFixed(4) }}</td>
                    <td>{{ group.mean?.toFixed(1) ?? '—' }}</td>
                  </tr>
                </tbody>
              </table>
              <p v-if="groups.some(group => !group.count)">有一组为空，无法比较均值。请调整阈值。</p>
              <div v-else class="calculation">
                {{ groups[0].weight.toFixed(4) }} × {{ groups[1].weight.toFixed(4) }}
                × ({{ groups[0].mean?.toFixed(1) }} − {{ groups[1].mean?.toFixed(1) }})²
                ≈ <strong>{{ result.scores[activeThreshold].toFixed(1) }}</strong>
              </div>
            </template>
          </div>
          <div v-else-if="step === 6 && !status" class="sample">
            <div class="label">橙线左侧 · 灰度 &lt; {{ threshold }}</div>
            <strong>{{ darkCount.toLocaleString() }} 个像素</strong>
            <p>这些像素在二值图中显示为黑色。</p>
          </div>
          <div v-else-if="step === 22 && !status" class="sample skin">
            <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
            <div v-for="(range, name, index) in skinRanges" :key="name" class="skin-range">
              <div class="label">
                <code>{{ name }} = {{ yCbCr[index + 1] }}</code>
                <strong v-if="skinSample[index]">通过</strong><span v-else>未通过</span>
              </div>
              <label class="slider">下限
                <input type="range" :aria-label="name + ' 下限'" min="0" :max="range.max" v-model.number="range.min">
                <output>{{ range.min }}</output>
              </label>
              <label class="slider">上限
                <input type="range" :aria-label="name + ' 上限'" :min="range.min" max="255" v-model.number="range.max">
                <output>{{ range.max }}</output>
              </label>
            </div>
            <div class="label">Cb 且 Cr
              <strong v-if="skinSample[2]">白色 · 肤色候选</strong><span v-else>黑色 · 排除</span>
            </div>
          </div>
          <div v-else-if="step === 21 && !status" class="sample conversion">
            <div class="label">采样像素 <code>({{ column }}, {{ row }})</code></div>
            <template v-if="pixel.length">
              <div class="label">RGB <code>[{{ pixel.slice(0, 3).join(', ') }}]</code></div>
              <code>Y = 0.299 × {{ pixel[0] }} + 0.587 × {{ pixel[1] }} + 0.114 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[0] }}</strong></code>
              <code>Cb = 128 − 0.168736 × {{ pixel[0] }} − 0.331264 × {{ pixel[1] }} + 0.5 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[1] }}</strong></code>
              <code>Cr = 128 + 0.5 × {{ pixel[0] }} − 0.418688 × {{ pixel[1] }} − 0.081312 × {{ pixel[2] }} ≈ <strong>{{ yCbCr[2] }}</strong></code>
              <div class="label">YCbCr <strong>[{{ yCbCr.join(', ') }}]</strong></div>
            </template>
          </div>
          <div v-else-if="step === 20 && !status" class="sample">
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
          <div v-else-if="matching && !status" class="sample">
            <div class="label">橙色虚线 · 搜索范围 <code>±{{ searchRadius }} px</code></div>
            <template v-if="origin && match">
              <div class="label">模板左上角 <code>({{ origin.x }}, {{ origin.y }})</code></div>
              <div v-if="step === 19 && 'previousX' in match" class="label">
                上次位置 <code>({{ match.previousX }}, {{ match.previousY }})</code>
              </div>
              <div class="label">青框 · 匹配位置 <code>({{ match.x }}, {{ match.y }})</code></div>
              <div class="label">{{ step === 19 ? '相对初始位置' : '位移 (Δx, Δy)' }} <code>({{ match.x - origin.x }}, {{ match.y - origin.y }}) px</code></div>
              <div class="label">最小 SAD <strong>{{ match.sad.toLocaleString() }}</strong></div>
            </template>
            <p v-else>松开鼠标或手指，保存框内的灰度模板。</p>
          </div>
          <div v-else-if="step === 17 && !status" class="sample">
            <div class="modes">
              <button @click="referenceFrame = null">重新采集参考图</button>
            </div>
            <code>SAD = Σ |A(x, y) − B(x, y)|</code>
            <div class="label">绝对差之和 <strong>{{ sad.toLocaleString() }}</strong></div>
            <div class="label">平均每像素差值 <code>{{ (sad / (width * height)).toFixed(2) }}</code></div>
            <div class="label">灰度相似度 <strong>{{ similarity.toFixed(2) }}%</strong></div>
            <code>(1 − SAD / (640 × 480 × 255)) × 100%</code>
          </div>
          <div v-else-if="step >= 11 && !status" class="sample comparison">
            <div class="modes">
              <button :aria-pressed="!editingEye" @click="editingEye = false">框选眉毛</button>
              <button :aria-pressed="editingEye" @click="editingEye = true">框选眼睛</button>
            </div>
            <div class="modes">
              <button :disabled="gap === null" @click="calibrate">{{ reference ? '重新校准' : '校准眉眼间距' }}</button>
            </div>
            <p v-if="!region || !eye">请选择目标，再在画面上拖框。</p>
            <p v-else-if="gap === null">未找到{{ currentY === null ? '眉毛' : '眼睛' }}暗像素，请检查选框。</p>
            <template v-if="step === 11">
              <div class="label">眉毛 y / 眼睛 y <code>{{ currentY?.toFixed(1) ?? '—' }} / {{ eyeY?.toFixed(1) ?? '—' }}</code></div>
              <div class="label">基准间距 <code>{{ reference?.gap.toFixed(1) ?? '—' }} px</code></div>
              <div class="label">当前间距 <code>{{ gap?.toFixed(1) ?? '—' }} px</code></div>
              <div class="label">绝对位移 <code>{{ absolute?.toFixed(1) ?? '—' }} px</code></div>
              <div class="label">相对位移 <strong>{{ relative?.toFixed(1) ?? '—' }} px</strong></div>
            </template>
            <template v-else-if="step >= 13">
              <p v-if="gap !== null && !reference">放松眉毛，校准后开始判定。</p>
              <template v-if="step === 14">
                <label class="label" for="upper">进入阈值 ≥ <b>{{ upper }} px</b></label>
                <input id="upper" type="range" :min="lower + 1" max="30" v-model.number="upper">
                <label class="label" for="lower">退出阈值 ≤ <b class="release">{{ lower }} px</b></label>
                <input id="lower" type="range" min="0" :max="upper - 1" v-model.number="lower">
              </template>
              <template v-else-if="step >= 15">
                <div class="label">进入 / 退出阈值 <code>{{ upper }} / {{ lower }} px</code></div>
                <code>上次为 0 且这次为 1 → 跳跃</code>
              </template>
              <template v-else>
                <label class="label" for="brow-threshold">抬眉阈值 <b>{{ browThreshold }} px</b></label>
                <input id="brow-threshold" type="range" min="1" max="30" v-model.number="browThreshold">
              </template>
              <div class="label">平滑位移 <code>{{ latest?.smooth.toFixed(2) ?? '—' }} px</code></div>
              <div class="label">当前状态
                <output :class="{ raised }"><template v-if="step === 15 && raised !== null">{{ raised ? 1 : 0 }} · </template>{{ raised === null ? '—' : raised ? '抬眉' : '未抬眉' }}</output>
              </div>
            </template>
            <template v-else>
              <p v-if="gap !== null && !reference">放松眉毛，校准后开始采样。</p>
              <label class="label" for="alpha">平滑系数 α <strong>{{ alpha.toFixed(1) }}</strong></label>
              <input id="alpha" type="range" min="0.1" max="1" step="0.1" v-model.number="alpha">
              <div class="label">原始位移 <code>{{ latest?.raw.toFixed(2) ?? '—' }} px</code></div>
              <div class="label">平滑位移 <strong>{{ latest?.smooth.toFixed(2) ?? '—' }} px</strong></div>
              <code>Sₜ = α × xₜ + (1 − α) × Sₜ₋₁</code>
              <p v-if="latest && previous" class="calculation">
                {{ alpha.toFixed(1) }} × ({{ latest.raw.toFixed(2) }}) +
                {{ (1 - alpha).toFixed(1) }} × ({{ previous.smooth.toFixed(2) }})
                ≈ {{ latest.smooth.toFixed(2) }}
              </p>
            </template>
          </div>
          <div v-else-if="step === 10 && !status" class="sample">
            <div class="modes">
              <button :disabled="currentY === null" @click="baseline = currentY">
                {{ baseline === null ? '校准基准位置' : '重新校准' }}
              </button>
            </div>
            <p v-if="!region">先拖框选中一侧眉毛。</p>
            <p v-else-if="currentY === null">未检测到黑色像素，请检查选框。</p>
            <div class="label">虚线 · 基准 y <code>{{ baseline?.toFixed(1) ?? '—' }}</code></div>
            <div class="label">橙线 · 当前 y <code>{{ currentY?.toFixed(1) ?? '—' }}</code></div>
            <p>位移 = 基准 y − 当前 y</p>
            <code v-if="displacement !== null && baseline !== null && currentY !== null">
              {{ baseline.toFixed(1) }} − {{ currentY.toFixed(1) }} ≈
              <strong>{{ displacement >= 0.05 ? '+' : '' }}{{ Number(displacement.toFixed(1)) }} px</strong>
            </code>
          </div>
          <div v-else-if="step === 9 && !status" class="sample">
            <div class="label">框内行号 y 从 0 开始</div>
            <code>平均 y = Σ(y × P(y)) / ΣP(y)</code>
            <p v-if="!region">在画面上拖框选中眉毛。</p>
            <p v-else-if="browY === null">框内没有黑色像素，请重新框选。</p>
            <template v-else>
              <p>原图 y = 选框顶部 + 平均 y</p>
              <code>{{ region.y }} + {{ browY.toFixed(1) }} ≈ <strong>{{ (region.y + browY).toFixed(1) }} px</strong></code>
            </template>
          </div>
          <div v-else-if="step === 8 && !status" class="sample">
            <template v-if="region">
              <div class="label">左上角 <code>({{ region.x }}, {{ region.y }})</code></div>
              <div class="label">选区尺寸 <code>{{ region.width }} × {{ region.height }} px</code></div>
              <div class="label">局部 Otsu 阈值 <strong>{{ localThreshold ?? '—' }}</strong></div>
              <p v-if="localThreshold === null">只有一种灰度，无法分组，暂时显示为白色。</p>
            </template>
            <span v-else>框选后查看局部图像和阈值。</span>
          </div>
          <div v-else-if="pixel.length && step > 0" class="sample">
            <div class="label">{{ step === 4 ? '视野中心' : '采样像素' }} <code>({{ column }}, {{ row }})</code></div>
            <code v-if="step === 1">第 {{ row + 1 }} 行 · 第 {{ column + 1 }} 列</code>
            <div v-else-if="step === 2" class="values">
              <div v-for="(name, i) in channels" :key="name">{{ name }}<strong>{{ pixel[i] }}</strong></div>
            </div>
            <code v-else-if="step === 3" class="formula">
              {{ pixel[0] }} × 0.299 + {{ pixel[1] }} × 0.587<br>
              + {{ pixel[2] }} × 0.114 ≈ <strong>{{ gray }}</strong>
            </code>
            <code v-else-if="step === 4">matrix[{{ row }}][{{ column }}] = <strong>{{ gray }}</strong></code>
            <code v-else>{{ gray }} {{ gray < threshold ? '&lt;' : '≥' }} {{ threshold }} → <strong>{{ gray < threshold ? '0 黑色' : '255 白色' }}</strong></code>
          </div>
          <p v-if="step === 3 && samples.length" class="readings">
            ① 眉毛 {{ readings[0] }}　② 额头 {{ readings[1] ?? '待选' }}
          </p>
          <strong v-if="step === 4">{{ view.zoom.toFixed(1) }}×</strong>
          <p class="next">{{ lesson.next }}</p>
        </article>
        <div class="controls">
          <button aria-label="上一步" :disabled="step === 0" @click="step--">← 上一步</button>
          <button aria-label="下一步" :disabled="step === lessons.length - 1" @click="step++">下一步 →</button>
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
nav {
  position: relative;
  display: flex;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: #39484a transparent;
}
@media (prefers-reduced-motion: no-preference) {
  nav { scroll-behavior: smooth; }
}
button { cursor: pointer; font: inherit; color: inherit; border: 0; background: transparent; }
button:disabled { opacity: .45; cursor: default; }
button:enabled:hover { background: #203033; }
nav button { flex: 1 0 auto; white-space: nowrap; padding: 14px 20px; border-bottom: 2px solid var(--line); color: #97a9ad; }
nav b, small, code, .values { font-family: ui-monospace, monospace; }
nav b { margin-right: 12px; font-size: 13px; }
nav button[aria-current] { border-color: #327c70; }
section { display: grid; grid-template-columns: minmax(0, 1fr) clamp(320px, 29vw, 410px); margin: 24px 0; border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
.stage { position: relative; display: grid; place-items: center; height: clamp(400px, calc(100dvh - 192px), 840px); container-type: size; background: radial-gradient(#293237 1px, transparent 1px) 0 0 / 18px 18px, #080c0e; }
.stage p { padding: 20px; }
.frame { position: relative; width: min(96cqw, 126cqh); aspect-ratio: 4 / 3; }
canvas, .channel { position: absolute; inset: 0; width: 100%; height: 100%; }
canvas { image-rendering: pixelated; }
.original, .gray, .matrix, .channel { opacity: 0; transition: opacity .55s, transform .85s cubic-bezier(.22,.75,.2,1); }
.step-1 .original, :is(.step-2, .step-21, .step-22) .channel, .step-3 .gray, .step-20 .gray, .step-4 .matrix { opacity: 1; }
.channel { transform: scale(.5); }
.channel .axes { font-size: 22px; }
.channel > b { position: absolute; bottom: 3%; right: 3%; padding: 6px 14px; background: #080c0ee6; border-radius: 8px; font: bold 28px monospace; }
:is(.step-2, .step-21, .step-22) .channel:nth-child(2) { transform: translate(-25.5%, -25.5%) scale(.49); }
:is(.step-2, .step-21, .step-22) .channel:nth-child(3) { transform: translate(25.5%, -25.5%) scale(.49); }
:is(.step-2, .step-21, .step-22) .channel:nth-child(4) { transform: translate(-25.5%, 25.5%) scale(.49); }
:is(.step-2, .step-21, .step-22) .channel:nth-child(5) { transform: translate(25.5%, 25.5%) scale(.49); }
:is(.step-21, .step-22) .channel canvas { pointer-events: auto; cursor: crosshair; }
:is(.step-21, .step-22) .channel > b { pointer-events: none; font-size: clamp(20px, 3cqw, 28px); }
.skin-range { margin-bottom: 20px; }
.skin-range output { min-width: 3ch; text-align: right; }
.conversion > code { display: block; margin-bottom: 12px; font-size: 14px; line-height: 1.6; }
.step-3 .channel { transform: scale(1); }

.matrix { pointer-events: none; image-rendering: auto; background: #090f10; }
.step-4 .matrix { pointer-events: auto; touch-action: none; cursor: grab; transition-duration: 1.2s; }
.step-4 .matrix:active { cursor: grabbing; }
.step-5, .step-17 {
  width: min(96cqw, calc(400cqh - 420px));
  aspect-ratio: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  text-align: center;
  font-size: 14px;
}
.step-5 .original, .sad-reference, :is(.step-5, .step-17) :is(.gray, .binary) {
  position: static;
  height: auto;
  grid-row: 2;
  opacity: 1;
}
.step-17 .original { display: none; }
.step-5 .original, .sad-reference { grid-column: 1; }
:is(.step-5, .step-17) .gray { grid-column: 2; }
:is(.step-5, .step-17) .binary { grid-column: 3; }
:is(.step-5, .step-17) > span { grid-row: 1; }
.step-5 .axes { position: relative; inset: auto; font-size: clamp(9px, 1.2cqw, 12px); }
:is(.step-5, .step-17) :is(.matrix, .channel) { display: none; }
.step-6 { width: 94cqw; aspect-ratio: auto; text-align: center; }
.step-6 .original, .step-6 .channel, .step-6 .matrix { display: none; }
.step-6 .gray {
  position: static;
  display: block;
  opacity: 1;
  width: min(100%, 64cqh, calc(133cqh - 285px));
  height: auto;
  margin: 0 auto 12px;
}
.step-6 .slider { margin-inline: 30px 0; }
.step-6 .slider input { accent-color: #ffbe70; }
.step-7 { width: 94cqw; aspect-ratio: auto; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: center; font-size: 14px; }
.step-7 .original, .step-7 .channel, .step-7 .matrix { display: none; }
.step-7 > span { grid-row: 1; }
.step-7 .gray, .step-7 .binary {
  position: static;
  grid-row: 2;
  justify-self: center;
  width: min(100%, 53cqh);
  height: auto;
  opacity: 1;
}
.step-7 .histogram, .step-7 .variance { grid-column: 1 / -1; }
.step-7 .plot { height: 15cqh; }
.modes { display: flex; gap: 8px; margin-bottom: 12px; }
.equation, .calculation { margin-top: 10px; font-size: 14px; line-height: 1.65; font-variant-numeric: tabular-nums; }
.equation strong { font-size: 17px; }
.equation ~ .sample { margin-top: 12px; padding-top: 12px; }
.sample table { width: 100%; text-align: right; font-size: 13px; font-variant-numeric: tabular-nums; }
.sample th { color: #b4c2c5; font-weight: 400; }
.sample th:first-child { text-align: left; }
.modes button { flex: 1; border-radius: 8px; padding: 9px 0; border: 1px solid var(--line); }
.modes [aria-pressed="true"] { color: var(--accent); border-color: currentColor; }
.stage:has(:is(.step-8, .step-9, .step-18, .step-19)) { min-height: 360px; }
:is(.step-8, .step-9, .step-18, .step-19) { width: min(94cqw, 90cqh); margin-bottom: 26cqh; }
:is(.step-8, .step-9, .step-10, .step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .original { opacity: 1; }
:is(.step-8, .step-9, .step-10, .step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .channel, :is(.step-8, .step-9, .step-10, .step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .gray, :is(.step-8, .step-9, .step-10, .step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .matrix { display: none; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .roi-box { box-shadow: none; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .eye-box { border-color: #8abaff; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .eye-box .brow-line { background: #8abaff; }
:is(.step-11, .step-12, .step-13, .step-14, .step-15, .step-16) .distance { pointer-events: none; }
.stage:has(.step-12, .step-13, .step-14, .step-15, .step-16) { min-height: 440px; }
.step-12, .step-13, .step-14, .step-15, .step-16 { width: min(94cqw, 84cqh); margin-bottom: 34cqh; }
.signal { position: absolute; bottom: 2%; width: 92%; font-size: 12px; color: #a8babc; text-align: right; }
.game svg { display: block; width: 100%; height: 27cqh; background: #0e1d23; }
.game .jump-score { margin-bottom: 4px; }
.jump-score { display: flex; justify-content: space-between; font-size: 15px; }
.ground { height: 22cqh; margin-bottom: 2cqh; border-bottom: 2px solid #59706e; display: flex; justify-content: center; align-items: end; }
.jumper { width: 8cqh; aspect-ratio: 1; border-radius: 22%; background: var(--accent); position: relative; }
.jumper::before { content: ''; position: absolute; top: 31%; left: 36%; width: 9%; height: 19%; background: #0b1012; box-shadow: 2.3cqh 0 #0b1012; }
.jumping { animation: jump-once .58s; }
@keyframes jump-once {
  0% { transform: translateY(0); animation-timing-function: ease-out; }
  50% { transform: translateY(-13cqh); animation-timing-function: ease-in; }
  100% { transform: translateY(0); }
}
.legend { display: flex; gap: clamp(4px, 1cqw, 14px); flex-wrap: wrap; margin-bottom: 12px; }
.legend span { color: #ff943d; }
.chart { position: relative; margin: 0 0 10px 38px; height: 18cqh; border: 1px solid var(--line); }
.chart::before { content: ''; position: absolute; inset: 50% 0 auto; border-top: 1px dashed #536367; }
.chart span { position: absolute; right: calc(100% + 6px); top: 0; transform: translateY(-50%); }
.chart span:nth-child(2) { top: 50%; }
.chart span:nth-child(3) { top: 100%; }
.chart svg { position: relative; width: 100%; height: 100%; overflow: visible; }
.chart polyline { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
#upper, #lower, #brow-threshold { width: 100%; margin: 0 0 12px; accent-color: #ff943d; }
#lower { accent-color: #8abaff; }
.legend .release, .comparison .release { color: #8abaff; }
label[for="upper"] b, label[for="brow-threshold"] b { color: #ff943d; }
.comparison output { font-size: 22px; font-weight: 700; }
.comparison .raised { color: var(--accent); }
#alpha { width: 100%; margin: 0 0 12px; accent-color: var(--accent); }
.comparison .calculation { margin: 6px 0; font-size: 13px; }
.sample.comparison { margin-top: 12px; padding-top: 12px; }
.comparison .label { margin-bottom: 8px; }
.baseline { position: absolute; width: 100%; border-top: 2px dashed var(--accent); transform: translateY(-50%); }
.distance { position: absolute; right: 12%; width: 2px; background: white; filter: drop-shadow(0 0 2px black); }
.distance::before, .distance::after {
  content: '';
  position: absolute;
  left: -3px;
  width: 8px;
  height: 8px;
  border: solid white;
  border-width: 2px 2px 0 0;
}
.distance::before { top: 0; transform: rotate(-45deg); }
.distance::after { bottom: 0; transform: rotate(135deg); }
.roi-surface { position: absolute; inset: 0; z-index: 3; touch-action: none; cursor: crosshair; overflow: hidden; }
.roi-box { position: absolute; pointer-events: none; border: 2px solid var(--accent); box-shadow: 0 0 0 200vmax #0006; }
.brow-line { position: absolute; width: 100%; height: 2px; transform: translateY(-50%); background: #ff943d; }
:is(.step-18, .step-19) .gray { opacity: 1; }
:is(.step-18, .step-19) .roi-box { box-shadow: none; }
:is(.step-18, .step-19) .search-area { border: 2px dashed #ff943d; box-shadow: 0 0 0 200vmax #0006; }
:is(.step-18, .step-19) .roi-previews, .step-9 .roi-previews { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.roi-previews {
  position: absolute;
  top: calc(100% + 8px);
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  text-align: center;
  font-size: 13px;
}
.roi-previews canvas { position: static; display: block; height: 16cqh; object-fit: contain; background: #131a1c; }
.stage:has(.step-7) { min-height: 470px; }
.threshold { grid-column: 1 / -1; margin-top: 12px; }
.slider { display: flex; align-items: center; gap: 12px; margin-top: 8px; font: 14px monospace; }
.slider input { flex: 1; min-width: 0; accent-color: var(--accent); cursor: pointer; }
.action, .next, .readings { margin-top: 16px; font-size: 14px; }
.action { color: var(--accent); }
.next { border-top: 1px solid var(--line); padding-top: 14px; color: #edf4f3; }
.frame canvas, .channel { pointer-events: none; }
.step-1 .original, .step-3 .gray, .step-20 .gray { pointer-events: auto; cursor: crosshair; z-index: 1; }

.detail { position: absolute; bottom: 4%; right: 4%; width: min(22%, 155px); aspect-ratio: 1; pointer-events: none; z-index: 2; outline: 2px solid var(--accent); }
.detail::before, .detail::after { content: ''; position: absolute; inset: 0; z-index: 1; }
.detail::before { background: linear-gradient(#1117 1px, transparent 1px), linear-gradient(90deg,#1117 1px,transparent 1px); background-size: calc(100% / 11) calc(100% / 11); }
.detail::after { inset: calc(500% / 11); outline: 2px solid var(--accent); }
.channel::after, .marker, .sample-point { position: absolute; pointer-events: none; z-index: 2; }
.channel::after, .step-1 .marker, .step-3 .marker, .sample-point {
  content: ''; top: var(--y); left: var(--x); transform: translate(-50%, -50%);
  width: 12px; height: 12px; border-radius: 50%; outline: 2px solid var(--accent); box-shadow: 0 0 0 3px #091112aa;
}
.channel::after { width: 22px; height: 22px; }
.sample-point { color: #fff; text-indent: 20px; text-shadow: 0 1px 3px #000; font: bold 14px monospace; }
.step-4 .marker { outline: 1px solid var(--accent); box-shadow: 0 0 0 2px #07191999; }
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
  nav button { font-size: 14px; padding: 12px 14px; }
  nav b { margin-right: 8px; }
  section { grid-template-columns: minmax(0, 1fr); margin: 12px 0; }
  .stage { height: min(71vw, 48dvh); }
  .stage:has(.step-5, .step-17) { min-height: 220px; }
  .stage:has(.step-6) { min-height: 420px; }
  aside { padding: 16px; gap: 16px; }
  .sample { margin-top: 14px; padding-top: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .frame > *, article { transition: none; animation: none; }
}
</style>
