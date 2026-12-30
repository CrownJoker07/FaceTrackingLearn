<script setup lang="ts">
import { step } from '../composables/session'
</script>

<template>
  <div class="preface">
    <div class="intro">
      <h2><span>AI 时代，</span><wbr>我们应该怎样学习？</h2>
      <p>请 AI 写一个抬眉就能跳的游戏，也许只要一句话。<br>
        可关掉一盏灯，角色就不跳了。你会从哪里查起？</p>
      <p>这次，让 AI 帮我们把每个问题做成一个小实验。<br>
        从一个像素开始，先猜结果，再动手验证。</p>
      <p>AI 可以帮你写代码。每一次实验，都是你自己在找答案。</p>
      <button @click="step = 0">开始探索 <span aria-hidden="true">→</span></button>
    </div>
  </div>
</template>

<style scoped>
.preface {
  display: grid;
  place-items: center;
  min-height: calc(100dvh - 150px);
  text-align: center;
  background: radial-gradient(ellipse at center, #62efd109, transparent 68%);
}
.intro { padding: 36px 12px; }
h2 { font-size: clamp(26px, 3.5vw, 54px); line-height: 1.4; margin: 0 0 32px; }
h2 span { color: var(--accent); }
p { margin: 20px 0; font-size: clamp(15px, 1.3vw, 18px); text-wrap: pretty; }
p:last-of-type { color: #edf4f3; }
button { margin-top: 14px; padding: 13px 24px; background: var(--accent); color: #09181b; font-weight: bold; border-radius: 9px; }
button:enabled:hover { background: #96ffea; }
button span { margin-left: 12px; }
@media (max-width: 600px) {
  br { display: none; }
  h2 span { display: block; }
}
@media (prefers-reduced-motion: no-preference) {
  .intro > * { animation: reveal .55s ease-out backwards; }
  p:nth-of-type(1) { animation-delay: .12s; }
  p:nth-of-type(2) { animation-delay: .24s; }
  p:nth-of-type(3) { animation-delay: .36s; }
  button { animation-delay: .48s; }
}
@keyframes reveal {
  from { opacity: 0; transform: translateY(8px); }
}
</style>
