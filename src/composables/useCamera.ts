import { step } from './session'
import { watch, inject, onBeforeUnmount, onMounted, provide, ref, useTemplateRef, type InjectionKey } from 'vue'
import { startCamera, stopCamera, toyMode, drawCameraFrame } from './camera'

export const width = 640
export const height = 480
export const status = ref('请允许浏览器访问摄像头。')

type Renderer = (frame: ImageData, source: HTMLVideoElement) => void
const cameraKey: InjectionKey<{ render?: Renderer }> = Symbol('camera')

// 课程卸载时解除绑定，摄像头和动画循环由 App 持有。
export function onFrame(render: Renderer) {
  const camera = inject(cameraKey)!
  onMounted(() => { camera.render = render })
  onBeforeUnmount(() => { camera.render = undefined })
}

export function useCamera() {
  const video = useTemplateRef<HTMLVideoElement>('video')
  const camera: { render?: Renderer } = {}
  provide(cameraKey, camera)
  let stream: MediaStream | undefined
  let animation: number

  const canStart = ref(false)
  let offClose: (() => void) | undefined
  let closed = false

  function stop() {
    cancelAnimationFrame(animation)
    if (stream) {
      if (video.value) video.value.srcObject = null
      void stopCamera(stream)
      stream = undefined
    }
  }

  function close() {
    closed = true
    canStart.value = false
    offClose?.()
    offClose = undefined
    stop()
  }

  // Toy 必须在点击事件中直接申请摄像头，能力检测提前在挂载时完成。
  async function start() {
    canStart.value = false
    status.value = '请允许访问摄像头。'
    try {
      const source = video.value!
      stream = await startCamera()
      if (closed) return stop()
      source.srcObject = stream
      await source.play()
      if (closed) return
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      status.value = ''

      function update() {
        animation = requestAnimationFrame(update)
        if (camera.render) camera.render(drawCameraFrame(source, ctx), source)
      }
      update()
    } catch (error) {
      stop()
      if (closed) return
      canStart.value = true
      status.value = '无法启动摄像头：' + (error instanceof Error ? error.message : String(error))
    }
  }

  // 首次离开前言时再申请摄像头，避免权限弹窗打断阅读。
  watch(step, () => {
    window.addEventListener('pagehide', close)
    window.addEventListener('pageshow', restore)
    void prepareCamera()
  }, { once: true })

  async function prepareCamera() {
    if (!toyMode) return start()
    status.value = '正在检查 Toy 摄像头权限…'
    const toy = window.toy
    if (!toy) {
      status.value = 'Toy SDK 未加载，请检查网络后重新打开。'
      return
    }
    try {
      const [camera, release, pageClose] = await Promise.all([
        toy.isSupport('requestCamera'), toy.isSupport('stopMedia'), toy.isSupport('onPageClose'),
      ])
      if (closed) return
      if (!camera || !release) {
        status.value = '当前 Toy 环境不支持摄像头，请更新客户端。'
        return
      }
      if (pageClose) offClose = toy.onPageClose(close)
      status.value = '点击「开启摄像头」开始实验。'
      canStart.value = true
    } catch {
      status.value = '无法检查 Toy 摄像头能力，请重新打开。'
    }
  }

  function restore(event: PageTransitionEvent) {
    if (!event.persisted) return
    closed = false
    void prepareCamera()
  }

  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', close)
    window.removeEventListener('pageshow', restore)
    close()
  })
  return { canStart, start }
}
