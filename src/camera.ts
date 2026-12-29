export async function startCamera(video: HTMLVideoElement) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 } },
  })
  video.srcObject = stream
  return stream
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
