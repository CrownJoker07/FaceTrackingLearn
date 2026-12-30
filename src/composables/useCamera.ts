import { inject, onBeforeUnmount, onMounted, provide, ref, useTemplateRef, type InjectionKey } from 'vue'
import { startCamera, drawCameraFrame } from './camera'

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
      if (!video.value) return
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
      status.value = '无法启动摄像头：' + (error instanceof Error ? error.message : String(error))
    }
  })
  onBeforeUnmount(stop)
}
