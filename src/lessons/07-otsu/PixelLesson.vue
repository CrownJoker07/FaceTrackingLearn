<script setup lang="ts">
import { ref } from 'vue'

defineEmits<{ search: [], skip: [] }>()
const step = ref(0)
const pixels = [30, 50, 150, 160]
const actions = ['换成阈值 100', '怎样比较分组？', '看两种分法', '用当前画面自动搜索']
</script>

<template>
  <div class="tutorial">
    <div class="scene">
      <small>四个像素的实验　{{ step + 1 }} / 4</small>
      <template v-if="step < 2">
        <h3>眉毛能一起变黑吗？</h3>
        <div class="grid">
          <span>眉毛</span><span>皮肤</span>
          <div class="tiles">
            <div v-for="g in pixels" :key="g" :style="{ background: 'rgb('+g+' '+g+' '+g+')', color: g < 100 ? 'white' : 'black' }">{{ g }}</div>
          </div>
          <div class="tiles binary">
            <div v-for="g in pixels" :key="g" :class="{ black: g < (step ? 100 : 40) }"></div>
          </div>
          <i class="cut" :style="{ left: step ? '50%' : '25%' }"><em>阈值 {{ step ? 100 : 40 }}</em></i>
        </div>
        <div>{{ step ? '30 和 50 一起变黑，150 和 160 一起变白。' : '灰度 50 的眉毛和皮肤一起变白了。' }}</div>
      </template>
      <template v-else-if="step === 2">
        <h3>同一组里的灰度有多接近？</h3>
        <div class="example" v-for="(label, i) in ['分散', '集中']" :key="label">
          <span>{{ label }}</span>
          <div class="track" :class="{ close: i }">
            <i v-for="n in 3" :key="n"></i>
          </div>
          <span>方差{{ i ? '小' : '大' }}</span>
        </div>
        <div>每个点代表一个像素的灰度。<br><strong>方差</strong>衡量这些数有多分散。点越集中，方差越小。</div>
      </template>
      <template v-else>
        <h3>哪种分法让同组的灰度更接近？</h3>
        <div class="example" v-for="t in [40,100]" :key="t">
          <span>阈值 {{ t }}</span>
          <div class="groups">
            <span v-for="g in pixels" :key="g" :class="{ dark: g < t }">{{ g }}</span>
          </div>
          <span :class="{ winner: t === 100 }">组内方差<br>{{ t === 40 ? '1850' : '62.5 ✓' }}</span>
        </div>
        <div>
          阈值 100 的组内方差更小。<br>
          <strong>总方差 = 组内方差 + 组间方差</strong><br>
          同一张图的总方差不变。组内方差最小时，组间方差就最大。<br>
          所以，<strong>大津法</strong>只需逐个尝试阈值，选出组内方差最小的分法。
        </div>
      </template>
    </div>
    <div class="actions">
      <button @click="step = 0">重播</button>
      <button class="primary" @click="step === 3 ? $emit('search') : step++">{{ actions[step] }}</button>
      <button @click="$emit('skip')">跳过讲解</button>
    </div>
  </div>
</template>

<style scoped>
.tutorial { position:absolute; inset:0; z-index:2; background:inherit; display:grid; grid-template-rows:1fr auto; justify-items:center; padding:5cqh 3cqw; text-align:center; font-size:clamp(14px,2.1cqw,20px); }
.scene { display:flex; flex-direction:column; justify-content:center; gap:5cqh; width:min(92cqw,760px); line-height:1.7; }
h3 { margin:0; font-size:clamp(18px,3.2cqw,32px); }
.grid { position:relative; display:grid; grid-template-columns:1fr 1fr; row-gap:2cqh; padding-top:5cqh; }
.tiles { grid-column:1/-1; display:grid; grid-template-columns:repeat(4,1fr); }
.tiles div { margin:0 8%; line-height:min(12cqh,16cqw); border-radius:8px; border:1px solid #ffffff50; font-size:1.5em; }
.binary div { background:white; height:6cqh; transition:background .4s; }
.binary div.black { background:black; }
.cut { position:absolute; top:5cqh; bottom:-1cqh; width:2px; background:#ffbe70; transition:left .45s; }
.cut em { position:absolute; bottom:100%; left:50%; transform:translateX(-50%); color:#ffbe70; white-space:nowrap; font-style:normal; }
.example { display:grid; grid-template-columns:5em 1fr 5em; align-items:center; font-size:clamp(12px,2cqw,19px); }
.track { position:relative; height:3px; background:linear-gradient(to right,#444,white); margin:24px 10px; }
.track i { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:13px; height:13px; border:2px solid var(--accent); border-radius:50%; background:#131b1c; }
.track i:first-child { left:5%; }
.track i:last-child { left:95%; }
.close i:first-child { animation:gather .8s both; }
.close i:last-child { animation:gather-right .8s both; }
@keyframes gather { to { left:36%; } }
@keyframes gather-right { to { left:64%; } }
.groups { display:grid; grid-template-columns:repeat(4,1fr); gap:2px; }
.groups span { padding:12px 0; background:#edf4f3; color:#101718; }
.groups .dark { background:black; color:white; border:1px solid #39484a; }
.dark + span:not(.dark) { box-shadow:-2px 0 #ffbe70; }
.winner { color:var(--accent); }
.actions { display:flex; gap:2cqw; font-size:clamp(12px,1.8cqw,16px); }
button { border:1px solid #39484a; padding:10px 2cqw; border-radius:8px; }
.primary { background:var(--accent); color:#081718; font-weight:600; }
@media (prefers-reduced-motion:reduce) {
  .scene * { animation-duration:0s !important; transition:none; }
}
</style>
