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
    goal: '我们想让玩家每抬一次眉，角色就跳一次。电脑怎么知道玩家抬眉了？',
    action: '看动画，抬眉前后，眉毛和眼睛之间的距离有什么变化？',
    finding: '抬眉时，眉眼间距通常会变大。要用这个变化判断抬眉，得先弄清三个问题。',
    questions: ['怎样找到眉毛和眼睛？', '怎样用数字表示它们的位置？', '怎样计算两者之间的距离？'],
    next: '先从一帧画面开始，看看电脑怎样表示图像。',
  },
  {
    component: Lesson01,
    name: '像素',
    title: '计算机是怎么识别眉毛的？',
    goal: '我们一眼就能找到眉毛。对计算机来说，图像由许多像素组成，每个像素都有自己的位置和颜色。',
    action: '点击画面任意位置，看看放大图中间的那一格。换个位置，颜色和数值有什么变化？',
    finding: '每格就是一个像素。R、G、B 表示红、绿、蓝的强度，取值都是 0～255。',
    next: '既然每个像素的颜色都可以用红、绿、蓝三个数值表示，那能不能通过这三个数值找到眉毛呢？',
  },
  {
    component: Lesson02,
    name: 'RGB 匹配',
    title: '怎样用 RGB 值匹配眉毛的颜色？',
    goal: '点击眉毛，找出画面中颜色相近的像素。',
    action: '慢慢增大容差，看看匹配结果有什么变化。',
    finding: '再看下方的 R、G、B 三张图，每张图里都能看到眉毛吗？',
    next: '既然三个通道里都能看出眉毛，还有必要分别处理吗？能不能把这三个数合成一个？',
  },
  {
    component: Lesson03,
    name: '灰度化',
    title: '怎样把 RGB 合成一个数？',
    goal: '把 R、G、B 相加再除以 3，就能得到一个灰度值。可三种颜色看起来一样亮吗？',
    action: '看两幅图底部的红、绿、蓝测试带。转成灰色后，哪边还能看出三段？点击画面对比同一点的灰度值。',
    finding: '纯红、纯绿、纯蓝取平均都得到 85。人眼通常觉得纯绿比纯蓝亮，所以加权法给绿色更高的权重。灰度值越大，画面越亮。',
    next: '现在每个像素都能用一个数表示。把这些数按像素的位置排起来，会是什么样子？',
  },
  {
    component: Lesson04,
    name: '灰度矩阵',
    title: '计算机眼中的灰度图是什么样的？',
    goal: '灰度化后，每个像素只用一个数表示明暗。这些数按像素的位置排成灰度矩阵。',
    action: '滚动滚轮放大眉毛附近的区域。眉毛和周围皮肤，哪边的数值更小？拖动查看，双击复位。',
    finding: '从 0 到 255，共有 256 种灰度。数值越小，像素越暗。眉毛的灰度值通常比周围皮肤小。',
    next: '如果只想把较暗的眉毛和较亮的皮肤分开，还需要 256 种灰度吗？能不能只用黑和白？',
  },
  {
    component: Lesson05,
    name: '二值化',
    title: '怎样把灰度图变成黑白图？',
    goal: '灰度化把三个颜色值合成一个明暗值。二值化再用阈值把像素分成黑白两类。',
    action: '点击任一画面中的眉毛，慢慢调大阈值。什么时候 1 会变成 0？',
    finding: '阈值越高，越多像素会变黑。',
    next: '怎样选一个阈值，把眉毛和皮肤分开？先看看整幅图的灰度分布。',
  },
  {
    component: Lesson06,
    name: '直方图',
    title: '怎样把二维灰度图变成一维数据？',
    goal: '直接看整张图，很难选出一个合适的阈值。如果只想知道有多少像素会变黑，需要知道它们的位置吗？',
    action: '点击播放。位置不同、灰度相同的像素，会飞到一起吗？',
    finding: '把每种灰度的像素数画成一根柱子，按灰度从 0 到 255 排开，就得到了灰度直方图。把橙线左侧各柱的计数相加，就知道有多少像素会变黑。',
    next: '有了这 256 个计数，能不能让计算机自动选出合适的阈值？',
  },
  {
    component: Lesson07,
    name: '自动阈值',
    title: '怎样让计算机自动选择阈值？',
    goal: '① 从 1 到 255，逐个尝试阈值。\n② 每试一个，就给分组打分。\n③ 全部试完，选出得分最优的阈值。',
    action: '点击「寻找最佳阈值」，看哪一次得分最好。切换方法，只改变评分规则。',
    finding: '橙线标出当前阈值，黄点标出目前最佳。只有一组时跳过，不打分。',
    next: '头发和背景也参与了计算。能只看眉毛附近吗？',
  },
  {
    component: Lesson08,
    name: 'ROI',
    title: '怎样排除框外的干扰？',
    goal: '把阈值的计算范围缩到一侧眉毛附近。',
    action: '拖框选中一侧眉毛，上方留出抬眉空间。再把头发也框进去，阈值和二值图有什么变化？',
    finding: '选框叫感兴趣区域（ROI）。大津法只统计框内像素，改变选框就可能改变阈值。',
    next: '避开头发和眼睛后，眉毛仍占好几行。用哪一行代表它的位置？',
  },
  {
    component: Lesson09,
    name: '水平投影',
    title: '眉毛的中心在哪一行？',
    goal: '从框里的黑点估计眉毛的高度。',
    action: '只框一侧眉毛，保持头部不动。抬眉时，长横条和橙线往哪里移？',
    finding: '逐行数黑点就是水平投影。横条越长，这一行黑点越多。按黑点数给行号加权，求出的平均值就是橙线的位置。',
    next: '有了当前行号，和哪个位置比较才能知道抬了多少？',
  },
  {
    component: Lesson10,
    name: '位移',
    title: '眉毛抬了多少？',
    goal: '先记下眉毛放松时的位置，作为起点。',
    action: '放松后校准。先抬眉，再放松并把头整体上移。两次位移有什么相似之处？',
    finding: '向上时 y 变小，所以用基准 y 减去当前 y。抬眉和头部上移都可能让结果变大。重新框选后要再校准。',
    next: '能找一个跟着头一起动的参照点吗？',
  },
  {
    component: Lesson11,
    name: '相对位移',
    title: '怎样排除头部上下移动？',
    goal: '用同侧眼睛作参照，比较眉毛和眼睛的相对位置。',
    action: '分别框选同侧眉眼，放松后校准。先让头略微上移，再单独抬眉。哪次眉眼间距变化更大？',
    finding: '眉眼间距等于眼睛 y 减去眉毛 y。两者平移相同距离时，间距不变。用当前间距减去基准间距，就得到相对位移。',
    next: '保持不动时，读数还有小幅波动。怎样减少抖动？',
  },
  {
    component: Lesson12,
    name: 'EMA',
    title: '怎样让位移读数更稳？',
    goal: '把前几帧的读数也考虑进来，看看能否减少抖动。',
    action: '校准后，分别把 α 设为 1 和 0.2。每次先静止，再快速抬眉。哪条线更平稳？哪条线先变化？',
    finding: '指数移动平均（EMA）把当前位移和上次平滑值混合。当前位移的权重 α 越小，抖动通常越小，响应也越慢。',
    next: '游戏需要一个明确的判断。位移多大才算抬眉？',
  },
  {
    component: Lesson13,
    name: '阈值判定',
    title: '怎样判断是否抬眉？',
    goal: '把连续变化的位移分成「抬眉」和「未抬眉」两种状态。',
    action: '调节阈值，让放松和抬眉对应不同状态。再让位移停在阈值附近，状态稳定吗？',
    finding: '平滑位移达到阈值就算抬眉，低于阈值就退出。读数在分界线附近来回波动，状态也会反复切换。',
    next: '进入和退出抬眉状态，可以用两条不同的线吗？',
  },
  {
    component: Lesson14,
    name: '滞回阈值',
    title: '怎样避免状态反复切换？',
    goal: '给小幅波动留出一段缓冲区。',
    action: '从蓝线下方抬到两线之间，再越过橙线后降到同一高度。两次状态一样吗？',
    finding: '达到橙线才进入抬眉状态，降到蓝线才退出。两线之间保持上次状态，这就是滞回。',
    next: '抬眉可以保持好几秒。怎样保证只跳一次？',
  },
  {
    component: Lesson15,
    name: '边沿检测',
    title: '怎样让一次抬眉只跳一次？',
    goal: '找出眉毛刚抬起的那一刻。',
    action: '抬眉并保持到角色落地。跳跃次数还在增加吗？放松后再抬一次。',
    finding: '未抬眉记为 0，抬眉记为 1。只在 0 变成 1 时触发跳跃，这叫检测上升沿。持续为 1 不会再次触发。',
    next: '起跳信号有了，怎样让角色跳过障碍并得分？',
  },
  {
    component: Lesson16,
    name: '跳跃游戏',
    title: '用眉毛跳过 2026 年的烦恼',
    goal: '跳过加班、内耗和焦虑，落地迎接 2027 年。',
    action: '校准后抬眉出发，放松，等障碍靠近再抬眉。起跳太早会发生什么？',
    finding: '起跳时角色获得向上的速度，重力让它落回地面。碰到障碍就结束，完整越过才得 1 分。',
    next: '头移出固定框，控制就会失灵。要让框跟着眉毛走，怎样判断两块图像有多像？',
  },
  {
    component: Lesson17,
    name: 'SAD',
    title: '两张图有多像？',
    goal: '先给两张同样大小的图算一个差异值。',
    action: '采集参考图后先保持不动，再转头。差值图哪里变亮了？总差值怎样变化？',
    finding: '把对应像素的灰度相减，取绝对值再求和，正负差就不会抵消。这个和叫 SAD，越小表示两图越像。',
    next: '截下一小块眉毛，能在下一帧里找到最像它的地方吗？',
  },
  {
    component: Lesson18,
    name: '模板匹配',
    title: '眉毛移到哪里了？',
    goal: '把一侧眉毛的图像保存为模板，试着在附近找到它。',
    action: '拖框选中眉毛，先轻轻移动头部，再移出橙框。青框还能跟上吗？',
    finding: '在搜索区里逐像素滑动同样大小的框，SAD 最小处就是最佳匹配。眉毛一旦移出搜索区，框内最像的地方也可能选错。',
    next: '能让下一帧从刚找到的位置开始搜吗？',
  },
  {
    component: Lesson19,
    name: '动态 ROI',
    title: '怎样让选框一直跟着走？',
    goal: '让搜索范围随眉毛移动。',
    action: '沿用模板或重新框选，慢慢向一侧移动头部。观察橙色搜索框和青色匹配框的相对位置。',
    finding: '保留最初的模板，用上一帧的匹配位置作为下一帧的搜索中心。每次只搜附近，也能跟随较长距离的移动。',
    next: '除了逐个位置试，能从两帧之间的亮度变化推算运动吗？',
  },
  {
    component: Lesson20,
    name: '光流法',
    title: '像素往哪里移动了？',
    goal: '估计一小块图像在相邻两帧间移动的方向和距离。',
    action: '点眉梢后慢慢抬眉，观察箭头。再点纯色墙面，轻轻移动镜头。哪处更容易判断方向？',
    finding: 'Lucas–Kanade 光流法假设同一点移动前后亮度近似不变。结合周围的明暗差异和帧间变化来估计位移，纯色区域缺少线索。',
    next: '追踪还要先选位置。想让电脑自己找脸，能从皮肤的颜色入手吗？',
  },
  {
    component: Lesson21,
    name: 'YCbCr',
    title: '怎样把颜色和亮度分开？',
    goal: '先看看脸颊和墙面的颜色有什么差别。',
    action: '依次点脸颊和墙面，对比 Y、Cb、Cr。再换到脸颊背光的一侧，哪项变化更大？',
    finding: '在 YCbCr 中，Y 表示亮度，Cb 和 Cr 分别表示蓝色差和红色差。分开看，就能单独比较色差。',
    next: '能给两种色差各设一个范围，找出可能是皮肤的像素吗？',
  },
  {
    component: Lesson22,
    name: '肤色检测',
    title: '哪些像素可能是皮肤？',
    goal: '试着保留脸部像素，同时排除墙面。',
    action: '先点脸颊，再点墙面。根据两处读数调整上下限，看右下图能否把脸和墙分开。',
    finding: '白色表示通过。只有 Cb 和 Cr 都在范围内，像素才会在右下图变白。墙面色差相近时也可能通过。',
    next: '白点散落在各处，怎样判断哪些连成了一片？',
  },
  {
    component: Lesson23,
    name: '连通域分析',
    title: '哪些白点属于同一片？',
    goal: '把相连的白点分组，找出最大的一片。',
    action: '把手慢慢靠近脸颊。两片白色连起来时，着色、区域数量和青框有什么变化？',
    finding: '从一个白点出发，沿上下左右找相邻白点，直到找完整片。连通域分析（CCA）给每片编号，青框圈出白点最多的一片。',
    next: '零散白点和小黑洞会改变分组。怎样先清理它们？',
  },
  {
    component: Lesson24,
    name: '形态学处理',
    title: '怎样去掉白点、填补小洞？',
    goal: '在统计连通域前，先清理肤色掩膜。',
    action: '对照前三张图，找找哪些白点消失了，哪些黑洞被填上了。再比较处理前的橙框和处理后的青框。',
    finding: '看 3 × 3 邻域。腐蚀要全白才保留白色，膨胀只需一个白点。先腐蚀再膨胀叫开运算，能去小白点。反过来是闭运算，能填小洞。',
    next: '最大的白区也可能是背景。还能用什么特征筛选人脸？',
  },
  {
    component: Lesson25,
    name: '几何筛选',
    title: '哪一片更像人脸？',
    goal: '试着用大小和形状排除干扰。',
    action: '把手伸进画面。对比被排除的橙框和通过的白框。青框是否只圈住了脸？',
    finding: '面积排除小斑点，宽高比排除过细或过宽的区域。白点数除以框面积就是填充率。三项都通过后，选白点最多的一片画青框。',
    next: '青框连着墙面时，先回第 22 步调整。框准人脸后，怎样估计眉眼的位置？',
  },
  {
    component: Lesson26,
    name: '人脸比例定位',
    title: '怎样估计眉眼的位置？',
    goal: '让眉眼选框随人脸移动和缩放。',
    action: '正对镜头，慢慢靠近再后退。橙框能覆盖眉毛、蓝框能覆盖眼睛吗？歪头再试。',
    finding: '从青框左上角出发，横向按脸宽、纵向按脸高取比例。这样能跟随大小变化，但固定比例很难适应歪头。',
    next: '比例只能圈出大致范围。怎样在橙框内找到眉毛的高度？',
  },
  {
    component: Lesson27,
    name: '眉毛精定位',
    title: '眉毛在橙框的哪一行？',
    goal: '用自动生成的眉框，分别估计左右眉毛的高度。',
    action: '慢慢抬眉。对照两侧的二值图和投影，青线有没有跟着眉毛上移？',
    finding: '每个框单独用大津法二值化，再按每行的黑点数求加权平均行号。加上框顶的 y，才是原图中的位置。',
    next: '头部移动也会改变这个 y。怎样自动找到同侧眼睛作参照？',
  },
  {
    component: Lesson28,
    name: '眼睛精定位',
    title: '怎样找到眼睛的参照位置？',
    goal: '在左右蓝框中，分别估计眼睛的高度。',
    action: '先睁眼，再慢慢眨眼。观察二值图和青线，哪些黑点跟着眼睑动了？',
    finding: '每个蓝框单独二值化，再用水平投影求暗点的平均行号。加上框顶的 y，就能和眉毛比较。眼睑和镜框也会影响结果。',
    next: '回到最初的目标。算出同侧眼睛和眉毛的 y 坐标之差后，间距比放松时增加多少才触发跳跃？',
  },
]
