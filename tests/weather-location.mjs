import { chromium, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const live=process.env.TEST_BASE_URL;
const server=live?null:createServer(async(req,res)=>{try{const name=path.join('dist',req.url==='/'?'index.html':req.url.split('?')[0]);const bytes=await readFile(name);res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.html')?'text/html':'application/octet-stream');res.end(bytes)}catch{res.writeHead(404);res.end()}}).listen(11444,'127.0.0.1');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 for(const mode of ['allowed','denied','timeout','unsupported']){
  const context=await browser.newContext({permissions:mode==='allowed'?['geolocation']:[],geolocation:{latitude:31.23,longitude:121.47},serviceWorkers:'block'});
  if(mode==='timeout')await context.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(success,failure){failure({code:3})}}})});
  if(mode==='unsupported')await context.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{value:undefined})});
  await context.addInitScript(()=>localStorage.setItem('alec-weather-location',JSON.stringify({name:'旧城市',latitude:20,longitude:100})));
  const page=await context.newPage();let position;
  await page.route('**/api/home-weather/current?**',route=>{position=new URL(route.request().url()).searchParams;return route.fulfill({json:{temperature_2m:10,weather_code:0,wind_speed_10m:5,wind_direction_10m:30}})});
  await page.goto(live||'http://127.0.0.1:11444',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'进入主页',exact:true}).click();
  await expect(page.locator('#city_text')).toHaveText(mode==='allowed'?'当前位置':'郑州',{timeout:20000});await expect(page.locator('#tem_text')).toHaveText('10°C');
  expect(Number(position.get('lat'))).toBe(mode==='allowed'?31.23:34.75778);expect(Number(position.get('lon'))).toBe(mode==='allowed'?121.47:113.64861);
  console.log(mode,'passed');await context.close();
 }
}finally{await browser.close();server?.close();}
