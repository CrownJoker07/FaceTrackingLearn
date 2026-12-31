<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ act: number }>()
const emit = defineEmits<{ advance: [], finish: [] }>()
const step = ref(0)
const pixels = [30, 50, 150, 160]
const titles = ['分组', '组内差异', '大津法']
const actions = [
  ['移到阈值 100', '比较两种分法', '衡量组内差异'],
  ['算均值', '看灰度 30', '看灰度 50', '求偏差平均值', '试试平方', '求方差', '看全部距离', '算平方', '取平均', '换阈值 40',
   '算均值', '看距离', '算平方', '取平均', '计算总方差'],
  ['算均值', '看距离', '算平方', '取平均', '看组均值', '算组间方差', '换阈值 40', '拆开偏差',
   '展开平方', '看四个像素', '抵消并取平均', '比较两种分法', '看结论', '进入实验'],
]
// 第二幕在第一次算出均值后，用两个暗组像素演示偏差、抵消与平方。
const calculationStep = computed(() => props.act === 2 && step.value >= 2 ? Math.max(1, step.value - 5) : step.value)
const phase = computed(() => calculationStep.value % 5)
const threshold = computed(() => props.act === 1 ? (step.value ? 100 : 40) : (calculationStep.value < 5 ? 100 : 40))

function calculate(groups: number[][]) {
  const means = groups.map(group => group.reduce((s, g) => s + g, 0) / group.length)
  const distances = groups.flatMap((group, i) => group.map(g => Math.abs(g - means[i])))
  const squares = distances.map(d => d ** 2)
  const sum = squares.reduce((s, v) => s + v, 0)
  return { groups, means, distances, squares, sum, variance: sum / pixels.length }
}
const total = calculate([pixels])
const splits = [40, 100].map(cut => {
  const split = calculate([pixels.filter(g => g < cut), pixels.filter(g => g >= cut)])
  const offsets = split.means.map(mean => mean - total.means[0])
  const between = offsets.reduce((sum, d, i) => sum + split.groups[i].length * d ** 2, 0) / pixels.length
  return { cut, ...split, offsets, between }
})
const split = computed(() => splits[step.value === 7 ? 0 : 1])
const terms = splits[1].groups.flatMap((group, i) => group.map(gray => {
  const a = gray - splits[1].means[i]
  const b = splits[1].offsets[i]
  return { gray, a, b, cross: 2 * a * b }
}))
const example = computed(() => props.act === 3 ? total : splits[threshold.value === 40 ? 0 : 1])

function next() {
  if (step.value < actions[props.act - 1].length - 1) step.value++
  else if (props.act === 3) emit('finish')
  else {
    step.value = 0
    emit('advance')
  }
}
</script>

