import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Cast}=await import('/src/actors/cast.ts')
    const {rasterPose}=await import('/src/actors/software.ts')
    const cast=new Cast(),s=cast.studio
    const c=document.createElement('canvas'),p=c.getContext('2d',{willReadFrequently:true})
    c.width=c.height=256
    const sheet=document.createElement('canvas'),brush=sheet.getContext('2d')
    sheet.width=144*8;sheet.height=128*24
    brush.fillStyle='#37454e';brush.fillRect(0,0,sheet.width,sheet.height)
    const problems=[]
    let frames=0,bones=0,triangles=0
    const stack=new Int32Array(65536)
    const offsets=[1,-1,256,-256,255,257,-255,-257]
    function examine(data,id,i){
      let hash=0,total=0
      for(let j=0;j<data.length;j++)if(data[j]){
        if(!total)stack[0]=j
        total++
        hash=Math.imul(hash^j^data[j],16777619)>>>0
        if((j&255)<2||(j&255)>253||j<512||j>=65024){
          problems.push(['clipped',id,i]);break
        }
      }
      if(total<100)problems.push(['empty',id,i])
      let tail=1
      data[stack[0]]=0
      for(let j=0;j<tail;j++)for(const d of offsets){
        const k=stack[j]+d
        if(data[k]){data[k]=0;stack[tail++]=k}
      }
      if(total!==tail)problems.push(['detached',id,i,total-tail])
      frames++
      return hash
    }
    const pixels=new Uint32Array(65536)
    for(let row=0;row<24;row++){
      const id=row<22?row:row===22?3:9,mount=row>=22
      const styles=mount?[{}, {wings:true}]:[{}, {ascension:'Sun'}, {ascension:'Moon'}, {skin:1}, {skin:2}]
      const batch=styles.map(({ascension,skin,wings})=>cast.instance({id,evo:true,state:wings?'wings':'idle',time:.35,angle:1.04,skill:0,ascension,skin}))
      const base=batch[0].model
      for(const {model,ascension} of batch){
        bones=Math.max(bones,model.rig.bones.length)
        triangles=Math.max(triangles,model.count/3)
        if(ascension&&model.count<=base.count)problems.push(['no new geometry',id,ascension])
      }
      for(const turn of [0,1,2,3,4,5,6,7]){
        for(const actor of batch)actor.angle=Math.PI*.5-turn*Math.PI/4
        s.render(batch,false)
        const hashes=batch.map((actor,i)=>{
          p.clearRect(0,0,256,256);s.draw(p,i,128,164,2)
          if(turn===1)s.draw(brush,i,72+144*i,row*128+110,1.77)
          if(turn===5&&i>0&&i<4)s.draw(brush,i,72+144*(i+4),row*128+110,1.77)
          return examine(new Uint32Array(p.getImageData(0,0,256,256).data.buffer),id,[turn,i])
        })
        if(new Set(hashes).size!==hashes.length)problems.push(['shared model',id,turn])
      }
      const software=styles.map(({ascension,skin,wings},i)=>{
        pixels.fill(0)
        rasterPose(id,true,2,'idle',3,0,pixels,256,128,164,ascension,skin,wings)
        return examine(pixels,id,['software',i])
      })
      if(new Set(software).size!==styles.length)problems.push(['shared software model',id])
      if(mount)continue
      for(const state of ['walk','hit','attack']){
        const moves=[]
        for(const ascension of ['Sun','Moon'])for(let i=0;i<8;i++){
          moves.push(cast.instance({id,evo:true,state,time:state==='walk'?i/8:state==='hit'?.06:.21+.027*(i%3),angle:.32+i*Math.PI/4,skill:i%3,ascension,skin:i%3}))
        }
        s.render(moves,false)
        moves.forEach((v,i)=>{
          p.clearRect(0,0,256,256);s.draw(p,i,128,164,2)
          examine(new Uint32Array(p.getImageData(0,0,256,256).data.buffer),id,[state,i])
        })
      }
    }
    return {frames,bones,triangles,issues:problems.length,problems:problems.slice(0,30),gl:s.gl.getError(),art:sheet.toDataURL()}
  })
  const {art,...stats}=result
  console.log(JSON.stringify(stats))
  if(process.env.ART)writeFileSync(process.env.ART,Buffer.from(art.split(',')[1],'base64'))
  assert.equal(result.gl,0)
  assert.deepEqual(result.problems,[])
}finally{await browser.close()}
