<script setup>
import { ref } from 'vue'
import { useUiStore } from '@/stores/ui'
import WallpaperSettings from './WallpaperSettings.vue'
import MusicLibrary from './MusicLibrary.vue'
import WeatherSettings from './WeatherSettings.vue'

const uiStore = useUiStore()
const accordionOpen = ref(true)
</script>

<template>
  <!-- 设置弹窗：壁纸设置 + 全功能播放器 -->
  <div class="box" id="box" v-show="uiStore.isSettingsModalOpen" @click.self="uiStore.closeSettings()">
    <div class="box-wrapper">
      <div class="closebox" id="closemore" @click="uiStore.closeSettings()">
        <i class="fa-solid fa-circle-xmark"></i>
      </div>
      <div class="box-left">
        <div class="img-title">
          <span class="img-title-big" id="logo-title-other">Alecapu</span>
          <span class="img-text" id="logo-title-other-small">.com</span>
          <a href="https://github.com/Alec-Apu" target="_blank" aria-label="GitHub">
            <i class="fa-brands fa-github"></i>
          </a>
        </div>
        <div class="accordion" id="accordion">
          <div class="accordion-item">
            <h2 class="accordion-header" id="headingOne">
              <button
                class="accordion-button"
                :class="{ collapsed: !accordionOpen }"
                type="button"
                @click="accordionOpen = !accordionOpen"
              >
                <i class="fa-solid fa-image"></i> 壁纸设置
              </button>
            </h2>
            <div id="collapseOne" class="accordion-collapse" :class="{ collapse: true, show: accordionOpen }">
              <div class="accordion-body">
                <div class="set">
                  <div class="wallpaper" id="wallpaper">
                    <WallpaperSettings />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <WeatherSettings />
      </div>
      <div class="box-right">
        <MusicLibrary />
      </div>
    </div>
  </div>
</template>

<style scoped>
.box-wrapper{width:min(1400px,90%);height:auto;max-height:88vh;overflow-y:auto;overscroll-behavior:contain;padding:38px;gap:38px;align-items:flex-start}.box-left{flex:0 0 39%;min-width:0}.box-right{flex:1;max-width:none;min-width:0;width:100%;display:block;padding-top:9px}.img-title{margin-left:14px}.img-title-big{font-size:64px!important}#accordion{min-width:0;margin-right:0}.closebox{top:10px;right:17px;cursor:pointer;z-index:2}@media(max-width:1000px){.box-wrapper{padding:30px;gap:26px}.box-left{flex-basis:37%}.img-title-big{font-size:48px!important}}@media(max-width:768px){.box-wrapper{width:96%;max-height:calc(100dvh - 110px);top:calc(50% - 30px);border-radius:22px;padding:32px 18px 20px;gap:23px;flex-direction:column}.box-left,.box-right{width:100%;max-width:100%;flex:none}.box-left{order:2}.box-right{order:1}.img-title{margin-left:0}.img-title-big{font-size:43px!important}#accordion{margin:12px 0 0}.box-right{padding-top:0}}
.box-wrapper{width:min(1120px,94%);padding:36px;gap:36px;background:linear-gradient(115deg,#24233796,#24233766);border-color:#ffffff40;box-shadow:inset 0 1px #fff3,0 24px 80px #0003;backdrop-filter:blur(26px);scrollbar-width:thin}
.box-left{flex-basis:35%;padding-right:32px;border-right:1px solid #fff3}
.img-title{margin:0 0 26px;display:flex;align-items:baseline;line-height:1.3}
.img-title-big{font-size:39px!important}
#logo-title-other-small{font-size:18px}
.img-title a{margin-left:auto;font-size:18px}
#accordion,.accordion-item,.accordion-button,.accordion-body{background:none!important;box-shadow:none!important;border:0!important;margin:0;padding:0;color:white}
.accordion-button{font-size:16px;gap:9px;margin-bottom:15px;width:100%;text-align:left}
#wallpaper{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#wallpaper :deep(.form-radio){width:auto;max-width:none;margin:0}
#wallpaper :deep(label){display:grid;place-items:center;height:58px;font-size:13px;cursor:pointer;background:#ffffff14;border:1px solid #ffffff24}
#wallpaper :deep(label:hover){background:#ffffff26}
#wallpaper :deep(:checked+label){background:#ffffff35;border-color:white}
.box-left :deep(.weather-settings){margin:24px 0 0;border:0;border-top:1px solid #fff3;border-radius:0;padding:22px 0 0;background:none}
.box-left :deep(.weather-settings h3){font-size:16px}
.box-left :deep(.weather-settings small){font-size:11px;color:#fffb}
.box-right{padding:0 20px 0 0}
@media(max-width:900px){.box-wrapper{padding:28px 20px;gap:22px}.box-left{padding-right:18px;flex-basis:38%}}
@media(max-width:768px){.box-left,.box-right{padding:0;flex:auto;border:0}.box-wrapper{display:block;padding:34px 18px 22px}.box-left{display:contents}.box-wrapper{display:flex;flex-wrap:nowrap}.img-title{display:none}#accordion,.box-left :deep(.weather-settings){order:2;width:100%;margin:0}.box-right{flex:none}.closebox{top:6px;right:12px}}
</style>