<template>
  <div class="tutorial">
    <div class="steps">
      <span v-for="(name, i) in titles" :key="name" :aria-current="act === i+1 ? 'step' : undefined">{{ i+1 }}　{{ name }}</span>
    </div>
    <div class="scene">
      <template v-if="act === 1 && step === 2">
        <h3>灰度 50 和谁分在了一起？</h3>
        <div v-for="s in splits" :key="s.cut" class="line shown">
          <span>阈值 {{ s.cut }}</span>
          <span v-for="g in pixels" :key="g" :class="{boundary:g===s.groups[1][0], companion:(g < s.cut)===(50 < s.cut)}">{{ g }}</span>
        </div>
        <div class="math">阈值 40 把 50 和 150、160 分在一起。<br>阈值 100 把 50 和更接近的 30 分在一起。</div>
        <strong>怎样用一个数，比较每种分法里同组像素的灰度差异？</strong>
      </template>
      <template v-else-if="act === 1">
        <h3>哪条分界线能分开眉毛和皮肤？</h3>
        <div class="grid">
          <span>眉毛</span><span>皮肤</span>
          <div class="tiles">
            <div v-for="g in pixels" :key="g" :style="{background: 'rgb('+g+' '+g+' '+g+')', color: g < 100 ? 'white' : 'black'}">{{ g }}</div>
          </div>
          <div class="tiles binary">
            <div v-for="g in pixels" :key="g" :class="{ black: g < threshold }"></div>
          </div>
          <i class="cut" :style="{left: step ? '50%' : '25%'}"><em>阈值 {{ threshold }}</em></i>
        </div>
        <span>{{ step ? '眉毛变黑，皮肤变白。可计算机只知道灰度，怎么判断哪种分法更好？' : '浅色眉毛也变白了' }}</span>
      </template>
      <template v-else-if="act === 2 && step >= 2 && step <= 6">
        <h3>暗组 · 灰度和偏差有什么区别？</h3>
        <div>平均灰度 = (30 + 50) ÷ 2 = <strong>40</strong></div>
        <div class="deviations">
          <div class="axis"><span>30</span><strong>40</strong><span>50</span></div>
          <div class="arrows">
            <span>←　−10</span>
            <span v-if="step >= 3">+10　→</span>
          </div>
          <div class="signed">
            <span>30 − 40 = <strong>−10</strong></span>
            <span v-if="step >= 3">50 − 40 = <b>+10</b></span>
          </div>
        </div>
        <div class="math explanation" :key="step">
          <template v-if="step === 2">偏差 = 像素灰度 − 平均灰度<br>30 比 40 小 10，所以偏差是 −10。</template>
          <template v-else-if="step === 3">50 比 40 大 10，所以偏差是 +10。<br>把两个偏差取平均，能看出它们离 40 有多远吗？</template>
          <template v-else-if="step === 4">
            <div>偏差的平均值 = (<strong>−10</strong> + <b>10</b>) ÷ 2 = 0</div>
            <div class="cancel-bars" aria-hidden="true"><i></i><i></i></div>
            两个灰度都与 40 相差 10，但偏差一正一负，刚好抵消。<br>怎样让两边的偏差都算进去？
          </template>
          <template v-else-if="step === 5">
            <div class="signed"><strong>(−10)² = 100</strong><b>(+10)² = 100</b></div>
            平方后，两个偏差都变成正数，相加就不会抵消。
          </template>
          <template v-else>
            把偏差平方后再取平均，得到<strong>方差</strong>。<br>
            暗组方差 = (100 + 100) ÷ 2 = <strong>100</strong><br>
            方差越小，组里的灰度越接近。
          </template>
        </div>
      </template>
      <template v-else-if="act === 2 || step < 5">
        <h3>{{ act === 2 ? '阈值 ' + threshold + ' · 同组的灰度有多接近？' : '不分组 · 计算总方差' }}</h3>
        <div class="calculation">
          <div class="line">
            <span>灰度</span>
            <span v-for="g in pixels" :key="g" :class="{boundary: act===2 && g===example.groups[1][0]}"
              :style="{background:'rgb('+g+' '+g+' '+g+')', color:g<100?'white':'black'}">{{ g }}</span>
          </div>
          <div class="line" :class="{shown:phase>=1}">
            <span>均值</span>
            <span v-for="(group,i) in example.groups" :key="i" :style="{gridColumn:'span '+group.length}">
              <template v-if="group.length>1">({{ group.join('+') }}) ÷ {{ group.length }} = </template>
              <strong>{{ example.means[i] }}</strong>
            </span>
          </div>
          <div class="line" :class="{shown:phase>=2}">
            <span>距离</span><span v-for="(d,i) in example.distances" :key="i">{{ d }}</span>
          </div>
          <div class="line" :class="{shown:phase>=3}">
            <span>平方</span><span v-for="(v,i) in example.squares" :key="i">{{ v }}</span>
          </div>
        </div>
        <div class="math" :key="step">
          <template v-if="phase===0">{{ act===2 ? '先找出每组的平均灰度，再看各个像素离它有多远。' : '把四个像素放在一起，只算一个均值。' }}</template>
          <template v-else-if="phase===1">每个像素离{{ act===2 ? '本组' : '全图' }}均值有多远？</template>
          <template v-else-if="phase===2">例如，灰度 {{ pixels[1] }} 到均值 {{ example.means[act===2 && threshold===40 ? 1 : 0] }} 的距离是 {{ example.distances[1] }}。</template>
          <template v-else-if="phase===3">{{ example.squares.join(' + ') }} = {{ example.sum }}</template>
          <div v-else>
            <div v-if="act===2 && threshold===100">把两个组里所有像素的偏差平方一起取平均，就得到组内方差。</div>
            <strong>{{ act===2 ? '组内方差' : '总方差' }} = {{ example.sum }} ÷ 4 = {{ example.variance }}</strong>
          </div>
        </div>
      </template>
      <template v-else-if="step <= 7">
        <h3>阈值 {{ split.cut }} · 两组的均值离全图均值多远？</h3>
        <div>用各组均值代替组里的每个像素，再算一次方差。</div>
        <div class="tiles representatives">
          <div v-for="g in pixels" :key="g">
            <span>{{ g }}</span><b :key="split.cut">↓ {{ split.means[g < split.cut ? 0 : 1] }}</b>
          </div>
        </div>
        <div class="math" :key="step">
          全图均值 {{ total.means[0] }}<br>
          <span v-for="(mean,i) in split.means" :key="mean" class="offset">{{ mean }} − {{ total.means[0] }} = {{ split.offsets[i] }}</span>
          <template v-if="step>=6">
            <div>每个像素算一次，所以两组分别算 {{ split.groups[0].length }} 次和 {{ split.groups[1].length }} 次。</div>
            <b>组间方差 = ({{ split.groups[0].length }} × {{ Math.abs(split.offsets[0]) }}² + {{ split.groups[1].length }} × {{ Math.abs(split.offsets[1]) }}²) ÷ 4 = {{ split.between }}</b>
          </template>
        </div>
      </template>
      <template v-else-if="step <= 11">
        <h3>为什么两种方差能相加？</h3>
        <div>回到阈值 100。把灰度 30 到全图均值的偏差拆成两段。</div>
        <div class="path"><span>像素 30</span><strong>组均值 40</strong><b>全图均值 97.5</b></div>
        <div>30 − 97.5 = <strong> (30 − 40) </strong> + <b> (40 − 97.5)</b></div>
        <div v-if="step===8" class="math">总偏差 = <strong>组内偏差 a</strong> + <b>组均值的偏差 b</b><br>−67.5 = <strong>−10</strong> + <b>(−57.5)</b></div>
        <div v-else class="math">(a + b)² = <strong>a²</strong> + <b>b²</b> + 2ab
          <div v-if="step===9">平方后多了一项。它去哪了？<br>2 × (−10) × (−57.5) = 1150</div>
        </div>
        <div v-if="step>=10" class="terms" :class="{cancel:step===11}">
          <span>灰度</span><strong>组内 a</strong><b>组间 b</b><span>2ab</span>
          <template v-for="t in terms" :key="t.gray">
            <span>{{ t.gray }}</span><strong>{{ t.a }}</strong><b>{{ t.b }}</b><span>{{ t.cross }}</span>
          </template>
        </div>
        <div v-if="step===10">同一组的 b 相同，a 加起来是 0。每组的 2ab 加起来也是 0。</div>
        <div v-if="step===11" class="math">每组的 2ab 都抵消了。两边取平均，得到<br>
          总方差 = <strong>组内方差</strong> + <b>组间方差</b><br>
          {{ total.variance }} = <strong>{{ split.variance }}</strong> + <b>{{ split.between }}</b>
        </div>
      </template>
      <template v-else>
        <h3>为什么只比组内方差？</h3>
        <div>总方差 {{ total.variance }} = <strong>组内方差</strong> + <b>组间方差</b></div>
        <div class="comparison">
          <div v-for="s in splits" :key="s.cut" class="row">
            <div>阈值 {{ s.cut }} <strong>{{ s.variance }}</strong> <b>{{ s.between }}</b></div>
            <div class="bar"><div :style="{width:s.variance/total.variance*100+'%'}"></div></div>
          </div>
        </div>
        <div v-if="step===12">总长度不变。哪条的绿色更短，黄色更长？</div>
        <div v-else class="reveal">组内方差最小时，组间方差最大。<br>
          <strong>逐个试阈值，选绿色最短的分法，这就是大津法。</strong>
        </div>
      </template>
    </div>
    <div class="actions">
      <button @click="step=0">重播本幕</button>
      <button class="primary" @click="next">{{ actions[act-1][step] }}</button>
      <button @click="emit('finish')">跳过讲解</button>
    </div>
  </div>
