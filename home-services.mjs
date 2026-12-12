import { isIP } from 'node:net'
const validMid = mid => typeof mid === 'string' && /^[a-zA-Z0-9]{5,40}$/.test(mid)
export function configureHomeServices(app, { request = fetch } = {}) {
  const cache = new Map(), pending = new Map(), tracks = new Map()
  async function json(url, ttl = 60_000, headers = {}) {
    if (cache.get(url)?.until > Date.now()) return cache.get(url).data
    if (pending.has(url)) return pending.get(url)
    const task = (async () => {
      const response = await request(url, { headers, signal: AbortSignal.timeout(15_000) })
      if (!response.ok) throw new Error('服务暂时不可用，请稍后重试')
      const data = await response.json()
      cache.set(url, { data, until: Date.now() + ttl })
      while (cache.size > 300) cache.delete(cache.keys().next().value)
      return data
    })().finally(() => pending.delete(url))
    pending.set(url, task); return task
  }
  async function qq(route, ttl) {
    if (!process.env.QQ_API_PASSWORD) throw new Error('音乐服务尚未配置')
    const base = (process.env.QQ_API_URL || 'https://qqapi.alecapu.com').replace(/\/$/, '')
    const data = await json(base + route, ttl, { Authorization: 'Basic ' + Buffer.from(`${process.env.QQ_API_USER || 'Alec'}:${process.env.QQ_API_PASSWORD}`).toString('base64') })
    if (data.code !== 0) throw new Error('音源暂未返回结果，请稍后重试')
    return data.data
  }
  function remember(songs) {
    const result = songs.filter(s => validMid(s.mid)).map(s => ({ mid: s.mid, title: s.title || s.name || '未命名歌曲',
      artist: (s.singer || []).map(s => s.name).join(' / '), album: s.album?.name || '',
      cover: s.album?.mid ? `https://y.gtimg.cn/music/photo_new/T002R300x300M000${encodeURIComponent(s.album.mid)}.jpg` : '/img/icon/192.png',
      duration: Number(s.interval) || 0, mediaMid: s.file?.media_mid || '', songType: Number(s.type) || 0 }))
    for (const song of result) tracks.set(song.mid, song)
    while (tracks.size > 3000) tracks.delete(tracks.keys().next().value)
    return result
  }
  async function track(mid) {
    if (!validMid(mid)) throw new Error('歌曲编号无效')
    if (tracks.has(mid)) return tracks.get(mid)
    const data = await qq('/song/query_song?value=' + encodeURIComponent(mid))
    const candidates = Array.isArray(data) ? data : data.tracks || data.song_list || data.data || [data]
    const song = candidates.find?.(s => s.mid === mid)
    if (!song) throw new Error('未找到歌曲')
    return remember([song])[0]
  }
  async function audio(mid) {
    const song = await track(mid)
    const query = new URLSearchParams({ song_type: String(song.songType) })
    if (song.mediaMid) query.set('media_mid', song.mediaMid)
    const data = await qq(`/song/${mid}/url?${query}`, 180_000)
    const file = data.data?.find(s => s.purl && s.result === 0 && !s.ekey)
    if (!file) throw new Error('当前音源账号没有这首歌的播放权限，请换一首')
    const cdn = await qq('/song/get_cdn_dispatch', 1_800_000)
    const base = cdn.sip?.find(s => s.startsWith('https://'))
    if (!base || file.purl.startsWith('//') || /^[a-z]+:/i.test(file.purl)) throw new Error('音源地址无效')
    const url = new URL(file.purl, base)
    if (url.protocol !== 'https:' || !/(^|\.)(qq\.com|qqmusic\.qq\.com)$/.test(url.hostname)) throw new Error('音源地址无效')
    return url.href
  }
  const route = handler => async (req, res) => {
    try { await handler(req, res) } catch (error) { res.status(502).json({ error: error.message }) }
  }
  app.get('/api/home-music/search', route(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 100)
    if (!q) return res.json({ songs: [] })
    try {
      const data = await qq('/search/search_by_type?' + new URLSearchParams({ keyword: q, search_type: '0', num: '20', page: '1', highlight: 'false' }))
      res.json({ songs: remember(data.song || []) })
    } catch {
      // QQ occasionally changes its full-search response schema; quick search
      // remains a supported endpoint of the same QQMusicApi instance.
      const quick = await qq('/search/quick_search?keyword=' + encodeURIComponent(q))
      const songs = await Promise.all((quick.song?.itemlist || []).filter(s => validMid(s.mid)).slice(0, 8).map(async s => {
        try { return await track(s.mid) } catch { return { mid: s.mid, title: s.name, artist: s.singer || '', cover: '/img/icon/192.png', duration: 0 } }
      }))
      res.json({ songs })
    }
  }))
  app.get('/api/home-music/playlist/:id', route(async (req, res) => {
    if (!/^\d{1,20}$/.test(req.params.id)) return res.status(400).json({ error: '请输入有效的 QQ 歌单编号' })
    const page = Math.max(1, Math.min(5, Number(req.query.page) || 1))
    const data = await qq(`/songlist/${req.params.id}/detail?num=100&page=${page}`, 300_000)
    res.json({ title: data.info?.title || 'QQ 音乐歌单', songs: remember(data.songs || []), total: data.total, nextPage: data.hasmore ? page + 1 : -1 })
  }))
  app.get('/api/home-music/audio/:mid', route(async (req, res) => res.set('Cache-Control', 'no-store').json({ url: await audio(req.params.mid) })))
  app.get('/api/home-music/stream/:mid', route(async (req, res) => res.set('Cache-Control', 'no-store').redirect(302, await audio(req.params.mid))))
  app.get('/api/home-music/lyric/:mid', route(async (req, res) => {
    if (!validMid(req.params.mid)) return res.status(400).send('')
    const data = await qq(`/song/${req.params.mid}/lyric`, 1_800_000)
    res.type('text/plain').send(data.lyric || '')
  }))
  app.get('/api/home-weather/cities', route(async (req, res) => {
    const name = String(req.query.q || '').trim().slice(0, 60)
    if (name.length < 2) return res.json({ cities: [] })
    const data = await json('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name, count: '6', language: 'zh', format: 'json' }), 86_400_000)
    res.json({ cities: (data.results || []).map(c => ({ name: c.name, region: [c.admin1, c.country].filter(Boolean).join(' · '), latitude: c.latitude, longitude: c.longitude })) })
  }))
  app.get('/api/home-weather/location', route(async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const fallback = { name: '郑州', latitude: 34.75778, longitude: 113.64861, fallback: true }
    const ip = String(req.ip || '').replace(/^::ffff:/, '')
    if (!isIP(ip) || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) || /^(::1$|f[cd]|fe[89ab])/i.test(ip)) return res.json(fallback)
    try {
      let data
      try { data = await json('https://ipwho.is/' + encodeURIComponent(ip) + '?lang=zh-CN', 3_600_000) }
      catch { data = await json('https://ipapi.co/' + encodeURIComponent(ip) + '/json/', 3_600_000) }
      if (data.success === false || data.error || !Number.isFinite(data.latitude) || !Number.isFinite(data.longitude)) return res.json(fallback)
      let name = data.city || data.region || ''
      if (!/\p{Script=Han}/u.test(name)) {
        const coords = new URLSearchParams({ latitude: data.latitude, longitude: data.longitude, localityLanguage: 'zh' })
        try {
          const place = await json('https://api.bigdatacloud.net/data/reverse-geocode-client?' + coords, 86_400_000)
          name = place.city || place.locality || place.principalSubdivision
        } catch { name = data.region }
      }
      name = /\p{Script=Han}/u.test(name) ? name.replace(/市$/, '') : '当前位置'
      res.json({ name: name.slice(0, 60), latitude: data.latitude, longitude: data.longitude, fallback: false })
    } catch { res.json(fallback) }
  }))
  app.get('/api/home-weather/current', route(async (req, res) => {
    const lat = Number(req.query.lat ?? 34.75778), lon = Number(req.query.lon ?? 113.64861)
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return res.status(400).json({ error: '天气位置无效' })
    const data = await json('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: lat.toFixed(2), longitude: lon.toFixed(2), current: 'temperature_2m,weather_code,wind_speed_10m,wind_direction_10m', timezone: 'auto' }), 1_200_000)
    if (!data.current || !Number.isFinite(data.current.temperature_2m)) throw new Error('暂未获得天气数据')
    res.json({ ...data.current, source: 'Open-Meteo' })
  }))
}
