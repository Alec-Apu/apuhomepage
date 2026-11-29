<script setup>
import { useRuntimeCounter } from '@/composables/useRuntimeCounter'
import { useMusicStore } from '@/stores/music'

const showRuntime = false
const runtime = showRuntime ? useRuntimeCounter().runtime : null
const musicStore = useMusicStore()
const currentYear = new Date().getFullYear()
</script>

<template>
  <footer id="footer" class="fixed-bottom footer">
    <div class="power footer-line">
      <span class="footer-copy" v-show="!musicStore.isPlaying">Copyright © 2020 -{{ currentYear }}</span>
      <a v-show="!musicStore.isPlaying" id="power-text" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">豫ICP备2026061004号-1</a>
      <span v-if="showRuntime && !musicStore.isPlaying" id="runtime_span" class="footer-copy">{{ runtime }}</span>
      <div id="lrc" v-show="musicStore.isPlaying"></div>
    </div>
  </footer>
</template>

<style scoped>
.footer-line { display: flex; align-items: center; justify-content: center; gap: .65rem; min-width: 0; max-width: 100%; }
#power-text { flex: none; white-space: nowrap; }
#lrc { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 992px) {
  footer#footer.fixed-bottom { display: flex !important; width: max-content; max-width: 90%; height: 30px; padding: 0 .75rem; }
  .footer-line { line-height: 1.4; }
  .footer-copy { display: none !important; }
}
@media (max-width: 768px) {
  footer#footer.fixed-bottom { display: none !important; }
}
</style>
