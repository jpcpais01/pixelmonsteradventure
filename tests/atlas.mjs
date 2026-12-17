import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {UI}=await import('/src/ui.ts')
    const {measureDisplay}=await import('/src/display.ts')
    const {makeMon}=await import('/src/combat.ts')
    const g=new Game()
    Object.assign(g.save,{created:true,party:[makeMon(0),makeMon(3),makeMon(9)]})
    measureDisplay()
    document.querySelector('#launch').remove()
    const ui=new UI(g,{screen:a=>a,scale:1})
    window.visit=[]
    window.stops=[]
    g.travel=place=>stops.push(place.panel)
    g.go=point=>visit.push(point)
    window.layout=()=>{measureDisplay();g.paneTo('map')}
    layout()
    await document.fonts.ready
    ui.draw()
  })
  const tap=key=>page.locator('[data-map="'+key+'"]').tap()
  const map=page.locator('.atlas canvas')
  const shot=async label=>{if(shots)await page.screenshot({path:shots+'/'+label+'.png'})}
  const overflows=[]
  for(const [width,height] of [[568,320],[844,390],[1280,720],[1440,900],[390,844]]){
    await page.setViewportSize({width,height})
    const overflow=await page.evaluate(()=>{
      layout()
      const boxes=['.atlasPanel','.legend'].map(s=>document.querySelector(s))
      return Math.max(...boxes.flatMap(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]))
    })
    if(overflow>2)overflows.push([width,height,overflow])
    await shot('Map-'+width)
    await tap('town')
    await page.waitForFunction(()=>document.querySelector('.mapZoom output').textContent==='5×')
    await shot('Town-'+width)
    await tap('fit')
  }
  console.log({overflows})
  const turned=await map.boundingBox()
  await page.touchscreen.tap(turned.x+turned.width*.25,turned.y+turned.height*.25)
  const point=await page.evaluate(()=>visit[0])
  assert.ok(Math.abs(point.x-(-2080+3980*.25))<20&&Math.abs(point.y-(-1296+3552*.75))<20)
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(()=>layout())
  await tap('in');await tap('in')
  await page.waitForFunction(()=>document.querySelector('.mapZoom output').textContent==='2.6×')
  const b=await map.boundingBox(),x=b.x+b.width*.5,y=b.y+b.height*.5
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+55,y+25,{steps:5});await page.mouse.up()
  assert.equal(await page.evaluate(()=>visit.length),1)
  await page.mouse.wheel(0,-400)
  await page.waitForFunction(()=>parseFloat(document.querySelector('.mapZoom output').textContent)>3)
  await tap('fit')
  const cdp=await page.context().newCDPSession(page)
  const pinch=(type,offset)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:offset?[{x:x-offset,y,id:0},{x:x+offset,y,id:1}]:[]})
  await pinch('touchStart',40)
  await pinch('touchMove',80)
  await pinch('touchEnd',0)
  await page.waitForFunction(()=>parseFloat(document.querySelector('.mapZoom output').textContent)>1.75)
  assert.equal(await page.evaluate(()=>visit.length),1)
  await tap('locate');await tap('quest');await tap('survey');await tap('wild')
  assert.equal(await page.locator('[data-map=wild]').getAttribute('aria-pressed'),'true')
  await shot('Quest')
  await tap('town')
  const destinations=await page.evaluate(async()=>(await import('/src/town.ts')).storefronts)
  for(const shop of destinations)await page.touchscreen.tap(x+(shop.x+175)*5*b.width/3980,y+shop.y*5*b.height/3552)
  assert.deepEqual(await page.evaluate(()=>stops),destinations.map(p=>p.panel))
  await page.touchscreen.tap(x,y)
  const last=await page.evaluate(()=>visit.at(-1))
  assert.ok(Math.abs(last.x+175)<8&&Math.abs(last.y)<8)
  assert.deepEqual(errors,[])
  assert.deepEqual(overflows,[])
  console.log('Zoom, pan, touch, filters, town focus and rotated travel passed.')
}finally{await browser.close()}
