<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ act: number }>()
const emit = defineEmits<{ advance: [], finish: [] }>()
const step = ref(0)
const pixels = [30, 50, 150, 160]
const titles = ['分组', '组内方差', '大津法']
const actions = [
  ['移到阈值 100', '计算组内方差'],
  ['算均值', '看距离', '算平方', '取平均', '换阈值 40',
   '算均值', '看距离', '算平方', '取平均', '计算总方差'],
  ['算均值', '看距离', '算平方', '取平均', '比较两种分法', '看结论', '进入实验'],
]
const phase = computed(() => step.value % 5)
const threshold = computed(() => props.act === 1 ? (step.value ? 100 : 40) : (step.value < 5 ? 100 : 40))

function calculate(groups: number[][]) {
  const means = groups.map(group => group.reduce((s, g) => s + g, 0) / group.length)
  const distances = groups.flatMap((group, i) => group.map(g => Math.abs(g - means[i])))
  const squares = distances.map(d => d ** 2)
  const sum = squares.reduce((s, v) => s + v, 0)
  return { groups, means, distances, squares, sum, variance: sum / pixels.length }
}
const total = calculate([pixels])
const splits = [40, 100].map(cut => ({
  cut, ...calculate([pixels.filter(g => g < cut), pixels.filter(g => g >= cut)])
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
      <template v-if="act === 1">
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
        <span>{{ step ? '眉毛变黑，皮肤变白' : '浅色眉毛也变白了' }}</span>
      </template>
      <template v-else-if="act === 2 || step < 5">
        <h3>{{ act === 2 ? '阈值 ' + threshold + ' · 计算组内方差' : '不分组 · 计算总方差' }}</h3>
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
          <template v-if="phase===0">{{ act===2 ? '橙线左边变黑，右边变白。分别算两组的均值。' : '把四个像素放在一起，只算一个均值。' }}</template>
          <template v-else-if="phase===1">每个像素离{{ act===2 ? '本组' : '全图' }}均值有多远？</template>
          <template v-else-if="phase===2">例如，灰度 {{ pixels[1] }} 到均值 {{ example.means[act===2 && threshold===40 ? 1 : 0] }} 的距离是 {{ example.distances[1] }}。</template>
          <template v-else-if="phase===3">{{ example.squares.join(' + ') }} = {{ example.sum }}</template>
          <strong v-else>{{ act===2 ? '组内方差' : '总方差' }} = {{ example.sum }} ÷ 4 = {{ example.variance }}</strong>
        </div>
      </template>
      <template v-else>
        <h3>为什么只比组内方差？</h3>
        <div>总方差 {{ total.variance }} = <strong>组内方差</strong> + <b>组间方差</b></div>
        <div class="comparison">
          <div v-for="s in splits" :key="s.cut" class="row">
            <div>阈值 {{ s.cut }} <strong>{{ s.variance }}</strong> <b>{{ total.variance }} − {{ s.variance }} = {{ total.variance - s.variance }}</b></div>
            <div class="bar"><div :style="{width:s.variance/total.variance*100+'%'}"></div></div>
          </div>
        </div>
        <div v-if="step===5">总长度不变。哪条的绿色更短，黄色更长？</div>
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
.boundary { box-shadow:-3px 0 #ffbe70; }
.math { min-height:8cqh; }
.shown,.math,.reveal,.comparison { animation:appear .35s both; }
@container (max-width:440px) {
  .row { font-size:12px; }
  .row strong { margin-left:.5em; }
  .actions { gap:1cqw; }
}
@media (prefers-reduced-motion:reduce) {
  .scene * { animation:none; transition:none; }
}
</style>
