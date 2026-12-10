import { chromium, expect } from '@playwright/test';
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:11442';
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(base);await page.getByRole('button',{name:'进入主页',exact:true}).click();
 await expect(page.locator('#switchmore')).toBeVisible({timeout:30000});await page.locator('#switchmore').click();await page.locator('#openMusic').click();
 await expect(page.locator('.music-library')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.ap?.list?.audios?.length||0),{timeout:45000}).toBeGreaterThan(0);
 console.log('Default QQ playlist loaded');
 await expect(page.locator('#tem_text')).toContainText('°C',{timeout:30000});
 await page.getByRole('textbox',{name:'天气城市',exact:true}).fill('郑州');await page.locator('.weather-settings form button').click();
 await page.locator('.weather-cities button').first().click();await expect(page.locator('#city_text')).toHaveText('郑州');await expect(page.locator('#tem_text')).toContainText('°C',{timeout:30000});
 await page.getByRole('searchbox',{name:'搜索歌曲或歌手',exact:true}).fill('成都');await page.locator('.music-library > .library-search button').click();
 await expect(page.locator('.music-results article').first()).toBeVisible({timeout:45000});
 const search=await (await page.request.get(base+'/api/home-music/search?q='+encodeURIComponent('成都'))).json();
 await page.locator('.music-results article').first().getByRole('button',{name:/^播放 /}).click();
 await expect.poll(()=>page.evaluate(()=>window.ap?.list?.audios?.[window.ap.list.index]?.name),{timeout:15000}).toBe(search.songs[0].title);
 await expect.poll(()=>page.evaluate(()=>window.ap?.audio.currentTime>0&&!window.ap.audio.paused),{timeout:45000}).toBe(true);
 await page.locator('.library-transport').getByRole('button',{name:'暂停',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.ap.audio.paused)).toBe(true);await page.locator('.library-transport').getByRole('button',{name:'播放',exact:true}).click();
 console.log('Actual search and QQ CDN audio playback verified');
 await page.screenshot({path:'test-results/music-weather-desktop.png'});
 const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'导出歌单',exact:true}).click();const download=await downloadEvent;expect(download.suggestedFilename()).toBe('alec-playlist.json');
 await page.locator('.library-actions input[type=file]').setInputFiles({name:'test-playlist.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({title:'测试歌单',songs:search.songs.slice(0,1)}))});
 await expect(page.locator('.playlist-heading strong')).toHaveText('测试歌单');await expect.poll(()=>page.evaluate(()=>window.ap.list.audios.length)).toBe(1);
 await page.reload();await page.getByRole('button',{name:'进入主页',exact:true}).click();await expect(page.locator('#switchmore')).toBeVisible({timeout:30000});await page.locator('#switchmore').click();await page.locator('#openMusic').click();
 await expect(page.locator('.playlist-heading strong')).toHaveText('测试歌单',{timeout:30000});await expect(page.locator('#city_text')).toHaveText('郑州');
 await page.getByRole('button',{name:'恢复默认歌单',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.ap.list.audios.length),{timeout:30000}).toBeGreaterThan(1);
 for(const width of [390,320]){await page.setViewportSize({width,height:844});await page.waitForTimeout(200);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);const bounds=await page.locator('.box-wrapper').boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);await page.screenshot({path:'test-results/music-weather-'+width+'.png'});}
 expect(errors).toEqual([]);console.log('Playlist import/export, default restore, persistence, city selection and 390/320px layout verified');
}finally{await browser.close();}
