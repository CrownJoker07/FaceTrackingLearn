<script setup lang="ts">
import { step } from '../composables/session'
</script>

<template>
  <div class="preface">
    <div class="intro">
      <h2><span>AI 时代，</span><wbr>我们为什么还要学习？</h2>
      <p>如果只是想做一个用眉毛控制的游戏，直接交给 AI 就好了。</p>
      <p>但你有没有好奇过，计算机究竟是怎么知道你抬眉的？</p>
      <p><strong>好奇心让我们想要了解原理，而对原理的理解，<br>让我们能更准确地向 AI 表达自己的需求。</strong></p>
      <p>今天，我们就借助 AI，把抽象的知识变成可以亲手操作的实验。<br>
        从一个像素开始，探索答案。</p>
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
  p:nth-of-type(4) { animation-delay: .48s; }
  button { animation-delay: .60s; }
}
@keyframes reveal {
  from { opacity: 0; transform: translateY(8px); }
}
</style>
