declare global {
  interface Window {
    toy?: {
      isSupport(ability: 'requestCamera' | 'stopMedia' | 'onPageClose'): Promise<boolean>
      requestCamera(options: { facingMode: 'user' }): Promise<MediaStream>
      stopMedia(stream: MediaStream): Promise<void>
      onPageClose(listener: () => void): () => void
    }
  }
}

// 只有 Toy 专用构建使用平台授权，普通网页仍走浏览器原生接口。
export const toyMode = import.meta.env.MODE === 'toy'

export function startCamera() {
  if (toyMode) return window.toy!.requestCamera({ facingMode: 'user' })
  return navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 } },
  })
}

export async function stopCamera(stream: MediaStream) {
  if (toyMode) {
    try {
      await window.toy!.stopMedia(stream)
    } catch (error) {
      console.error('Toy 释放摄像头失败', error)
    }
  }
  stream.getTracks().forEach(track => track.stop())
}

export function drawCameraFrame(video: HTMLVideoElement, ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
  // 从视频中央截取与画布比例相同的区域，避免画面变形。
  const scale = Math.min(video.videoWidth / width, video.videoHeight / height)
  const cropWidth = width * scale
  const cropHeight = height * scale
  const x = (video.videoWidth - cropWidth) / 2
  const y = (video.videoHeight - cropHeight) / 2

  ctx.drawImage(video, x, y, cropWidth, cropHeight, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height)
}
