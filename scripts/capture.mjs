import {saveKey} from '../src/save.ts'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

// Both screenshots are taken directly from a high-density browser viewport.
const output=process.env.SHOTS||'test-results'
mkdirSync(output,{recursive:true})
const url=process.env.GAME_URL||'http://localhost:4173'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const capture=async (name,storageState)=>{
   const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2,storageState})
   page.on('pageerror',console.error)
   await page.goto(url)
   if(!storageState){
     await page.locator('[data-do=create]').click()
     await page.locator('[data-do=choose]').click()
   }
   await page.waitForSelector('#terrain')
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForFunction(()=>document.querySelector('time')?.innerText!=='9:00 AM')
   const dims=await page.evaluate(()=>Array.from(document.querySelectorAll('body>canvas')).map(c=>[c.width,c.height]))
   assert.deepEqual(dims,[[3840,2160],[3840,2160]])
   const path=join(output,name+'-4K.png')
   await page.screenshot({path,type:'png',timeout:60000})
   console.log(path,dims)
   await page.close()
 }
 await capture('Willowbrook')
 // Travel to the bridge, then resume that save in the close camera.
 const page=await browser.newPage({viewport:{width:960,height:540}})
 await page.goto(url)
 await page.locator('[data-do=create]').click()
 await page.locator('[data-do=choose]').click()
 await page.keyboard.press('m')
 await page.locator('.atlas canvas').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)))
 await page.waitForTimeout(380)
 const box=await page.locator('.atlas canvas').boundingBox()
 await page.mouse.click(box.x+box.width*(2318/3980),box.y+box.height*(1303/3552))
 await page.waitForFunction(saveKey=>JSON.parse(localStorage[saveKey]).pos.x>223,saveKey,{timeout:60000})
 await page.keyboard.press('z')
 const state=await page.context().storageState()
 const {pos,close}=JSON.parse(state.origins[0].localStorage.find(a=>a.name===saveKey).value)
 console.log('Bridge save',pos)
 assert.ok(close && Math.abs(pos.x-238)<9 && Math.abs(pos.y-7)<8)
 await page.close()
 await capture('River-Crossing',state)
} finally { await browser.close() }
