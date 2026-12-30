import Lesson00 from './lessons/00-goal/index.vue'
import Lesson01 from './lessons/01-pixel/index.vue'
import Lesson02 from './lessons/02-rgba/index.vue'
import Lesson03 from './lessons/03-grayscale/index.vue'
import Lesson04 from './lessons/04-gray-matrix/index.vue'
import Lesson05 from './lessons/05-binary/index.vue'
import Lesson06 from './lessons/06-histogram/index.vue'
import Lesson07 from './lessons/07-otsu/index.vue'
import Lesson08 from './lessons/08-roi/index.vue'
import Lesson09 from './lessons/09-horizontal-projection/index.vue'
import Lesson10 from './lessons/10-displacement/index.vue'
import Lesson11 from './lessons/11-relative-displacement/index.vue'
import Lesson12 from './lessons/12-ema/index.vue'
import Lesson13 from './lessons/13-threshold/index.vue'
import Lesson14 from './lessons/14-hysteresis/index.vue'
import Lesson15 from './lessons/15-edge-detection/index.vue'
import Lesson16 from './lessons/16-jump-game/index.vue'
import Lesson17 from './lessons/17-sad/index.vue'
import Lesson18 from './lessons/18-template-matching/index.vue'
import Lesson19 from './lessons/19-dynamic-roi/index.vue'
import Lesson20 from './lessons/20-optical-flow/index.vue'
import Lesson21 from './lessons/21-ycbcr/index.vue'
import Lesson22 from './lessons/22-skin-detection/index.vue'
import Lesson23 from './lessons/23-cca/index.vue'
import Lesson24 from './lessons/24-morphology/index.vue'
import Lesson25 from './lessons/25-geometry/index.vue'
import Lesson26 from './lessons/26-face-proportions/index.vue'
import Lesson27 from './lessons/27-brow-localization/index.vue'
import Lesson28 from './lessons/28-eye-localization/index.vue'

