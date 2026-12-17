import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {flatSprite,strideLength}=await import('/src/sprites.ts')
    const {rasterPose}=await import('/src/actors/software.ts')
    const sheet=document.createElement('canvas'),p=sheet.getContext('2d')
    sheet.width=1440;sheet.height=6*146
    p.imageSmoothingEnabled=false
    p.fillStyle='#153040';p.fillRect(0,0,sheet.width,sheet.height)
    const reference=document.createElement('canvas'),probe=reference.getContext('2d',{willReadFrequently:true})
    reference.width=reference.height=224
    let frames=0,worst=999,minPixels=Infinity
    const problems=[]
    const pixels=new Uint32Array(224*224)
    function check(id,evo,turn,state,frame,skill=0){
      pixels.fill(0)
      const bounds=rasterPose(id,evo,turn,state,frame,skill,pixels,224,112,144)
      const {left,right,top,bottom}=bounds
      worst=Math.min(worst,left,top,223-right,223-bottom)
      let hash=0,total=0
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
        const i=y*224+x
        if(!pixels[i])continue
        hash=Math.imul(hash^i^pixels[i],16777619)>>>0
        total++
      }
      frames++
      minPixels=Math.min(minPixels,total)
      return hash
    }
    const start=performance.now()
    for(let id=16;id<=21;id++)for(const evo of [false,true]){
      if(!Number.isFinite(strideLength(id,evo)))problems.push([id,'stride'])
      const headings=new Set(),walk=new Set(),attacks=new Set()
      for(let turn=0;turn<16;turn++){
        headings.add(check(id,evo,turn,'idle',3))
        // Verify the cropped frame cache preserves true left and right
        // projections, including asymmetric accessories and highlights.
        probe.clearRect(0,0,224,224)
        flatSprite(probe,id,112,144,2,(4-turn)*Math.PI/8,3/8,'idle',evo)
        const rendered=new Uint32Array(probe.getImageData(0,0,224,224).data.buffer)
        if(rendered.some((value,i)=>value!==pixels[i]))problems.push([id,evo,turn,'projection'])
        walk.add(check(id,evo,2,'walk',turn))
        check(id,evo,turn,'hit',3)
        for(let skill=0;skill<3;skill++)check(id,evo,turn,'attack',8,skill)
      }
      for(let skill=0;skill<3;skill++)attacks.add([4,7,10].map(f=>check(id,evo,3,'attack',f,skill)).join('/'))
      if(headings.size!==16||walk.size<13||attacks.size!==3)problems.push([id,evo,headings.size,walk.size,attacks.size])
      for(let col=0;col<5;col++){
        const x=(+evo*5+col)*144+72,y=(id-16)*146+120
        flatSprite(p,id,x,y,2,[.39,1.18,1.57,3.54,5.1][col],.35,'idle',evo)
      }
    }
    return {frames,worst,minPixels,problems,msPerPose:(performance.now()-start)/frames,art:sheet.toDataURL()}
  })
  const {art,...stats}=result
  console.log(stats)
  if(process.env.ART)writeFileSync(process.env.ART,Buffer.from(art.split(',')[1],'base64'))
  assert.ok(result.minPixels>250)
  assert.ok(result.worst>0,'Clipped mesh')
  assert.deepEqual(result.problems,[])
}finally{await browser.close()}
