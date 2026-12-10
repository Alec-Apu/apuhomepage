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
          <span class="img-text" id="logo-title-other-small">.com</span><br />
          <span class="img-text">&nbsp;v&nbsp;6.5.21</span>
          <a href="https://github.com/Alec-Apu" target="_blank">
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
                壁纸设置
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
</style>