export const lessons = [
  {
    component: Lesson00,
    name: '目标',
    title: '怎样用抬眉控制跳跃？',
    why: '抬眉时，眉毛和眼睛之间的距离通常会变大。游戏检测到这个变化，就能让角色跳起来。',
    action: '观察动画，看看眉眼间距变大时，角色怎样跳起。',
    next: '要测量眉眼间距，先得知道眉毛和眼睛在哪儿。怎样记录位置？',
  },
  {
    component: Lesson01,
    name: '像素',
    title: '电脑看到的眉毛是什么？',
    why: '放大画面，眉毛也会变成一个个有颜色的小格子。每格是一个像素。左上角是 (0, 0)，向右 x 增大，向下 y 增大。',
    action: '先点眉毛，再点额头。看右下角放大的小格子，除了坐标，哪些地方不一样？',
    next: '取眉毛上的一个颜色，能靠它找出整条眉毛吗？',
  },
  {
    component: Lesson02,
    name: 'RGB 匹配',
    title: '靠颜色能找到眉毛吗？',
    why: '容差是每个通道允许的最大差值。逐个检查像素的红、绿、蓝三个值。三项都在样本值 ± 容差内，就标白并计数，否则标黑。',
    action: '点左图的眉毛，把容差从 0 慢慢调大。眉毛能连成一片吗？还有哪里也变白了？再轻轻转头试试。',
    next: '要认出眉毛，一定得知道它的颜色吗？',
  },
  {
    component: Lesson03,
    name: '灰度化',
    title: '只看明暗，还能认出眉毛吗？',
    why: '试着把 RGB 加权合成一个灰度值，暂时只比较明暗。0 最黑，255 最白。这样就不用逐项匹配三个颜色值了。',
    action: '先看轮廓，再分别点眉毛和额头。哪一处的数值更小？头发也暗吗？',
    next: '两个点只能比较两处。怎样看出周围的暗点有没有连成一片？',
  },
  {
    component: Lesson04,
    name: '灰度矩阵',
    title: '哪些暗点连在一起？',
    why: '把灰度值按像素原来的行和列排好，就得到灰度矩阵。图上相邻的像素，在矩阵里也相邻。',
    action: '在眉毛处滚动放大，拖动查看。试着沿着较小的数值找出眉毛的走向，双击复位。',
    next: '逐个读数太慢，能一次标出所有暗点吗？',
  },
  {
    component: Lesson05,
    name: '二值化',
    title: '怎样一次筛出暗点？',
    why: '选一个灰度值作为分界线，叫作阈值。低于它的像素变黑，其余变白，这就是二值化。',
    action: '从小到大拖动阈值滑块，看看眉毛和皮肤分别在什么时候变黑。',
    next: '光线变了，原来的阈值可能就不合适了。怎样看出整幅图的明暗分布？',
  },
  {
    component: Lesson06,
    name: '直方图',
    title: '哪些灰度值最常见？',
    why: '直方图把灰度值从暗到亮排在横轴上。每根柱子统计一个灰度值，柱子越高，对应的像素越多。',
    action: '指向柱子查看数量，再用手遮住镜头，看看高柱往哪边移。',
    next: '能根据这些数量，自动把像素分成明暗两组吗？',
  },
  {
    component: Lesson07,
    name: '大津法',
    title: '怎样自动选阈值？',
    why: '大津法尝试 1～255 的阈值，跳过空组。两组均值相差越大、占比越接近，得分越高。选得分（类间方差）最高的阈值。',
    action: '切到手动，拖动阈值。对照两组的占比和均值，看橙线处的得分离峰值有多远。',
    next: '头发和背景也会影响阈值。能只用眉毛附近的像素吗？',
  },
  {
    component: Lesson08,
    name: 'ROI',
    title: '为什么要框出眉毛？',
    why: '把要分析的范围框起来，就得到了感兴趣区域（ROI）。只在框内用大津法选阈值，框外的头发和背景就不会参与计算。',
    action: '拖框选中一侧眉毛，避开眼睛，上方留出抬眉的空间。看框内的二值图。',
    next: '眉毛占了好几行，怎样用一个 y 值表示它的位置？',
  },
  {
    component: Lesson09,
    name: '水平投影',
    title: '怎样找到眉毛的中心高度？',
    why: '逐行数黑点，得到水平投影 P(y)。黑点越多，横条越长。按黑点数加权平均行号，就能估计眉毛的中心高度。',
    action: '保持头部不动，慢慢抬眉。看橙线往哪儿移，y 是变大还是变小？',
    next: '知道了当前位置，还要和哪个位置比较，才能算出抬了多少？',
  },
  {
    component: Lesson10,
    name: '位移',
    title: '眉毛向上移了多少？',
    why: '校准时记下眉毛放松时的 y。向上移动时 y 变小，所以用基准 y 减去当前 y，抬眉时位移为正。',
    action: '放松眉毛后校准。先抬眉，再放松并把头整体上移。重新框选后要再次校准。',
    next: '两次读数都可能变大。怎样排除头部上下移动的影响？',
  },
  {
    component: Lesson11,
    name: '相对位移',
    title: '怎样区分抬眉和头部移动？',
    why: '用眼睛 y 减去眉毛 y，得到眉眼间距。头部上下平移时，两者一起移动，间距基本不变。当前间距减去基准间距，就是相对位移。',
    action: '分别框选同侧眉毛和眼睛，放松后校准。先把头略微上移，再单独抬眉，对比两种位移。',
    next: '保持不动时，读数为什么还有细小波动？',
  },
  {
    component: Lesson12,
    name: 'EMA',
    title: '怎样减小读数抖动？',
    why: '光线和像素噪声会影响定位。指数移动平均（EMA）把新读数和上次的平滑值混合。新读数的权重 α 越小，曲线越平稳，反应也越慢。',
    action: '把 α 从 1 调到 0.2。每次先静止，再快速抬眉，对比两条曲线。',
    next: '位移仍是连续变化的数。游戏怎样决定什么时候算抬眉？',
  },
  {
    component: Lesson13,
    name: '阈值判定',
    title: '抬多高才算抬眉？',
    why: '给平滑后的位移设一个阈值。达到或超过它就记为「抬眉」，低于它就记为「未抬眉」。',
    action: '调节阈值，让放松和抬眉能触发不同状态。再把位移保持在阈值附近。',
    next: '轻微抖动就可能让状态反复切换，怎样让判定更稳定？',
  },
  {
    component: Lesson14,
    name: '滞回阈值',
    title: '为什么要设两条阈值线？',
    why: '抬到橙线才进入抬眉状态，降到蓝线才退出。两线之间沿用上一次的状态，这就是滞回。',
    action: '从蓝线下方抬到两线之间，再越过橙线后降到同一高度。两次状态一样吗？',
    next: '抬眉状态可以保持好几秒，怎样只触发一次跳跃？',
  },
  {
    component: Lesson15,
    name: '边沿检测',
    title: '怎样让一次抬眉只跳一次？',
    why: '未抬眉记为 0，抬眉记为 1。只在 0 变成 1 的瞬间触发跳跃，这叫检测上升沿。保持在 1 就不会重复触发。',
    action: '抬眉并保持到角色落地，再放松、抬眉。观察跳跃次数。',
    next: '有了起跳信号，怎样让角色跳过障碍并得分？',
  },
  {
    component: Lesson16,
    name: '跳跃游戏',
    title: '用眉毛跳过 2026 年的烦恼',
    why: '每次抬眉给角色一个向上的速度，重力让它落地。跳过加班、内耗和焦虑，把烦恼留在 2026 年。',
    action: '校准后抬眉出发。放松，等障碍靠近再抬眉。每跳过一个得 1 分，最后一跳落地就进入 2027 年。',
    next: '头移出固定框，控制就会失灵。想让框跟着走，怎样判断两块图像有多像？',
  },
  {
    component: Lesson17,
    name: 'SAD',
    title: '怎样比较两张图？',
    why: '把对应像素的灰度相减，取绝对值再求和，得到绝对差之和（SAD）。这样正负差不会抵消。同样大小的图，SAD 越小越相似。',
    action: '第一帧用作参考。先静止，再转头，看看差值图中哪些地方变亮了。',
    next: '把眉毛单独截下来，能在下一帧找到最像它的那一块吗？',
  },
  {
    component: Lesson18,
    name: '模板匹配',
    title: '怎样在下一帧找到眉毛？',
    why: '框里的眉毛图像就是模板。在原位置附近逐像素移动同样大小的框，每次算一次 SAD。得分最低的位置就是最佳匹配。',
    action: '拖框选中一侧眉毛，轻轻移动头部。看青色匹配框能否跟上，重新拖框可更换模板。',
    next: '眉毛移出橙色搜索范围后就容易跟丢。能让搜索范围也移动吗？',
  },
  {
    component: Lesson19,
    name: '动态 ROI',
    title: '怎样让搜索框跟着走？',
    why: '保留最初的模板，每次都从上一帧的最佳匹配位置附近开始找。这样每帧只搜一小块，也能跟随较长距离的移动。',
    action: '沿用模板或重新框选，慢慢向一侧移动头部。观察橙框怎样跟随青框。',
    next: '除了逐个位置试，还能从相邻两帧的亮度变化推算运动吗？',
  },
  {
    component: Lesson20,
    name: '光流法',
    title: '怎样从亮度变化看出运动？',
    why: '假设同一点移动前后亮度近似不变。Lucas–Kanade 光流法结合一小块区域内的明暗分布和帧间变化，估计它往哪儿移、移了多远。',
    action: '点选眉梢后慢慢抬眉，观察青色箭头。再点纯色墙面，看看缺少明暗变化时会怎样。',
    next: '追踪前还得先选位置。想让电脑自己找脸，能从皮肤的颜色入手吗？',
  },
  {
    component: Lesson21,
    name: 'YCbCr',
    title: '怎样把颜色和亮度分开？',
    why: '光线一变，皮肤的 RGB 值也会变。转成 YCbCr 后，Y 表示亮度，Cb 和 Cr 分别表示蓝色差和红色差，方便单独比较颜色。',
    action: '依次点脸颊和墙面，比较 Cb、Cr。通道图越亮表示数值越大，中性灰的两项色差都是 128。',
    next: '能给两种色差各设一个范围，筛出可能是皮肤的像素吗？',
  },
  {
    component: Lesson22,
    name: '肤色检测',
    title: '哪些像素可能是皮肤？',
    why: '分别检查 Cb 和 Cr，白色表示通过。只有两项都在范围内，像素才会在右下图变白。相近颜色的墙面也可能通过。',
    action: '先点脸颊，再点墙面。对照读数调整上下限，尽量让脸保留白色、背景变黑。',
    next: '白点散落在画面各处，怎样判断哪些连成了一片？',
  },
  {
    component: Lesson23,
    name: '连通域分析',
    title: '哪些白点属于同一片？',
    why: '从一个白点出发，沿上、下、左、右找相邻白点，直到找完一整片。连通域分析（CCA）给每片编号，再数出各有多少个像素。',
    action: '青框圈出白点最多的一片。把手靠近脸颊，观察两片白色连起来时，框会怎样变化。',
    next: '零散白点和小黑洞会改变区域形状，怎样清理它们？',
  },
  {
    component: Lesson24,
    name: '形态学处理',
    title: '怎样去掉白点、填补小洞？',
    why: '看像素周围的 3 × 3 方格。腐蚀要求全白才保留白色，能缩小白区。膨胀只要有一个白点就变白，能扩大白区。',
    action: '开运算先腐蚀再膨胀，去掉小白点。闭运算顺序相反，填补小洞。对比处理前的橙框和处理后的青框。',
    next: '最大的白区可能包含背景。还能用哪些特征筛选人脸？',
  },
  {
    component: Lesson25,
    name: '几何筛选',
    title: '哪一片更像人脸？',
    why: '用面积排除小斑点，用宽高比排除过细或过宽的区域。区域像素数除以外接框面积就是填充率，太低说明白点太稀疏。',
    action: '橙框被排除，白框通过，青框是通过后面积最大的一片。如果青框连着墙面，回到第 22 步调整肤色范围。',
    next: '有了人脸框，怎样估计眉毛和眼睛的位置？',
  },
  {
    component: Lesson26,
    name: '人脸比例定位',
    title: '怎样估计眉眼的位置？',
    why: '靠近镜头时，脸变大，眉眼间距也会变大。从青框左上角出发，横向按脸宽、纵向按脸高取比例，小框就能跟着缩放。',
    action: '正对镜头，慢慢靠近再后退。观察橙框是否覆盖眉毛、蓝框是否覆盖眼睛。',
    next: '比例只能圈出大致范围。怎样在橙框里找到眉毛的高度？',
  },
  {
    component: Lesson27,
    name: '眉毛精定位',
    title: '眉毛在橙框的哪一行？',
    why: '左右眉框分别用大津法二值化，再做水平投影。用黑点数给行号加权，平均行号加上框顶的 y，就是眉毛的估计位置。',
    action: '慢慢抬眉，对照两侧的二值图和投影。青线越靠上，y 越小。',
    next: '头部移动也会改变眉毛的 y。怎样自动找到同侧眼睛作为参照？',
  },
  {
    component: Lesson28,
    name: '眼睛精定位',
    title: '怎样找到眼睛的参照位置？',
    why: '对左右蓝框分别二值化，再用水平投影估计暗像素的中心。加上各自框顶的 y，就能和同侧眉毛在同一坐标系里比较。',
    action: '慢慢眨眼，观察青线和投影。眼睑和镜框也会影响暗像素的分布。',
    next: '回想第 11 步，怎样用同侧眉眼的 y 算出抬眉幅度？',
  },
]
