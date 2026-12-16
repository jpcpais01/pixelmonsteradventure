import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const url=process.env.GAME_URL||'http://localhost:4173'
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.setDefaultTimeout(45000)
  // Test a browser which accepts fullscreen but declines orientation lock.
  await page.addInitScript(()=>{
    window.attempts=[]
    Object.defineProperty(document,'fullscreenEnabled',{value:true})
    let target=null
    Object.defineProperty(document,'fullscreenElement',{get:()=>target})
    Element.prototype.requestFullscreen=async function(){
      attempts.push(['fullscreen',navigator.userActivation.isActive])
      target=this
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    document.exitFullscreen=async()=>{
      target=null
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    screen.orientation.lock=async value=>{attempts.push([value]);throw Error('unavailable')}
  })
  const tap=action=>page.locator('[data-do="'+action+'"]').last().tap()
  const capture=async name=>{
    if(!shots)return
    await page.waitForTimeout(300)
    await page.screenshot({path:shots+'/'+name+'.png'})
  }
  const check=async name=>{
    const metrics=await page.evaluate(()=>{
      const view=document.querySelector('#world'),box=view.getBoundingClientRect()
      const panel=document.querySelector('#overlay.show> :first-child')
      const rect=panel?.getBoundingClientRect()
      return {landscape:view.offsetWidth>view.offsetHeight,overflow:panel?panel.scrollWidth-panel.clientWidth:0,
        onscreen:!rect||rect.top>=-1&&rect.left>=-1&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,
        fills:Math.abs(box.width-innerWidth)<2&&Math.abs(box.height-innerHeight)<2}
    })
    assert.ok(metrics.landscape&&metrics.fills&&metrics.onscreen&&metrics.overflow<=1,name+JSON.stringify(metrics))
    await capture(name)
  }
  await page.goto(url)
  await page.locator('[data-do=create]').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await check('turned-creation')
  await tap('create')
  await page.locator('.choice').waitFor()
  assert.deepEqual(await page.evaluate(()=>window.attempts),[['fullscreen',true],['landscape']])
  await tap('select2');await tap('choose')
  await check('turned-explore')
  // Move right in game coordinates by dragging down the physical screen.
  await page.mouse.move(190,410);await page.mouse.down();await page.mouse.move(190,464)
  assert.ok(await page.locator('#stick span').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41>20))
  await page.mouse.up()
  await tap('map')
  await check('turned-map')
  // Hit a point on the east bridge. Local x increases towards screen bottom.
  const box=await page.locator('.atlas canvas').boundingBox()
  await page.touchscreen.tap(box.x+box.width*.496,box.y+box.height*1370/2900)
  await page.waitForFunction(()=>JSON.parse(localStorage['wildkin/1']).pos.x>50)
  await tap('settings')
  await tap('fullscreen')
  assert.equal(await page.locator('[data-do=fullscreen]').textContent(),'Fullscreen')
  await tap('close')
  assert.equal(await page.evaluate(()=>attempts.length),2)
  for(const [width,height] of [[844,390],[568,320],[1024,768]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>!document.body.classList.contains('turned')&&document.querySelector('#world').offsetWidth===innerWidth)
    await check('roaming-'+width)
    for(const action of ['journal','settings','map']){
      await tap(action)
      await check(action+'-'+width)
      await page.locator('#overlay .close').tap()
    }
  }
  assert.deepEqual(errors,[])
  console.log('Fullscreen gesture, fallback rotation, drag, map, exit and landscape layouts passed')
}finally{await browser.close()}
