import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { once } from 'node:events'
import { configureHomeServices } from '../home-services.mjs'
process.env.QQ_API_PASSWORD = 'test-server-only-password'
async function harness(request) {
 const app=express(); configureHomeServices(app,{request}); const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 return {base:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)})}
}
const response=data=>({ok:true,json:async()=>data})
test('QQ full-search failure falls back to the same API and preserves song metadata',async()=>{
 const calls=[];const h=await harness(async(url,options)=>{
  calls.push(url);assert.match(options.headers.Authorization,/^Basic /)
  if(url.includes('search_by_type'))return {ok:false}
  if(url.includes('quick_search'))return response({code:0,data:{song:{itemlist:[{mid:'001234abc',name:'歌曲',singer:'歌手'}]}}})
  return response({code:0,data:{tracks:[{mid:'001234abc',title:'歌曲',singer:[{name:'歌手'}],album:{mid:'album123'},interval:180}]}})
 });
 try{const r=await fetch(h.base+'/api/home-music/search?q=test');const data=await r.json();assert.equal(r.status,200);assert.equal(data.songs[0].artist,'歌手');assert.equal(data.songs[0].duration,180);assert.equal(JSON.stringify(data).includes(process.env.QQ_API_PASSWORD),false);await fetch(h.base+'/api/home-music/search?q=test');assert.equal(calls.filter(u=>u.includes('quick_search')).length,1)}finally{await h.close()}
})
test('Weather coordinates are validated and matching locations share cached requests',async()=>{
 let calls=0;const h=await harness(async()=>{calls++;return response({current:{temperature_2m:12,weather_code:0}})});
 try{assert.equal((await fetch(h.base+'/api/home-weather/current?lat=invalid')).status,400);assert.equal((await fetch(h.base+'/api/home-weather/current?lat=91')).status,400);assert.equal((await fetch(h.base+'/api/home-music/playlist/not-a-number')).status,400);assert.equal(calls,0);const r=await fetch(h.base+'/api/home-weather/current');assert.equal((await r.json()).source,'Open-Meteo');await fetch(h.base+'/api/home-weather/current');assert.equal(calls,1)}finally{await h.close()}
})
test('Audio redirects reject unexpected hosts and unsupported tracks',async()=>{
 const h=await harness(async(url)=>{
  if(url.includes('query_song'))return response({code:0,data:{tracks:[{mid:'001234abc',title:'歌曲',singer:[]}]}})
  if(url.includes('/url?'))return response({code:0,data:{data:[{purl:'https://attacker.example/audio.mp3',result:0}]}})
  return response({code:0,data:{sip:['https://isure.stream.qqmusic.qq.com/']}})
 });
 try{const r=await fetch(h.base+'/api/home-music/stream/001234abc',{redirect:'manual'});assert.equal(r.status,502);assert.equal(r.headers.has('location'),false)}finally{await h.close()}
})

test('IP location uses client IP, never server IP, and falls back to Zhengzhou',async()=>{
 let requested='';const app=express();app.set('trust proxy','loopback');configureHomeServices(app,{request:async(url)=>{requested=url;return response({success:true,city:'Shanghai',latitude:31.23,longitude:121.47})}});
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 try{let r=await fetch(base+'/api/home-weather/location');assert.equal((await r.json()).name,'郑州');assert.equal(requested,'');r=await fetch(base+'/api/home-weather/location',{headers:{'X-Forwarded-For':'8.8.8.8'}});assert.equal((await r.json()).name,'Shanghai');assert.equal(requested,'https://ipwho.is/8.8.8.8');assert.equal(r.headers.get('cache-control'),'no-store')}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})
