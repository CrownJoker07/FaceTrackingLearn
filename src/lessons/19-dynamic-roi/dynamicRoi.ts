import { matchTemplate } from '../18-template-matching/templateMatching'

// 模板始终使用最初框选的灰度图，只有搜索中心随匹配结果移动。
export function trackRegion(frame: ImageData, template: ImageData, previous: { x: number, y: number }) {
  const { x, y } = previous
  const result = matchTemplate(frame, template, { x, y, width: template.width, height: template.height })
  return { ...result, previousX: x, previousY: y }
}
