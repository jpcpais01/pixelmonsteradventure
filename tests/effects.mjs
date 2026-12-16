import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {projectile}=await import('/src/attacks.ts')
    const {impact}=await import('/src/impact.ts')
    const c=document.createElement('canvas')
    c.width=c.height=320
    const p=c.getContext('2d',{willReadFrequently:true})
    const errors=[]
    let frames=0
    function check(e,stage,draw){
      p.clearRect(0,0,320,320)
      p.globalAlpha=.9
      draw()
      if(!p.getTransform().isIdentity||Math.abs(p.globalAlpha-.9)>.001||p.globalCompositeOperation!=='source-over')
        errors.push({e,stage,error:'Leaked canvas state'})
      const pixels=new Uint32Array(p.getImageData(0,0,320,320).data.buffer)
      if(!pixels.some(n=>n>>>24))errors.push({e,stage,error:'Empty frame'})
      frames++
    }
    for(let i=0;i<16;i++)for(let k=0;k<20;k++){
      const a=i*Math.PI/8
      const e={source:{x:160,y:170},caster:{x:162,y:170},
        target:{x:160+78*Math.cos(a),y:170+78*Math.sin(a)},scale:1.15,targetScale:1.28,
        id:Math.floor(k/3),move:k%3,special:k%3>0,kind:k===19?'link':k===18?'bolt':'attack',life:.45}
      for(const t of [.18,.55,.91]){
        e.age=e.life*t
        check(e,'flight',()=>projectile(p,e))
      }
      if(e.kind==='link')continue
      e.age=.105
      for(const ground of [true,false])for(const low of [true,false])
        check(e,ground?'ground':'debris',()=>impact(p,e,ground,low))
    }
    return {frames,errors:errors.slice(0,3)}
  })
  assert.deepEqual(result.errors,[])
  console.log(result.frames,'attack and impact frames checked')
}finally{await browser.close()}
