import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import APlayer from 'aplayer'

const DEFAULT_PLAYLIST = '4756780495'
const readSaved = () => { try { return JSON.parse(localStorage.getItem('alec-home-playlist')) } catch { return null } }
export const useMusicStore = defineStore('music', () => {
  const ap = shallowRef(null), isPlaying = ref(false), currentTitle = ref('未播放音乐'), hasError = ref(false)
  const volume = ref(0.1), wantAutoplay = ref(false), busy = ref(false), errorMessage = ref('')
  const playlistTitle = ref('默认歌单'), songs = ref([])
  let lyricsTimer, playlistVersion = 0
  async function request(route) {
    const response = await fetch('/api/home-music/' + route, { signal: AbortSignal.timeout(25000) })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || '音乐服务暂不可用')
    return data
  }
  function title() {
    const song = songs.value[ap.value?.list.index || 0]
    currentTitle.value = song ? song.title + ' - ' + song.artist : '未播放音乐'
  }
  function applySongs(list, name, play = false) {
    if (!ap.value) throw new Error('播放器正在初始化，请稍后重试')
    if (!list.length) throw new Error('歌单为空或暂时无法读取')
    const clean = list.filter(s => /^[a-zA-Z0-9]{5,40}$/.test(s.mid)).slice(0, 200)
    if (!clean.length) throw new Error('文件中没有可用的 QQ 音乐歌曲编号')
    ap.value.pause(); songs.value = clean; playlistTitle.value = name
    ap.value.list.clear()
    ap.value.list.add(clean.map(s => ({ name: s.title || '未命名歌曲', artist: s.artist || '未知歌手',
      url: '/api/home-music/stream/' + s.mid, cover: /^https:\/\/[^/]*gtimg\.cn\//.test(s.cover || '') ? s.cover : '/img/icon/192.png',
      lrc: '/api/home-music/lyric/' + s.mid })))
    ap.value.list.switch(0); hasError.value = false; errorMessage.value = ''; title()
    if (play) ap.value.play()
  }
  async function loadPlaylist(id = DEFAULT_PLAYLIST, { play = false, save = true } = {}) {
    if (!/^\d{1,20}$/.test(String(id))) throw new Error('请输入 QQ 歌单链接或数字编号')
    const version = ++playlistVersion; busy.value = true; errorMessage.value = ''
    try {
      let page = 1, list = [], name = 'QQ 音乐歌单'
      do {
        const data = await request('playlist/' + id + '?page=' + page)
        if (version !== playlistVersion) return
        list.push(...data.songs); name = data.title; page = data.nextPage
      } while (page > 0 && list.length < 200)
      applySongs(list, name, play)
      if (save) localStorage.setItem('alec-home-playlist', JSON.stringify({ id: String(id) }))
    } catch (error) { if (version === playlistVersion) errorMessage.value = error.message; throw error }
    finally { if (version === playlistVersion) busy.value = false }
  }
  async function initPlayer(container) {
    if (ap.value) return ap.value
    const player = new APlayer({ container, order: 'list', autoplay: false, preload: 'none', listMaxHeight: '210px', volume: volume.value, mutex: true, lrcType: 3, audio: [] })
    ap.value = player; window.ap = player
    player.on('play', () => { isPlaying.value = true; title() })
    player.on('pause', () => { isPlaying.value = false })
    player.on('listswitch', title)
    player.on('error', () => { errorMessage.value = '这首歌暂不可用，请尝试其他歌曲'; isPlaying.value = false })
    lyricsTimer = setInterval(() => {
      const box = document.getElementById('lrc')
      if (box) box.textContent = document.querySelector('.aplayer-lrc-current')?.textContent || currentTitle.value
    }, 500)
    try {
      const saved = readSaved()
      if (Array.isArray(saved?.songs)) applySongs(saved.songs, saved.title || '我的歌单')
      else await loadPlaylist(saved?.id || DEFAULT_PLAYLIST, { save: false })
      if (wantAutoplay.value) player.play()
    } catch (error) { hasError.value = true; errorMessage.value = error.message }
    return player
  }
  async function playSong(song, append = false) {
    if (!ap.value) throw new Error('播放器正在初始化')
    ++playlistVersion; busy.value = false
    if (append) {
      if (songs.value.length >= 200) throw new Error('队列最多 200 首歌曲')
      songs.value.push(song)
      ap.value.list.add({ name: song.title, artist: song.artist, url: '/api/home-music/stream/' + song.mid, cover: song.cover, lrc: '/api/home-music/lyric/' + song.mid })
    } else {
      const index = songs.value.findIndex(s => s.mid === song.mid)
      if (index >= 0) { ap.value.list.switch(index); ap.value.play() }
      else {
        // Selecting a search result must still work when the existing list is full.
        if (songs.value.length >= 200) { ap.value.list.remove(songs.value.length - 1); songs.value.pop() }
        await playSong(song, true); ap.value.list.switch(songs.value.length - 1); ap.value.play()
      }
    }
  }
  function importSongs(list, name) {
    ++playlistVersion; busy.value = false; applySongs(list, name, true)
    localStorage.setItem('alec-home-playlist', JSON.stringify({ songs: songs.value, title: name }))
  }
  function markAutoplay() { wantAutoplay.value = true }
  function toggle() { ap.value?.toggle() }
  function next() { ap.value?.skipForward(); ap.value?.play() }
  function prev() { ap.value?.skipBack(); ap.value?.play() }
  function setVolume(v) { volume.value = v; ap.value?.volume(v, true) }
  function destroy() { clearInterval(lyricsTimer); ap.value?.destroy(); ap.value = null }
  return { ap, isPlaying, currentTitle, hasError, volume, wantAutoplay, busy, errorMessage, playlistTitle, songs,
    initPlayer, loadPlaylist, playSong, importSongs, request, markAutoplay, toggle, next, prev, setVolume, destroy }
})
