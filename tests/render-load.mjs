import {chromium} from 'playwright'
import {xiaomi17} from './xiaomi17.mjs'
import assert from 'node:assert/strict'

// Count submitted work instead of estimating hardware FPS on a software GPU.
// This fixture also works against an older development server for comparisons.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(xiaomi17)
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  if(process.env.SINGLE)await page.addInitScript(()=>{
    const get=WebGLRenderingContext.prototype.getExtension
    WebGLRenderingContext.prototype.getExtension=function(k){return k==='WEBGL_multi_draw'?null:get.call(this,k)}
  })
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const rows=await page.evaluate(async ({single,frames})=>{
    await import('/src/styles.css')
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {random}=await import('/src/pixels.ts')
    Math.random=random(440)
    const g=new Game()
    g.save.created=true;g.save.wins=4;g.save.party=[makeMon(0,3)]
    const r=new Renderer(g),gl=r.scene.gl
    if(single&&r.scene.multi)throw Error('Failed to disable WEBGL_multi_draw')
    let calls=0,bytes=0
    for(const k of ['drawArrays','drawElements','bufferSubData']){
      const fn=gl[k]
      gl[k]=function(...args){
        if(k==='bufferSubData')bytes+=args[2].byteLength
        else calls++
        return fn.apply(this,args)
      }
    }
    if(r.scene.multi)for(const k of ['multiDrawArraysWEBGL','multiDrawElementsWEBGL']){
      const fn=r.scene.multi[k]
      r.scene.multi[k]=function(...args){calls++;return fn.apply(this,args)}
    }
    const rows=[]
    for(const [scene,x,y] of [['town',-34,64],['meadow',-278,165],['coast',1190,331],['shore',1510,81],['wood',-625,159],['bridge',217,6],['vent',-1100,1684],['crossing',450,1515]]){
      Object.assign(g.hero,{x,y,moving:true})
      g.resetPet()
      r.resize()
      for(let i=-2;i<frames;i++){
        if(i===0)calls=bytes=0
        g.time+=1/60
        for(const actor of [g.hero,g.pet]){
          actor.x+=1.75;actor.distance+=1.75
        }
        r.paint(1/60)
      }
      rows.push({scene,calls:calls/frames,bytes:bytes/frames,gl:gl.getError(),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight})
    }
    return rows
  },{single:!!process.env.SINGLE,frames:Number(process.env.FRAMES||24)})
  console.table(rows)
  console.log('Mean draw calls and dynamic bytes per frame',...['calls','bytes'].map(k=>rows.reduce((n,r)=>n+r[k],0)/rows.length))
  // Only grass streams dynamic buffers. The volcanic rock and lava use static meshes.
  assert.ok(rows.find(r=>r.scene==='meadow').bytes>0)
  assert.ok(rows.every(r=>!r.gl&&r.calls>0&&r.width===xiaomi17.screen.width*xiaomi17.deviceScaleFactor&&r.height===xiaomi17.screen.height*xiaomi17.deviceScaleFactor))
}finally{await browser.close()}
