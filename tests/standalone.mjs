import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:360,height:730},isMobile:true,hasTouch:true,deviceScaleFactor:1.63333,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  // Simulate an existing standalone install, where Android keeps both bars.
  // Deny the first tap, then exercise Chromium's own fullscreen API.
  await page.addInitScript(()=>{
    const media=window.matchMedia.bind(window)
    window.matchMedia=query=>{
      const result=media(query)
      if(query.includes('display-mode: standalone'))Object.defineProperty(result,'matches',{value:true})
      return result
    }
    const request=Element.prototype.requestFullscreen
    window.attempts=[]
    Element.prototype.requestFullscreen=function(options){
      attempts.push([navigator.userActivation.isActive,options.navigationUI])
      if(attempts.length===1)return Promise.reject(new Error('initial denial'))
      return request.call(this,options)
    }
    screen.orientation.lock=async()=>{throw Error('no rotation lock')}
  })
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.evaluate(async()=>{
    await import('/src/styles.css')
    const {installDisplay}=await import('/src/display.ts')
    installDisplay()
    const {Game}=await import('/src/game.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const g=new Game()
    g.save.created=true;g.save.quests={index:0,progress:1}
    g.save.party=[makeMon(0),makeMon(3),makeMon(2)]
    const r=new Renderer(g),ui=new UI(g,r)
    window.victory=(long=false)=>{
      g.team=long?[0,1,2]:[0]
      g.battleRewards={fighterXP:50,keeperXP:100,coins:10}
      g.recruit=1;g.captureLog=['Gale recruited · Travel unlocked']
      g.result='Keeper Lv. 2\nQuest complete · The Silent Bell'
      if(long)g.result+='\nLevel up!'.repeat(12)
      g.paneTo('win')
      r.resize();r.paint(0)
    }
    window.settings=()=>g.paneTo('settings')
    victory()
    await document.fonts.ready
  })
  for(const [w,h] of [[360,730],[588,1190],[730,360],[780,360],[568,320],[854,393]]){
    await page.setViewportSize({width:w,height:h})
    for(const long of [false,true]){
      const metrics=await page.evaluate(long=>{
        victory(long)
        const panel=document.querySelector('#overlay .panel'),list=panel.querySelector('.result')
        const inside=[...panel.querySelectorAll('footer button')].every(b=>{
          const rect=b.getBoundingClientRect()
          return rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight&&
            b.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))
        })
        return [inside,panel.scrollHeight-panel.clientHeight,panel.scrollWidth-panel.clientWidth,list.scrollHeight-list.clientHeight]
      },long)
      console.log(w,h,long,metrics)
      assert.ok(metrics[0]&&metrics[1]<=1&&metrics[2]<=1&&(long||metrics[3]<=1))
      if(shots&&!long)await page.screenshot({path:shots+'/victory-'+w+'.png'})
    }
  }
  await page.evaluate(()=>settings())
  const toggle=page.locator('[data-do=fullscreen]')
  await toggle.waitFor()
  const tap=()=>page.locator('.panel h2').tap()
  await tap()
  await page.waitForTimeout(500)
  await tap()
  await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
  assert.deepEqual(await page.evaluate(()=>attempts),[[true,'hide'],[true,'hide']])
  await page.waitForFunction(()=>document.querySelector('[data-do=fullscreen]').textContent==='Exit fullscreen')
  await toggle.tap()
  await page.waitForFunction(()=>!document.fullscreenElement)
  await tap()
  assert.equal(await page.evaluate(()=>attempts.length),2)
  await toggle.tap()
  await page.waitForFunction(()=>!!document.fullscreenElement)
  assert.deepEqual(errors,[])
  console.log('Standalone retry, native fullscreen, exit and manual recovery passed')
}finally{await browser.close()}
