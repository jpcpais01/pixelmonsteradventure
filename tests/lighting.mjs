import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.evaluate(async()=>{
    await import('/src/styles.css')
    const {Game,places,saveKey}=await import('/src/game.ts')
    const {makeMon,stats}=await import('/src/combat.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {version}=await import('/package.json')
    document.querySelector('#version').textContent='v'+version
    const g=new Game()
    g.save.character={name:'Willow',job:1,skin:0,style:2,hair:4}
    g.save.created=true;g.save.xp=3380;g.save.quests={index:8,progress:0}
    g.save.party=[makeMon(1,5),makeMon(2,5)]
    g.save.gear={items:Array.from({length:8},(_,slot)=>({slot,tier:2,rank:1})),equipped:[0,1,2,3,4,5,6,7]}
    const r=new Renderer(g),ui=new UI(g,r)
    if(!r.scene)throw Error('Missing terrain renderer')
    const {gl,lighting}=r.scene
    let cover=0,clear=0
    for(let x=-280;x<185;x+=5)for(let y=-53;y<133;y+=5){
      const occ=lighting.shade(x,y,0)
      if(occ>.85)cover++
      else if(occ===0)clear++
    }
    window.frame=(hour,low=false)=>{
      Object.assign(g.hero,{x:-62,y:28,angle:1.04})
      Object.assign(g.pet,{x:-10,y:46,angle:1.2})
      g.save.time=((hour+15)%24)*24;g.save.low=low;g.time+=.27
      r.camera(1);r.paint(.04);ui.draw()
      // Sample the opaque world behind the actor/UI layer. Force both
      // shader recompilation errors and stale stationary views to surface.
      const size=gl.drawingBufferWidth*gl.drawingBufferHeight
      const rgba=new Uint8Array(size*4)
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      let total=0,blue=0,gold=0
      for(let i=0;i<rgba.length;i+=4){
        const r=rgba[i],g=rgba[i+1],b=rgba[i+2]
        total+=.3*r+.6*g+.1*b
        if(b>r*1.35&&b>g)blue++
        if(r>160&&g>78&&r>b*1.8)gold++
      }
      return {mean:total/size,blue:blue/size,gold:gold/size,cover,clear,gl:gl.getError(),icon:document.querySelector('.location i').dataset.pic}
    }
    window.restCycle=()=>{
      const stops=places.filter(p=>p.panel==='inn')
      const start=g.time,coins=g.save.coins
      g.save.time=7 // 9:17 AM, halfway through the minute
      g.party[0].hp=1;g.party[1].hp=0
      const scene=g.sound.scene.bind(g.sound)
      let night
      g.sound.scene=(...args)=>{night=args[1];scene(...args)}
      return stops.map((place,i)=>{
        Object.assign(g.hero,{x:place.x,y:place.y})
        g.interact()
        const before=g.save.time
        const button=document.querySelector('[data-do=rest]')
        if(!button||!button.textContent.includes('6 hours'))throw Error(place.name)
        const preview=document.querySelector('#overlay .panel b').textContent
        night=undefined
        button.click()
        const saved=JSON.parse(localStorage[saveKey])
        const wake=document.querySelector('.location time').textContent
        if(g.pane||g.time!==start||saved.time!==before+144||saved.coins!==coins||
           saved.party.some(m=>m.hp!==stats(m).hp)||wake!==preview||
           night!==(i%4===1||i%4===2)||night!==document.querySelector('#hud').classList.contains('night'))
          throw Error('Rest failed at '+place.name+' '+JSON.stringify({before,wake,preview,night}))
        return wake
      })
    }
    window.degraded=()=>{r.fallback();r.resize();r.paint(.016);ui.draw()}
    await document.fonts.ready
  })
  const results={}
  for(const [name,hour,low] of [['Day',10],['Evening',18],['Night',23],['Low',23,true],['Morning',8]]){
    const sample=await page.evaluate(([h,low])=>window.frame(h,low),[hour,low])
    assert.equal(sample.gl,0)
    assert.equal(sample.icon,hour>=18?'moon':'sun')
    results[name]=sample
    if(shots)await page.screenshot({path:shots+'/'+name+'.png'})
  }
  console.log(results)
  assert.ok(results.Day.cover>70&&results.Day.clear>300)
  for(const night of [results.Night,results.Low]){
    assert.ok(night.mean>20&&night.mean<results.Day.mean*.62)
    assert.ok(night.blue>.4&&night.gold>.003)
  }
  assert.ok(results.Morning.mean>results.Night.mean*1.45)
  const times=await page.evaluate(()=>window.restCycle())
  assert.deepEqual(times.slice(0,4),['3:17 PM','9:17 PM','3:17 AM','9:17 AM'])
  console.log('Rest verified at',times.length,'locations',times)
  await page.evaluate(()=>window.degraded())
  if(shots)await page.screenshot({path:shots+'/Fallback.png'})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
