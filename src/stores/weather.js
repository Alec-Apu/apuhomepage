import { defineStore } from 'pinia'
import { ref } from 'vue'
const DEFAULT_LOCATION = { name: '郑州', latitude: 34.75778, longitude: 113.64861 }
const labels = { 0:'晴',1:'晴间多云',2:'多云',3:'阴',45:'雾',48:'雾凇',51:'小毛毛雨',53:'毛毛雨',55:'较强毛毛雨',56:'冻毛毛雨',57:'冻毛毛雨',61:'小雨',63:'中雨',65:'大雨',66:'冻雨',67:'冻雨',71:'小雪',73:'中雪',75:'大雪',77:'冰粒',80:'小阵雨',81:'阵雨',82:'强阵雨',85:'阵雪',86:'强阵雪',95:'雷雨',96:'雷雨冰雹',99:'强雷雨冰雹' }
export const useWeatherStore = defineStore('weather', () => {
  const location = ref(DEFAULT_LOCATION)
  const city = ref(location.value.name), weather = ref('加载中…'), temperature = ref(''), windDirection = ref(''), windPower = ref(''), error = ref(false), loading = ref(false), updatedAt = ref('')
  let generation = 0, locationGeneration = 0, initialization
  async function fetchWeather() {
    const version = ++generation; loading.value = true
    try {
      const response = await fetch('/api/home-weather/current?' + new URLSearchParams({ lat: location.value.latitude, lon: location.value.longitude }), { signal: AbortSignal.timeout(20000) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || '天气暂不可用')
      if (version !== generation) return false
      city.value = location.value.name; weather.value = labels[data.weather_code] || '天气变化'; temperature.value = Math.round(data.temperature_2m) + '°C'
      windDirection.value = ['北','东北','东','东南','南','西南','西','西北'][Math.round((data.wind_direction_10m || 0) / 45) % 8] + '风'
      const speed = (data.wind_speed_10m || 0) / 3.6
      windPower.value = [0.3,1.6,3.4,5.5,8,10.8,13.9,17.2,20.8,24.5,28.5,32.7].filter(limit => speed >= limit).length + '级'
      updatedAt.value = data.time; error.value = false; return true
    } catch { if (version === generation) { error.value = true; if (!temperature.value) weather.value = '暂不可用'; } return false }
    finally { if (version === generation) loading.value = false }
  }
  async function setLocation(value) { ++locationGeneration; location.value = value; city.value = value.name; temperature.value = ''; weather.value = '加载中…'; windDirection.value = ''; windPower.value = ''; localStorage.setItem('alec-weather-location', JSON.stringify(value)); return fetchWeather() }
  async function locate() {
    const version = ++locationGeneration
    let position = DEFAULT_LOCATION
    try {
      const response = await fetch('/api/home-weather/location', { signal: AbortSignal.timeout(18000), cache: 'no-store' })
      const data = await response.json()
      if (response.ok && typeof data.name === 'string' && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) position = data
    } catch {}
    if (version !== locationGeneration) return false
    await setLocation(position)
    return position !== DEFAULT_LOCATION && !position.fallback
  }
  function initialize() { return initialization ||= locate() }
  return { city, weather, temperature, windDirection, windPower, error, loading, updatedAt, location, fetchWeather, setLocation, locate, initialize }
})
