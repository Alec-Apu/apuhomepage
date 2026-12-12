<script setup>
import { ref } from 'vue'
import { useMusicStore } from '@/stores/music'
import FullPlayer from './FullPlayer.vue'
const music = useMusicStore()
const panel = ref('')
const query = ref(''), results = ref([]), searching = ref(false), searched = ref(false), notice = ref(''), playlistInput = ref('')
let searchVersion = 0
async function search() {
  const version = ++searchVersion
  if (!query.value.trim()) return
  searching.value = true; notice.value = ''; searched.value = true
  try { const data = await music.request('search?q=' + encodeURIComponent(query.value.trim())); if (version === searchVersion) results.value = data.songs }
  catch (error) { if (version === searchVersion) { results.value = []; notice.value = error.message } }
  finally { if (version === searchVersion) searching.value = false }
}
function playlistId(value) {
  const text = value.trim()
  if (/^\d{1,20}$/.test(text)) return text
  const url = text.match(/https?:\/\/[^\s]+/)?.[0]
  if (!url) throw new Error('请填写 QQ 音乐歌单链接或歌单编号')
  const parsed = new URL(url)
  if (!/(^|\.)qq\.com$/.test(parsed.hostname)) throw new Error('请使用 QQ 音乐的完整歌单链接')
  const id = parsed.searchParams.get('id') || parsed.searchParams.get('disstid') || parsed.searchParams.get('tid') || parsed.pathname.match(/(?:playlist|taoge|songlist)\/(\d+)/)?.[1]
  if (!/^\d{1,20}$/.test(id || '')) throw new Error('链接中没有歌单编号，请复制完整歌单链接或直接填写编号')
  return id
}
async function load(value) {
  notice.value = ''
  try { await music.loadPlaylist(playlistId(value), { play: true }); notice.value = '歌单已载入，设置保存在当前浏览器' }
  catch (error) { notice.value = error.message }
}
async function play(song, append) {
  try { await music.playSong(song, append); notice.value = append ? '已加入播放队列' : '正在播放 ' + song.title }
  catch (error) { notice.value = error.message }
}
async function importFile(event) {
  const file = event.target.files?.[0]; event.target.value = ''
  if (!file) return
  try {
    if (file.size > 256 * 1024) throw new Error('歌单文件请小于 256 KB')
    const contents = (await file.text()).trim()
    if (file.name.toLowerCase().endsWith('.json')) {
      const data = JSON.parse(contents), list = Array.isArray(data) ? data : data.songs
      if (Array.isArray(list)) { music.importSongs(list, data.title || file.name.replace(/\.json$/i, '')); notice.value = '歌单文件已导入'; return }
      await load(String(data.id || data.url || ''))
    } else await load(contents)
  } catch (error) { notice.value = error.message }
}
function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ title: music.playlistTitle, songs: music.songs }, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a'); link.href = url; link.download = 'alec-playlist.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <div class="music-library" aria-label="音乐空间">
    <header><h2>音乐空间</h2><a href="https://sound.alecapu.com/" target="_blank" rel="noopener">一起听歌 ↗</a></header>
    <div class="now-playing">
      <div class="playlist-heading"><strong>{{ music.playlistTitle }}</strong><span>{{ music.songs.length }} 首</span></div>
      <FullPlayer />
      <div class="library-transport">
        <button title="上一首" @click="music.prev"><i class="fa-solid fa-backward-step"></i></button>
        <button class="play" :title="music.isPlaying ? '暂停' : '播放'" @click="music.toggle"><i class="fa-solid" :class="music.isPlaying ? 'fa-pause' : 'fa-play'"></i></button>
        <button title="下一首" @click="music.next"><i class="fa-solid fa-forward-step"></i></button>
        <label><i class="fa-solid fa-volume-high"></i><input aria-label="播放器音量" type="range" min="0" max="1" step="0.01" :value="music.volume" @input="music.setVolume(Number($event.target.value))"></label>
      </div>
    </div>
    <div class="tools">
      <button v-for="item in ['搜索音乐','管理歌单']" :key="item" :aria-expanded="panel === item" @click="panel = panel === item ? '' : item; notice = ''">
        <i class="fa-solid" :class="item === '搜索音乐' ? 'fa-magnifying-glass' : 'fa-list' "></i> {{ item }}
      </button>
    </div>
    <div v-show="panel === '搜索音乐'">
    <form class="library-search" @submit.prevent="search"><input v-model="query" type="search" placeholder="搜索歌曲或歌手" aria-label="搜索歌曲或歌手" maxlength="100"><button :disabled="searching">{{ searching ? '搜索中…' : '搜索' }}</button></form>
    <div v-if="searched" class="music-results" aria-live="polite">
      <p v-if="!results.length && !searching">没有找到歌曲，试试其他关键词。</p>
      <article v-for="song in results" :key="song.mid"><img :src="song.cover" alt="" referrerpolicy="no-referrer" loading="lazy"><button class="result-song" @click="play(song, false)"><strong>{{ song.title }}</strong><span>{{ song.artist }}</span></button><button @click="play(song, false)" :aria-label="'播放 ' + song.title">播放</button><button @click="play(song, true)" :aria-label="'添加 ' + song.title">＋</button></article>
    </div>
    </div>
    <div v-show="panel === '管理歌单'" class="playlist-import">
      <form class="library-search" @submit.prevent="load(playlistInput)"><input v-model="playlistInput" placeholder="QQ 歌单链接或编号" aria-label="QQ 歌单链接或编号" maxlength="800"><button :disabled="music.busy">{{ music.busy ? '载入中…' : '导入' }}</button></form>
      <div class="library-actions"><button @click="load('4756780495')" :disabled="music.busy">恢复默认歌单</button><label>上传歌单文件<input type="file" accept=".json,.txt" @change="importFile" hidden></label><button @click="exportFile" :disabled="!music.songs.length">导出歌单</button></div>
      <small>JSON / TXT · 最多 200 首 · 仅保存在本机</small>
    </div>
    <p v-if="notice || music.errorMessage" class="library-notice" role="status">{{ notice || music.errorMessage }}</p>
  </div>
