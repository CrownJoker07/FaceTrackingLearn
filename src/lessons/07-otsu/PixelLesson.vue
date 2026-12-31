<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ act: number }>()
defineEmits<{ advance: [], finish: [] }>()
const replay = ref(0)
const pixels = [30, 50, 150, 160]
const titles = ['分组', '组内方差', '大津法']
const questions = ['哪条分界线能分开眉毛和皮肤？', '同一组的灰度相差多远？', '为什么只比组内方差？']
</script>

<template>
  <div class="tutorial">
    <div class="steps">
      <span v-for="(name, i) in titles" :key="name" :aria-current="act === i+1 ? 'step' : undefined">{{ i+1 }}　{{ name }}</span>
    </div>
    <div class="scene" :key="act + '-' + replay">
      <h3>{{ questions[act-1] }}</h3>
      <template v-if="act < 3">
        <div class="grid">
          <span>眉毛</span><span>皮肤</span>
          <div class="tiles">
            <div v-for="g in pixels" :key="g" :style="{background: 'rgb('+g+' '+g+' '+g+')', color: g < 100 ? 'white' : 'black'}">{{ g }}</div>
          </div>
          <template v-if="act === 1">
            <div class="tiles binary">
              <div v-for="g in pixels" :key="g"></div>
            </div>
            <i class="cut"><em>阈值 <span class="swap"><span>40</span><span>100</span></span></em></i>
          </template>
          <template v-else>
            <div v-for="(mean, i) in [40,155]" :key="mean" class="pair">
              <div class="track">
                <i v-for="g in pixels.slice(i*2,i*2+2)" :key="g" :style="{background:'rgb('+g+' '+g+' '+g+')'}"></i>
              </div>
              <div>均值 <strong>{{ mean }}</strong></div>
              <small>各移动 {{ i ? 5 : 10 }}</small>
            </div>
          </template>
        </div>
        <div v-if="act === 1" class="swap conclusion">
          <span>阈值 40　浅色眉毛也变白了</span>
          <span>阈值 100　眉毛变黑，皮肤变白</span>
        </div>
        <div v-else class="math">
          <div>距离平方后取平均，得到组内方差</div>
          <strong>（10² + 10² + 5² + 5²）÷ 4 <span>= 62.5</span></strong>
        </div>
      </template>
      <template v-else>
        <div class="sum">总方差 3368.75 = <strong>组内方差</strong> + <b>组间方差</b></div>
        <div class="comparison">
          <div v-for="(v, i) in [1850, 62.5]" :key="v" class="row">
            <div>阈值 {{ i ? 100 : 40 }} <strong>{{ v }}</strong> <b>{{ 3368.75 - v }}</b></div>
            <div class="bar"><div :style="{width:v/3368.75*100+'%'}"></div></div>
          </div>
        </div>
        <div class="reveal">组内方差最小时，组间方差最大。<br>
          <strong>逐个试阈值，选绿色最短的分法，这就是大津法。</strong>
        </div>
      </template>
    </div>
    <div class="actions">
      <button @click="replay++">重播本幕</button>
      <button class="primary" @click="act === 3 ? $emit('finish') : $emit('advance')">{{ act === 3 ? '开始实验' : '继续 →' }}</button>
      <button v-if="act < 3" @click="$emit('finish')">跳过讲解</button>
    </div>
  </div>
</template>

<style scoped>
.tutorial { position:absolute; inset:0; z-index:2; background:inherit; display:grid; grid-template-rows:auto 1fr auto; justify-items:center; padding:5cqh 3cqw; text-align:center; font-size:clamp(14px,2.1cqw,20px); font-variant-numeric:tabular-nums; }
.steps,.actions { display:flex; align-items:center; gap:3cqw; font-size:clamp(13px,1.8cqw,16px); }
.steps span { color:#9badb1; padding:10px 0; border-bottom:2px solid transparent; }
.steps [aria-current] { border-color:var(--accent); color:var(--accent); }
.scene { display:flex; flex-direction:column; justify-content:center; gap:5cqh; width:min(92cqw,760px); }
h3 { margin:0; font-size:clamp(18px,3.2cqw,32px); }
.grid { position:relative; display:grid; grid-template-columns:1fr 1fr; row-gap:2cqh; padding-top:5cqh; }
.tiles { grid-column:1/-1; display:grid; grid-template-columns:repeat(4,1fr); }
.tiles div { margin:0 8%; line-height:min(12cqh,16cqw); border-radius:8px; border:1px solid #ffffff50; font-size:1.5em; }
.binary div { background:white; height:6cqh; }
.binary div:first-child { background:black; }
.binary div:nth-child(2) { animation:blacken 3s both; }
.cut { position:absolute; top:5cqh; bottom:-1cqh; width:2px; background:#ffbe70; animation:slide 3s both; }
.cut em { position:absolute; bottom:100%; left:50%; transform:translateX(-50%); color:#ffbe70; white-space:nowrap; font-style:normal; padding-bottom:6px; }
.swap { display:inline-grid; }
.swap span { grid-area:1/1; }
.swap span:first-child { animation:hide 3s both; }
.swap span:last-child { animation:show 3s both; }
@keyframes slide { 0%,48% { left:25%; } 100% { left:50%; } }
@keyframes blacken { 0%,68% { background:white; } 75%,100% { background:black; } }
@keyframes hide { 0%,48% { opacity:1; } 55%,100% { opacity:0; } }
@keyframes show { 0%,92% { opacity:0; } 100% { opacity:1; } }
.track { position:relative; margin:2cqh 25%; height:2px; background:var(--accent); }
.track i { position:absolute; width:16px; height:16px; border:2px solid white; border-radius:50%; top:50%; transform:translate(-50%,-50%); animation:move 1.6s .6s both; }
.track i:last-child { animation-name:reverseMove; }
@keyframes move { from { left:0; } to { left:50%; } }
@keyframes reverseMove { from { left:100%; } to { left:50%; } }
.math,.reveal { line-height:1.9; animation:appear .5s 2.2s both; }
.math span { animation:appear .4s 3.2s both; }
b { color:#ffda81; }
.row { text-align:left; margin:3cqh 0; }
.row b { float:right; }
.row strong { margin-left:2em; }
.bar { margin-top:10px; height:3cqh; background:#ffda81; border-radius:6px; overflow:hidden; }
.bar div { height:100%; background:var(--accent); }
.row:last-child { animation:appear .4s .8s both; }
.row:last-child strong, .row:last-child b { animation:appear .25s 2.55s both; }
.row:last-child .bar div { animation:shrink 1.4s 1.2s both; }
.reveal { animation-delay:2.7s; }
@keyframes shrink { from { width:54.9165%; } }
@keyframes appear { from { opacity:0; transform:translateY(6px); } }
button { border:1px solid #39484a; padding:10px 2cqw; border-radius:8px; }
button.primary { background:var(--accent); color:#081718; font-weight:600; }
@media (prefers-reduced-motion: reduce) {
  .scene * { animation-duration:0s !important; animation-delay:0s !important; }
}
</style>
