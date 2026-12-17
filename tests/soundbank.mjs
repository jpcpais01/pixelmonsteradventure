import {saveKey} from '../src/save.ts'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {soundtrack} from '../scripts/soundtrack.mjs'

// These local mixes deliberately have no provider request or generation brief.
const coastalMixes=['sunspire','surf','beacon','lighthouse',
 ...[6,7,8].flatMap(id=>['call-'+id,'attack-'+id,'attack-'+id+'-1','attack-'+id+'-2'])]
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const url=process.env.GAME_URL||'http://localhost:4173'
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 page.on('request',req=>{
   if(new URL(req.url()).hostname==='api.elevenlabs.io')errors.push('Unexpected client-side API call')
 })
 await page.addInitScript(()=>{
   const original=AudioBufferSourceNode.prototype.start
   window.started=[]
   AudioBufferSourceNode.prototype.start=function(...args){
     window.started.push([this.loop,this.buffer.duration])
     return original.apply(this,args)
   }
 })
 await page.goto(url)
 await page.locator('[data-do=create]').click()
 await page.locator('.choice').waitFor()
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 const files=await page.evaluate(async()=>{
   const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('wildkin-')))
   return (await cache.keys()).map(k=>new URL(k.url).pathname).filter(path=>path.endsWith('.mp3'))
 })
 const expected=[...soundtrack.map(cue=>cue.id),...coastalMixes]
 // Strip the Vite asset hash before comparing names, so attack-6-1
 // cannot accidentally satisfy the check for attack-6.
 const cached=files.map(path=>path.split('/').at(-1).replace(/-[\w-]{8}\.mp3$/,''))
 assert.deepEqual(cached.sort(),expected.sort())
 await page.context().setOffline(true)
 const lengths=await page.evaluate(async inputs=>{
   const decoder=new OfflineAudioContext(2,1,44100)
   const lengths=[]
   for(const path of inputs){
     const bytes=await (await fetch(path)).arrayBuffer()
     const audio=await decoder.decodeAudioData(bytes)
     if(!audio.getChannelData(0).some(sample=>Math.abs(sample)>.001))throw Error('Silent '+path)
     lengths.push(audio.duration)
   }
   return lengths
 },files)
 assert.ok(lengths.every(t=>t>.08))
 console.log('Offline decode passed for',files.length,'samples.')
 const click=async name=>page.locator('[data-do='+name+']').last().click()
 const waitForLoops=n=>page.waitForFunction(total=>window.started.filter(([loop])=>loop).length>=total,n)
 await click('choose')
 await waitForLoops(2)
 await page.waitForFunction(()=>window.started.some(([loop])=>!loop))
 await click('settings')
 await click('ambience');await click('music')
 await click('ambience');await click('music')
 await waitForLoops(4)
 await click('close')
 // Resume saved scenes offline near running water, in the mountains at
 // night and in range of an encounter. This also covers a full reload.
 const move=async(x,y,time)=>{
   await page.evaluate(({x,y,time,saveKey})=>{
     const prior=JSON.parse(localStorage[saveKey])
     const save=JSON.stringify({...prior,pos:{x,y},time})
     window.onpagehide=null
     localStorage[saveKey]=save
   },{x,y,time,saveKey})
   await page.reload()
   await click('settings')
   await click('close')
 }
 await move(246,7,0)
 await waitForLoops(3)
 await move(1153,8,0)
 await waitForLoops(2)
 assert.equal(await page.locator('.location div').innerText(),'Sunspire Coast')
 await move(1540,-94,0)
 await waitForLoops(3)
 await move(-64,-343,244)
 await waitForLoops(2)
 assert.equal(await page.locator('.location div').innerText(),'Starfall Ridge')
 await move(-58,61,0)
 await waitForLoops(2)
 await click('trackQuest')
 await page.locator('.battle').waitFor()
 await waitForLoops(3)
 await page.locator('.result').waitFor({timeout:65000})
 await waitForLoops(4)
 assert.deepEqual(errors,[])
 console.log('Music, river, Sunspire Coast, surf, ambience toggles, exploration, battle and return to exploration passed offline.')
}finally{await browser.close()}
