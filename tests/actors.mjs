import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Cast,buildModel}=await import('/src/actors/cast.ts')
    const {motion,Transition}=await import('/src/actors/rig.ts')
    const cast=new Cast(),s=cast.studio
    const canvas=document.createElement('canvas'),p=canvas.getContext('2d',{willReadFrequently:true})
    canvas.width=canvas.height=256
    const issues=[]
    let frames=0,triangles=0,bones=0
    const slots=[0,1,2,3,4,5,6,7]
    const gear={items:slots.map(slot=>({slot,tier:3,rank:3})),equipped:slots}
    const stack=new Int32Array(65536)
    const offsets=[1,-1,256,-256,255,257,-255,-257]
    function examine(i,tag,shadow=false){
      p.clearRect(0,0,256,256)
      s.draw(p,i,128,shadow?128:164,shadow?1.5:2,shadow)
      const data=new Uint32Array(p.getImageData(0,0,256,256).data.buffer)
      let hash=0,total=0
      for(let j=0;j<data.length;j++)if(data[j]){
        if(!total)stack[0]=j
        total++
        hash=Math.imul(hash^j^data[j],16777619)>>>0
        if(!shadow&&((j&255)<2||(j&255)>253||j<512||j>=65024)){
          issues.push(['clipped',tag,i]);break
        }
      }
      if(total<100)issues.push(['empty',tag,i])
      if(!shadow&&total){
        // Eight-neighbour connectivity catches floating decorations and
        // accidental gaps between bones, even during fast attacks.
        let tail=1
        data[stack[0]]=0
        for(let j=0;j<tail;j++)for(const d of offsets){
          const k=stack[j]+d
          if(data[k]){data[k]=0;stack[tail++]=k}
        }
        if(total!==tail)issues.push(['detached',tag,i,total-tail])
      }
      return hash
    }
    const forms=2*(await import('/src/combat.ts')).species.length
    for(let row=0;row<forms+9;row++){
      const id=row<forms?row>>1:row<forms+3?-1:row<forms+6?3:9,evo=!!(row%2)&&id>=0
      const c=row<forms?undefined:{job:row%3,hair:row%6,style:row%4,skin:row%5,name:'Lyra'}
      function sweep(state,skill,time,angle,count,step){
        const label=[row,state,skill,time,angle].join('/')
        const batch=Array.from({length:count},(_,i)=>cast.instance({
          id,evo,state,skill,time,angle:angle+i*step,grounded:id===-1,
          travel:row>=forms+3?{mount:1,speed:1,land:id===9,pitch:0,crouch:0,extension:0,remaining:2}:undefined,
          bank:id===-1&&state==='walk'?Math.sin(i*step):0
        },c,c?gear:undefined))
        const model=batch[0].model
        triangles=Math.max(triangles,model.count/3)
        bones=Math.max(bones,model.rig.bones.length)
        if(model.rig.bones.length<6)issues.push(['rig',label])
        s.render(batch,state==='idle')
        if(!s.joints[0].every(Number.isFinite))issues.push(['nonfinite pose',label])
        const hashes=batch.map((_,i)=>examine(i,label))
        if(state==='idle')examine(0,label,true)
        frames+=count
        if(new Set(hashes).size!==count)issues.push(['repeated heading',label])
        return hashes[0]
      }
      if(row<forms+3){
        const turns=[]
        for(let j=0;j<2;j++)turns.push(sweep('idle',0,.35,j*Math.PI/16,16,Math.PI/8))
        if(turns[0]===turns[1])issues.push(['quantized heading',row])
        const attacks=[]
        for(let skill=0;skill<(id===-1?4:3);skill++){
          attacks.push([.1,.2,.26,.31].map(time=>sweep('attack',skill,time,.32,8,Math.PI/4)).join('/'))
        }
        if(new Set(attacks).size!==attacks.length)issues.push(['shared attacks',row])
        sweep('hit',0,.06,.33,8,Math.PI/4)
      }
      const steps=Array.from({length:12},(_,i)=>sweep(row>=forms+3?'wings':'walk',0,i/12,.15,8,Math.PI/4))
      if(new Set(steps).size<10)issues.push(['frozen',row])
      if(s.gl.getError())issues.push(['GL error',row])
    }
    // Measure the actual mesh, including the toe caps, during sudden stops
    // and restarts. A local angle blend can sink a boot even with valid IK
    // poses on both sides of the transition.
    const rig=buildModel(-1,false,false,{job:0,hair:1,skin:0,style:1},gear)
    const v=rig.vertices
    let floor=Infinity
    for(let i=0;i<96;i++){
      const blend=new Transition()
      blend.dt=1/60
      for(let j=0;j<=16;j++){
        const walking=j===0||j>8
        const m=rig.update(motion(-1,false,walking?'walk':'idle',i/96+Math.max(0,j-8)/37,0),undefined,blend)
        for(let k=0;k<v.length;k+=8){
          const a=v[k+6]*16
          floor=Math.min(floor,v[k]*m[a+1]+v[k+1]*m[a+5]+v[k+2]*m[a+9]+m[a+13])
        }
      }
    }
    if(!Number.isFinite(floor)||Math.abs(floor)>.1)issues.push(['boot clearance',floor])
    // Neighbouring creatures must produce the same result regardless of
    // batch order. There should be fewer visible pixels inside the overlap.
    const demo=[0,1].map(i=>cast.instance({id:i,evo:true,state:'idle',time:.33,skill:0,angle:1.04}))
    s.render(demo)
    const before=examine(0,'solo')
    demo.forEach((v,i)=>v.site={x:i*3,y:i*7,scale:1})
    s.render(demo)
    const digest=i=>{
      p.clearRect(0,0,256,256);s.draw(p,i,128,164,2)
      const data=new Uint32Array(p.getImageData(0,0,256,256).data.buffer)
      let hash=0
      for(let j=0;j<data.length;j++)if(data[j])hash=Math.imul(hash^j^data[j],16777619)>>>0
      return hash
    }
    const overlap=digest(0)
    s.render(demo.reverse())
    if(before===overlap||digest(1)!==overlap)issues.push(['occlusion'])
    const mover={}
    const step=(state,who)=>{
      cast.batch.length=0
      cast.add({id:0,evo:false,state,time:.34,angle:.46,skill:0},who,1/60)
      s.render(cast.batch,false)
      return digest(0)
    }
    const rest=step('idle',mover),changing=step('walk',mover),steady=step('walk',{})
    if(changing===rest||changing===steady)issues.push(['transition'])
    for(let i=0;i<6;i++)step('walk',mover)
    if(step('walk',mover)!==steady)issues.push(['transition did not settle'])
    if(s.gl.getError())issues.push(['GL error in overlapping batch'])
    return {frames,triangles,bones,failures:issues.length,issues:issues.slice(0,20)}
  })
  console.log(result)
  assert.deepEqual(errors,[])
  assert.equal(result.failures,0)
}finally{await browser.close()}