</template>

<style scoped>
.music-library{width:100%;min-width:0;color:#fff}header{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:18px}h2{font-size:25px;margin:7px 0 0}.eyebrow{font-size:9px;letter-spacing:2px;color:#fff9}header a{font-size:12px;white-space:nowrap;color:#fff9;text-decoration:none}header a:hover{color:#fff}.now-playing,.playlist-import{border:1px solid #ffffff26;border-radius:18px;background:#ffffff09;padding:15px}.playlist-heading{display:flex;justify-content:space-between;gap:12px;font-size:12px;margin-bottom:12px}.playlist-heading strong{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.playlist-heading span{flex-shrink:0;color:#fffa}.library-search{display:flex;gap:9px;margin:15px 0}.library-search input{min-width:0;flex:1;width:0;background:#ffffff0d;border:1px solid #ffffff40;border-radius:12px;padding:11px 13px;color:white;outline-offset:3px;font:inherit;font-size:13px}.library-search input::placeholder{color:#fff8}.music-library button,.library-actions label{color:#fff;background:#ffffff16;border:1px solid #ffffff22;border-radius:10px;padding:8px 13px;font-size:12px;cursor:pointer;white-space:nowrap}.music-library button:hover,.library-actions label:hover{background:#ffffff2d}.music-library button:disabled{opacity:.45;cursor:wait}.music-results{max-height:220px;overflow-y:auto;overscroll-behavior:contain;margin-bottom:16px}.music-results article{display:flex;align-items:center;gap:9px;padding:8px 0;border-bottom:1px solid #ffffff15}.music-results img{width:37px;height:37px;object-fit:cover;border-radius:8px}.music-results .result-song{flex:1;min-width:0;border:0;background:transparent;text-align:left;padding:0}.result-song strong,.result-song span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.result-song strong{font-size:12px}.result-song span{color:#fff8;font-size:10px;margin-top:4px}.music-results p{font-size:12px;color:#fffa}.playlist-import h3{font-size:14px;margin:0}.playlist-import .library-search{margin:12px 0}.library-actions{display:flex;gap:8px;flex-wrap:wrap}.library-actions button,.library-actions label{font-size:11px;padding:7px 10px;margin:0}.playlist-import small{display:block;color:#fff8;font-size:10px;line-height:1.7;margin-top:11px}.library-notice{font-size:12px;color:#ffe4be;line-height:1.6;margin:13px 0 0}:deep(.aplayer){margin:0!important;border-radius:12px!important;background:#0000000c!important}:deep(.aplayer .aplayer-info .aplayer-controller){display:block!important}:deep(.aplayer .aplayer-list){max-height:175px!important}:deep(.aplayer .aplayer-info){height:104px!important}:deep(.aplayer .aplayer-pic){display:none!important}:deep(.aplayer .aplayer-info){margin-left:0!important}:deep(.aplayer .aplayer-time){color:#fffc!important}:deep(.aplayer .aplayer-list ol li){border-radius:9px!important}:deep(.aplayer .aplayer-lrc){margin-top:3px!important}
@media(max-width:768px){h2{font-size:21px}.music-results{max-height:200px}.now-playing,.playlist-import{padding:12px}.music-library button{padding:8px 10px}.library-search{gap:7px}.library-search input{font-size:12px}.library-actions button,.library-actions label{font-size:10px;padding:7px 8px}}
.library-transport{display:flex;align-items:center;gap:8px;margin-top:12px;flex-wrap:wrap}.library-transport label{display:flex;align-items:center;gap:7px;margin:0 0 0 auto;font-size:11px;color:#fffb}.library-transport input{width:75px;accent-color:#e1e7ff}:deep(.aplayer .aplayer-time){opacity:1!important}:deep(.aplayer .aplayer-icon svg){fill:#fff!important}:deep(.aplayer .aplayer-bar-wrap .aplayer-bar){background:#ffffff40!important}@media(max-width:390px){.library-transport{gap:6px}.library-transport button{font-size:10px;padding:7px}.library-transport label{font-size:10px}.library-transport input{width:50px}}
.music-library header h2{margin:0;font-size:23px}
.music-library header a{color:#fffd;font-size:13px}
.now-playing,.playlist-import{background:none;border:0;padding:0}
.playlist-heading{font-size:13px;color:#fffc}
.music-library :deep(.aplayer .aplayer-pic){display:block!important;width:96px;height:96px;border-radius:12px}
.music-library :deep(.aplayer.aplayer-withlrc .aplayer-info){margin-left:106px!important;background:none;border-radius:0;padding:3px 8px;height:108px!important}
.music-library :deep(.aplayer .aplayer-list ol li){height:38px;line-height:38px;font-size:13px}
.music-library :deep(.aplayer .aplayer-list){max-height:190px!important}
.music-library :deep(.aplayer .aplayer-list ol li.aplayer-list-light){background:#ffffff24!important}
.library-transport{margin:16px 0}
.library-transport button{width:40px;height:40px;padding:0;border:0;background:none;border-radius:50%;font-size:16px}
.library-transport .play,.library-transport .play:hover{background:white;color:#333646}
.tools{display:flex;gap:8px;border-top:1px solid #ffffff30;padding-top:14px}
.tools button{flex:1;font-size:13px;padding:10px}
.tools button[aria-expanded=true]{background:#ffffff38}
.tools i{margin-right:5px}
.library-transport .play i{color:#333646!important;font-size:16px}
.music-library :deep(.aplayer .aplayer-time .aplayer-icon){display:none!important}
@media(max-width:520px){.music-library :deep(.aplayer .aplayer-pic){width:60px;height:60px}.music-library :deep(.aplayer.aplayer-withlrc .aplayer-info){margin-left:64px!important}.library-transport input{width:56px}}
</style>
