import {chromium} from 'playwright'
import {xiaomi17} from './xiaomi17.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const url=process.env.GAME_URL||'http://localhost:4173'
try{
  for(const [kind,config] of [['Desktop',{viewport:{width:1440,height:900}}],['Xiaomi',xiaomi17]]){
    const page=await browser.newPage(config)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(url)
    await page.locator('#launch.ready').waitFor()
    await page.locator('#login').waitFor()
    assert.equal(await page.locator('#terrain,.creation').count(),0)
    const worker=page.workers().find(w=>w.url().includes('valeWorker'))
    assert.ok(worker)
    // Count actual draws on the transferred canvas during a simulated
    // synchronous terrain build. No per-frame messages to the UI thread.
    await worker.evaluate(()=>{
      const draw=OffscreenCanvasRenderingContext2D.prototype.drawImage
      self.times=[]
      OffscreenCanvasRenderingContext2D.prototype.drawImage=function(...args){
        if(args.length===3&&args[1]===0&&args[2]===0)self.times.push(performance.timeOrigin+performance.now())
        return draw.apply(this,args)
      }
    })
    await page.waitForTimeout(650)
    const [a,b]=await page.evaluate(()=>{
      const t=performance.now()
      while(performance.now()-t<1100){}
      return [t+performance.timeOrigin,performance.now()+performance.timeOrigin]
    })
    const times=await worker.evaluate(()=>self.times)
    const frames=times.filter((t,i)=>t>a&&t<b&&(!i||t-times[i-1]>3))
    assert.ok(frames.length>4,'Animation stopped during loading')
    console.log(kind,frames.length,'distinct frame draws during 1.1s main thread stall')
    if(process.env.SHOTS){
      mkdirSync(process.env.SHOTS+'/'+kind,{recursive:true})
      await page.screenshot({path:process.env.SHOTS+'/'+kind+'/Title.png'})
    }
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#terrain,.creation').count(),0)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
