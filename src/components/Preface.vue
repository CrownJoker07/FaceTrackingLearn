<script setup lang="ts">
import { step } from '../composables/session'
</script>

<template>
  <div class="preface">
    <div class="intro">
      <h2><span>AI 时代，</span><wbr>我们为什么还要学习？</h2>
      <p>如果只是想做一个用眉毛控制的游戏，直接交给 AI 就好了。<br>
        那我们为什么还要从一个像素开始学起？</p>
      <p>因为我们有时想要的，不仅仅是一个结果。<br>
        我们还会好奇，计算机明明只能看到一堆数字，它究竟是怎么知道我们抬眉了？</p>
      <p>过去，满足这样的好奇心，可能需要翻阅大量书籍、博客，学习数学知识，搭建开发环境。<br>
        而今天，我们可以让 AI 把这些抽象的知识，变成一个个可以亲手操作的实验。</p>
      <p><strong>AI 降低了创造的门槛，也可以降低理解世界的门槛。</strong><br>
        让我们从一个像素开始。</p>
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
