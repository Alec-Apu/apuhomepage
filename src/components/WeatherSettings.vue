<script setup>
import { ref } from 'vue'
import { useWeatherStore } from '@/stores/weather'
const weather = useWeatherStore(), query = ref(''), cities = ref([]), busy = ref(false), message = ref('')
let version = 0
async function search() {
  if (query.value.trim().length < 2) { message.value = '请输入至少两个字的城市名'; return }
  const current = ++version; busy.value = true; message.value = ''
  try { const res = await fetch('/api/home-weather/cities?q=' + encodeURIComponent(query.value.trim()), { signal: AbortSignal.timeout(20000) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); if (current === version) { cities.value = data.cities; if (!cities.value.length) message.value = '未找到城市，试试完整名称或拼音' } }
  catch { if (current === version) message.value = '城市搜索暂不可用，请稍后重试' }
  finally { if (current === version) busy.value = false }
}
async function select(city) { ++version; busy.value = false; cities.value = []; message.value = await weather.setLocation(city) ? '天气位置已更新' : '位置已保存，天气暂不可用，请稍后刷新' }
function locate() {
  if (!navigator.geolocation) { message.value = '浏览器不支持定位，请搜索城市'; return }
  message.value = '等待定位授权…'
  navigator.geolocation.getCurrentPosition(p => select({ name:'当前位置', latitude:p.coords.latitude, longitude:p.coords.longitude }), () => { message.value = '未获得定位，可手动搜索城市' }, { timeout:12000, maximumAge:300000 })
}
</script>
<template><div class="weather-settings"><h3>天气位置 <span>{{ weather.city }}</span></h3><form @submit.prevent="search"><input v-model="query" aria-label="天气城市" placeholder="搜索城市，如郑州" maxlength="60"><button :disabled="busy">{{ busy ? '搜索中…' : '搜索' }}</button></form><div v-if="cities.length" class="weather-cities"><button v-for="city in cities" :key="city.latitude + ':' + city.longitude" @click="select(city)">{{ city.name }} <small>{{ city.region }}</small></button></div><div class="weather-options"><button @click="locate">使用当前位置</button><button @click="select({name:'周口',latitude:33.61473,longitude:114.64986})">恢复周口</button></div><p v-if="message" role="status">{{ message }}</p><small>默认周口，位置保存在本机。天气数据由 <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> 提供 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small></div></template>
<style scoped>
.weather-settings{margin:20px 0 0 14px;padding:20px;border:1px solid #ffffff2a;border-radius:20px;background:#ffffff0a;color:white}.weather-settings h3{font-size:14px;margin:0 0 14px;display:flex;justify-content:space-between}.weather-settings h3 span{font-size:12px;color:#fffa}.weather-settings form{display:flex;gap:8px}.weather-settings input{min-width:0;width:0;flex:1;padding:10px 12px;background:#ffffff0d;color:white;border:1px solid #ffffff40;border-radius:10px;font-size:12px}.weather-settings input::placeholder{color:#fff8}.weather-settings button{background:#ffffff16;color:white;border:1px solid #ffffff25;border-radius:10px;padding:8px 11px;cursor:pointer;font-size:12px}.weather-settings button:hover{background:#ffffff30}.weather-options{display:flex;gap:8px;margin:12px 0}.weather-settings small,.weather-settings p{font-size:10px;line-height:1.8;color:#fff9}.weather-settings a{color:#fffc}.weather-cities{display:grid;gap:6px;margin-top:10px;max-height:150px;overflow:auto}.weather-cities button{text-align:left}.weather-cities small{display:block}@media(max-width:768px){.weather-settings{margin:14px 0 0;padding:15px}}
</style>
