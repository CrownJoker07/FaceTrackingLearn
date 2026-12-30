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
    why: '游戏需要一个跳跃信号。要判断眉毛是否抬起，先得找到它在画面里的位置。',
    action: '观察眉眼间距变大时，角色如何跳起。',
    next: '怎样记录眉毛的位置？',
  },
  {
    component: Lesson01,
    name: '像素',
    title: '眉毛在哪里？',
    why: '用像素坐标记录位置，才能比较前后两帧。左上角是 (0, 0)，向右 x 增大，向下 y 增大。',
    action: '在 640 × 480 的画面上点选眉毛，查看坐标。',
    next: '一个像素怎样记录颜色？',
  },
  {
    component: Lesson02,
    name: 'RGBA',
    title: '为什么拆开看颜色？',
    why: '拆开就能看清一个像素存了哪些数。R、G、B 表示红、绿、蓝的强度，A 表示不透明度。',
    action: '对照四张图的标记。A 为 255 时显示白色。',
    next: '区分眉毛和皮肤，能只看明暗吗？',
  },
  {
    component: Lesson03,
    name: '灰度化',
    title: '为什么只看明暗？',
    why: '眉毛通常比额头暗。把三个颜色值加权成一个灰度值，就能直接比较明暗。',
    action: '依次点选眉毛和额头，比较两处灰度。',
    next: '怎样找到一整片较暗的像素？',
  },
  {
    component: Lesson04,
    name: '灰度矩阵',
    title: '为什么排成矩阵？',
    why: '把灰度值按原位置排成行和列，就能看出低值是否连成一条眉毛。0 最黑，255 最白。',
    action: '对准眉毛滚轮放大，拖动查看，双击复位。',
    next: '能用一个条件筛出暗像素吗？',
  },
  {
    component: Lesson05,
    name: '二值化',
    title: '怎样筛出暗像素？',
    why: '用阈值把像素分成两类。低于阈值变黑，其余变白，眉毛的轮廓就更容易观察。',
    action: '拖动滑块。眼睛和头发也会变黑，仅凭明暗很难认出眉毛。',
    next: '光照变了，怎么知道整张图有多暗？',
  },
  {
    component: Lesson06,
    name: '直方图',
    title: '亮度集中在哪里？',
    why: '从左到右由暗到亮。柱子越高，表示这个灰度的像素越多。直方图保留数量，舍去了位置。',
    action: '用手遮住镜头，观察高柱往哪边移。指向柱子查看数量和占比。',
    next: '如果明暗分成两组，怎样自动选择分界线？',
  },
  {
    component: Lesson07,
    name: '大津法',
    title: '怎样自动选阈值？',
    why: '大津法（Otsu）尝试 1～255 的每个阈值 t。灰度小于 t 归暗组，其余归亮组。跳过空组，选类间方差最大的 t。',
    action: '切到手动，比较橙线处的得分与曲线峰值。',
    next: '头发也会变黑。能只分析眉毛附近的区域吗？',
  },
  {
    component: Lesson08,
    name: 'ROI',
    title: '为什么只看眉毛附近？',
    why: '框出感兴趣区域（ROI），让大津法只用框内像素计算阈值，减少头发和背景的干扰。',
    action: '拖框选中一侧眉毛，上方留出抬眉空间。选框固定，移动后可重新框选。',
    next: '逐行数黑色像素，能找到眉毛在哪一行吗？',
  },
  {
    component: Lesson09,
    name: '水平投影',
    title: '眉毛有多高？',
    why: '逐行数黑色像素，记为 P(y)。横条越长，这一行的黑点越多。用所有黑点的平均 y 坐标估计眉毛位置。',
    action: '只框一侧眉毛，避开眼睛和镜框。保持头部不动，抬眉时观察橙线和 y 值。',
    next: '抬眉时 y 变小。怎样判断抬了多少？',
  },
  {
    component: Lesson10,
    name: '位移',
    title: '眉毛抬了多少？',
    why: '用自然表情时的眉毛位置作基准。向上移动时 y 变小，所以抬眉为正，下压为负。',
    action: '放松眉毛，点击校准。保持头部不动，试着抬眉。重新框选后需再次校准。',
    next: '只抬头，不抬眉，位移也会变化吗？',
  },
  {
    component: Lesson11,
    name: '相对位移',
    title: '是抬眉，还是头动了？',
    why: '眉眼间距 = 眼睛 y − 眉毛 y。两者上下平移相同距离时，间距不变。相对位移 = 当前间距 − 基准间距。',
    action: '分别框选同侧眉毛和眼睛，放松后校准。先整体上移，再单独抬眉，对比两种位移。',
    next: '选框固定。眨眼或移出框外，读数可能失真。',
  },
  {
    component: Lesson12,
    name: 'EMA',
    title: '静止时为什么还在抖？',
    why: '光线和像素噪声会让位移波动。指数移动平均（EMA）把当前位移和上次平滑值按比例混合，减小抖动。',
    action: '先静止，再快速抬眉。把 α 从 1 调到 0.2，比较两条曲线。',
    next: 'α 越小，曲线通常越平滑，响应也越慢。',
  },
  {
    component: Lesson13,
    name: '阈值判定',
    title: '抬多高才算抬眉？',
    why: '游戏需要一个明确的动作信号。平滑位移达到或超过阈值就判为「抬眉」，低于阈值则为「未抬眉」。',
    action: '放松后慢慢抬眉。调节阈值滑块，找到能区分自然表情和抬眉的值。',
    next: '让位移停在阈值附近，状态会反复切换吗？',
  },
  {
    component: Lesson14,
    name: '滞回阈值',
    title: '怎样避免状态反复切换？',
    why: '位移达到橙线才判为抬眉，降到蓝线才退出。两线之间保持上一次状态，这就是滞回（Hysteresis）。',
    action: '慢慢抬眉越过橙线，再回到两线之间。观察同一高度在上升和下降时的不同状态。',
    next: '保持抬眉时，怎样让游戏只跳一次？',
  },
  {
    component: Lesson15,
    name: '边沿检测',
    title: '怎样让抬眉只跳一次？',
    why: '未抬眉记为 0，抬眉记为 1。只在 0 变成 1 的瞬间触发跳跃，这个变化叫上升沿。持续抬眉时，1 → 1 不会再触发。',
    action: '抬眉并保持，等角色落地。放下眉毛，再抬一次，观察跳跃次数。',
    next: '放下眉毛时的 1 → 0 叫下降沿。',
  },
  {
    component: Lesson16,
    name: '跳跃游戏',
    title: '用眉毛跳过障碍',
    why: '抬眉给角色向上的初速度，重力让它落回地面。角色和障碍重叠就结束，完整越过得 1 分。',
    action: '校准后抬眉开始。放松眉毛，等障碍靠近再抬眉。落地后才能再次起跳。',
    next: '撞到障碍后，放松再抬眉即可重玩。',
  },
  {
    component: Lesson17,
    name: 'SAD',
    title: '两张图有多像？',
    why: '把相同位置的灰度值相减，取绝对值再求和，正负差就不会抵消。SAD 越小，两图越像。完全相同时为 0。',
    action: '首帧自动成为参考图。先保持静止，再抬眉或转头。差值图越亮的地方，变化越大。',
    next: '眉毛只占画面一小块。怎样用 SAD 在附近找到它？',
  },
  {
    component: Lesson18,
    name: '模板匹配',
    title: '眉毛移到哪里了？',
    why: '把框内的灰度图保存为模板。下一帧在原位置附近逐像素滑动同样大小的框，SAD 最小的位置就是最佳匹配。',
    action: '拖框选中一侧眉毛，轻轻移动头部。观察青框和位移，重新拖框可更换模板。',
    next: '搜索范围固定在原位置。眉毛移出橙框后，最佳匹配也可能找错。怎样让搜索范围跟着移动？',
  },
  {
    component: Lesson19,
    name: '动态 ROI',
    title: '怎样让选框跟着眉毛走？',
    why: '保留最初的眉毛模板，用上一帧的最佳匹配位置确定下一帧的搜索范围。每帧只搜附近，累计移动可以超过 16 px。',
    action: '沿用上一步的模板或重新框选。慢慢向一侧移动头部，观察橙色搜索框怎样跟随青色匹配框。',
    next: '移动太快或眉毛被遮挡时，选框可能跟错目标。重新拖框即可恢复。',
  },
  {
    component: Lesson20,
    name: '光流法',
    title: '像素往哪里移动了？',
    why: '假设同一点移动前后亮度近似不变。Lucas–Kanade 光流法比较相邻两帧的亮度变化，结合周围像素的明暗分布，估计这一小块的共同位移。',
    action: '点选眉梢，慢慢抬眉。青色箭头显示各处的运动，橙框显示你选中的区域。',
    next: '试着点选纯色墙面。没有明暗变化时，怎样分辨它往哪里移动了？',
  },
  {
    component: Lesson21,
    name: 'YCbCr',
    title: '怎样把亮度和颜色分开？',
    why: 'Y 沿用第 03 步的灰度公式。Cb 表示蓝色色差，Cr 表示红色色差。中性灰的两种色差都是 128。',
    action: '点击任意画面，对比皮肤和灰色物体。三个通道都用灰阶显示，越亮表示数值越大。',
    next: '光照变化也会影响色差。能用 Cb 和 Cr 筛出可能属于皮肤的像素吗？',
  },
  {
    component: Lesson22,
    name: '肤色检测',
    title: '哪些像素可能是皮肤？',
    why: '分别检查 Cb 和 Cr。白色表示通过，黑色表示排除。两个范围都满足的像素，才会在右下图中变白。',
    action: '点击脸颊，再点背景。调节上下限，观察哪些区域被保留。肤色和光照不同，合适的范围也会变。',
    next: '相近颜色的物体也可能被选中。怎样去掉零散的白点？',
  },
  {
    component: Lesson23,
    name: '连通域分析',
    title: '哪一片肤色可能是脸？',
    why: '连通域分析（CCA）从一个白点出发，向上下左右找相邻白点，直到整片标完。给每片编号，按白点数量选出最大的一片。',
    action: '青框由这片区域最左、最右、最上、最下的像素决定。把手靠近脸颊，观察两片肤色连在一起时框怎么变。',
    next: '零散白点和肤色内部的黑洞会干扰分组。怎样先清理掩膜？',
  },
  {
    component: Lesson24,
    name: '形态学处理',
    title: '怎样去掉白点、填补小黑洞？',
    why: '看每个像素周围的 3 × 3 方格。腐蚀要求全部为白，白区会缩小。膨胀只需一个白点，白区就会扩大。',
    action: '先腐蚀再膨胀叫开运算，能去掉小白点。接着先膨胀再腐蚀叫闭运算，能填小黑洞。比较青框和原来的橙框。',
    next: '相邻的白区也可能连在一起。除了面积，能用形状筛选人脸吗？',
  },
  {
    component: Lesson25,
    name: '几何筛选',
    title: '哪一块最像人脸？',
    why: '面积用来排除小斑点，宽高比（宽 ÷ 高）排除过细或过宽的区域。填充率是区域像素数 ÷ 外接框面积，能排除稀疏的碎片。',
    action: '橙框未通过，白框通过，青框是通过筛选后面积最大的区域。试着把手靠近镜头，观察选框变化。',
    next: '手掌也可能符合这些条件。怎样利用脸部比例估计眉毛和眼睛的位置？',
  },
  {
    component: Lesson26,
    name: '人脸比例定位',
    title: '怎样估计眉毛和眼睛的位置？',
    why: '脸靠近镜头时，眉眼间距也会变大。以青框左上角为起点，横向按脸宽 W、纵向按脸高 H 计算偏移，四个小框就能随脸移动和缩放。',
    action: '正对镜头，慢慢靠近再后退。观察橙框能否覆盖眉毛、蓝框能否覆盖眼睛。试着歪头，看看固定比例的局限。',
    next: '比例只能估计大致范围。怎样在小框里找到眉毛的实际位置？',
  },
  {
    component: Lesson27,
    name: '眉毛精定位',
    title: '眉毛在框内的哪一行？',
    why: '左右眉框分别用大津法二值化。逐行数黑点，横条越长，这一行对眉毛中心的影响越大。把加权平均行号加上框顶坐标，就得到原图里的 y。',
    action: '慢慢抬眉，观察橙框内的青线和下方投影。画面左右各算一次，y 越小，位置越高。',
    next: '低头时眉毛也会下移。能找到眼睛，作为测量抬眉幅度的参照吗？',
  },
  {
    component: Lesson28,
    name: '眼睛精定位',
    title: '眼睛在框内的哪一行？',
    why: '眼睛可以作为眉毛的参照。左右蓝框分别用大津法二值化，再按每行的黑点数加权平均。加上框顶的 y，就得到眼睛在原图中的估计高度。',
    action: '慢慢眨眼，对比二值图和投影。青线标出暗像素的中心，眼睑和镜框也会影响它的位置。',
    next: '同时知道眉毛和眼睛的 y，怎样用两者的距离判断是否抬眉？',
  },
]