</template>

<style scoped>
.tutorial { position:absolute; inset:0; z-index:2; background:inherit; display:grid; grid-template-rows:auto 1fr auto; justify-items:center; padding:5cqh 3cqw; text-align:center; font-size:clamp(14px,2.1cqw,20px); font-variant-numeric:tabular-nums; }
.steps,.actions { display:flex; align-items:center; gap:3cqw; font-size:clamp(13px,1.8cqw,16px); }
.steps span { color:#9badb1; padding:10px 0; border-bottom:2px solid transparent; }
.steps [aria-current] { border-color:var(--accent); color:var(--accent); }
.scene { display:flex; flex-direction:column; justify-content:center; gap:3cqh; width:min(92cqw,760px); }
h3 { margin:0; font-size:clamp(18px,3.2cqw,32px); }
.grid { position:relative; display:grid; grid-template-columns:1fr 1fr; row-gap:2cqh; padding-top:5cqh; }
.tiles { grid-column:1/-1; display:grid; grid-template-columns:repeat(4,1fr); }
.tiles div { margin:0 8%; line-height:min(12cqh,16cqw); border-radius:8px; border:1px solid #ffffff50; font-size:1.5em; }
.binary div { background:white; height:6cqh; }
.cut { position:absolute; top:5cqh; bottom:-1cqh; width:2px; background:#ffbe70; transition:left .45s; }
.cut em { position:absolute; bottom:100%; left:50%; transform:translateX(-50%); color:#ffbe70; white-space:nowrap; font-style:normal; padding-bottom:6px; }
b { color:#ffda81; }
.row { text-align:left; margin:3cqh 0; }
.row b { float:right; }
.row strong { margin-left:2em; }
.bar { margin-top:10px; height:3cqh; background:#ffda81; border-radius:6px; overflow:hidden; }
.bar div { height:100%; background:var(--accent); }
@keyframes appear { from { opacity:0; transform:translateY(6px); } }
button { border:1px solid #39484a; padding:10px 2cqw; border-radius:8px; }
button.primary { background:var(--accent); color:#081718; font-weight:600; }
.binary div { transition:background .4s; }
.binary div.black { background:black; }
.calculation { display:grid; gap:1cqh; font-variant-numeric:tabular-nums; }
.line { display:grid; grid-template-columns: 12% repeat(4,1fr); gap:1%; align-items:center; min-height:7cqh; font-size:clamp(12px,2.25cqw,20px); }
.line:not(:first-child):not(.shown) { visibility:hidden; }
.line span:not(:first-child) { background:#172226; padding:1.5cqh 0; border-radius:4px; }
.line .companion:not(:first-child) { background:#123e39; color:var(--accent); }
.boundary { box-shadow:-3px 0 #ffbe70; }
.math { min-height:8cqh; }
.shown,.math,.reveal,.comparison { animation:appear .35s both; }
.representatives.tiles div { line-height:1.7; background:#172226; }
.representatives b { display:block; animation:toMean .5s both; }
@keyframes toMean { from { opacity:0; transform:translateY(-70%); } }
.offset { display:inline-block; margin:0 .7em; }
.path { display:flex; justify-content:space-between; align-items:center; font-size:clamp(12px,2.4cqw,22px); }
.path strong::before,.path b::before { content:'←'; margin-right:3cqw; }
.path strong,.path b,.terms,.offset { animation:appear .4s both; }
.terms { display:grid; grid-template-columns:repeat(4,1fr); gap:4px; font-variant-numeric:tabular-nums; }
.terms > * { padding:3px; background:#172226; }
.cancel span:nth-child(4n+4):not(:nth-child(4)) { text-decoration:line-through 2px #ffbe70; opacity:.65; transition:opacity .4s; }
.deviations { width:86%; margin:0 auto; }
.axis { display:flex; justify-content:space-between; border-bottom:2px solid #637579; padding-bottom:8px; }
.arrows,.signed,.cancel-bars { display:grid; grid-template-columns:1fr 1fr; margin:1.5cqh auto; }
.arrows span { color:var(--accent); background:#12322f; transform-origin:right; animation:extend .4s both; }
.arrows span:last-child { color:#ffda81; background:#392f19; transform-origin:left; }
.signed span { animation:appear .35s both; }
.explanation { min-height:19cqh; }
.cancel-bars { width:64%; }
.cancel-bars i { height:8px; background:var(--accent); transform-origin:right; animation:extend .65s reverse both; }
.cancel-bars i:last-child { background:#ffda81; transform-origin:left; }
@keyframes extend { from { transform:scaleX(0); } to { transform:scaleX(1); } }
@container (max-width:440px) {
  .row { font-size:12px; }
  .row strong { margin-left:.5em; }
  .actions { gap:1cqw; }
}
@media (prefers-reduced-motion:reduce) {
  .scene * { animation:none; transition:none; }
}
</style>
