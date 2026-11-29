<script setup>
defineProps({ bgSrc: { type: String, default: '' } })
const emit = defineEmits(['enter'])
</script>

<template>
  <!-- 欢迎首屏：背景 + 进入按钮 -->
  <div
    id="first-screen"
    :style="{
      backgroundImage: bgSrc ? `url(${bgSrc})` : '',
      backgroundSize: 'cover',
      backgroundPosition: 'center center',
      backgroundRepeat: 'no-repeat',
    }"
  >
    <div class="first-screen-content">
      <div class="first-screen-title">Alec-apu</div>
      <div class="first-screen-subtitle">点击进入，享受音乐</div>
      <button class="first-screen-button" @click="emit('enter')">进入主页</button>
    </div>
    <div class="welcome-registration">
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">豫ICP备2026061004号-1</a>
    </div>
  </div>
</template>

<style scoped>
.welcome-registration {
  position: absolute;
  bottom: max(12px, env(safe-area-inset-bottom));
  inset-inline: 0;
  text-align: center;
  font-size: .8rem;
  color: #fff;
  text-shadow: 0 1px 4px #000;
}
.welcome-registration a { color: inherit; }
@media (max-width: 768px) {
  .welcome-registration { display: none; }
}
</style>
