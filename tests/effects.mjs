import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {projectile,attackFrame}=await import('/src/attacks.ts')
    const {species}=await import('/src/combat.ts')
    const n=species.length,techniques=n*3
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
    // Every creature keyframe needs a unique silhouette in each direction,
    // including the two keeper attacks that moved to the end of the atlas.
    const seen=new Set()
    for(let id=6;id<=n+1;id++)for(let move=0;move<(id<n?3:1);move++){
      for(let i=0;i<16;i++)for(let f=0;f<8;f++){
        const art=attackFrame(id,i,f,move!==0,move)
        const rgba=art.getContext('2d').getImageData(0,0,art.width,art.height)
        let hash=0
        for(const v of new Uint32Array(rgba.data.buffer))hash=Math.imul(hash^v,16777619)>>>0
        if(!hash||seen.has(hash))errors.push({id,move,i,f,error:'Blank or duplicate directional frame'})
        seen.add(hash)
        frames++
      }
    }
    for(let i=0;i<16;i++)for(let k=0;k<techniques+2;k++){
      const a=i*Math.PI/8
      const e={source:{x:160,y:170},caster:{x:162,y:170},
        target:{x:160+78*Math.cos(a),y:170+78*Math.sin(a)},scale:1.15,targetScale:1.28,
        id:k<techniques?Math.floor(k/3):k-techniques+n,move:k<techniques?k%3:0,special:k<techniques&&k%3>0,kind:k===techniques+1?'link':k===techniques?'bolt':'attack',life:.45}
      for(const t of [.18,.55,.91]){
        e.age=e.life*t
        check(e,'flight',()=>projectile(p,e))
      }
      if(k===20||k===7||k===49||k===58){
        const branch={...e,life:k===20?.18:.25,age:.08}
        check(branch,'fork',()=>projectile(p,branch))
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
