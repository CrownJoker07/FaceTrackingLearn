<script setup lang="ts">
defineProps<{ x: number, y: number }>()
</script>

<template>
  <div class="axes" aria-hidden="true">
    <span>({{ Math.floor(x) }}, {{ Math.floor(y) }})</span>
    <b><slot name="x">x</slot></b><b><slot name="y">y</slot></b>
  </div>
</template>

<style scoped>
.axes {
  position: absolute;
  inset: 0;
  border-top: 2px solid;
  border-left: 2px solid;
  z-index: 2;
  pointer-events: none;
  color: var(--accent);
  font: 12px ui-monospace, monospace;
  filter: drop-shadow(0 1px 2px #000);
}
.axes::before, .axes::after {
  content: '';
  position: absolute;
  border: 5px solid transparent;
}
.axes::before {
  top: -6px;
  right: -5px;
  border-left: 10px solid currentColor;
}
.axes::after {
  bottom: -5px;
  left: -6px;
  border-top: 10px solid currentColor;
}
span, b { position: absolute; background: #081312db; padding: 2px 5px; border-radius: 4px; }
span { top: 6px; left: 6px; }
b:first-of-type { top: 10px; right: 4px; }
b:last-of-type { bottom: 4px; left: 10px; }
</style>
