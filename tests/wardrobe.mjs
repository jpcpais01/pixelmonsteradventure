import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {sprite}=await import('/src/sprites.ts')
    const {portrait}=await import('/src/render.ts')
    const c=document.createElement('canvas')
    c.width=c.height=224
    const p=c.getContext('2d',{willReadFrequently:true})
    const slots=[0,1,2,3,4,5,6,7],issues=[]
    const kit=(tier,rank=0)=>({items:slots.map(slot=>({slot,tier,rank})),equipped:slots.slice()})
    function hash(){
      const pixels=new Uint32Array(p.getImageData(0,0,c.width,c.height).data.buffer)
      let n=0
      for(const px of pixels)n=Math.imul(n^px,16777619)>>>0
      return n
    }
    const headings=Array.from({length:16},(_,i)=>i*Math.PI/8)
    let poses=0,comparisons=0
    for(let job=0;job<3;job++){
      const character={job,skin:1,hair:1,style:1,name:'Lyra'}
      function draw(gear,angle,time=.2,pose='idle',skill=0){
        p.clearRect(0,0,c.width,c.height)
        sprite(p,-1,112,144,2,angle,time,pose,false,false,skill,character,gear)
        return hash()
      }
      for(const slot of slots)for(const full of [true,false]){
        const gear=kit(3)
        if(!full)gear.equipped.fill(-1)
        for(const angle of headings){
          const looks=new Set(),ranks=new Set()
          for(let i=-1;i<7;i++){
            gear.equipped[slot]=i<0?-1:slot
            gear.items[slot].tier=Math.max(0,Math.min(i,3))
            gear.items[slot].rank=Math.max(0,i-3)
            const key=draw(gear,angle)
            if(i<=3)looks.add(key)
            if(i>=3)ranks.add(key)
          }
          comparisons++
          if(looks.size!==5||looks.has(0))issues.push({job,slot,angle,full})
          if(angle===Math.PI/4&&ranks.size!==4)issues.push({job,slot,full,rank:true})
        }
      }
      for(const slot of [0,1,2,6,7]){
        const gear=kit(3),faces=new Set()
        for(let i=-1;i<4;i++){
          gear.equipped[slot]=i<0?-1:slot
          gear.items[slot].tier=Math.max(0,i)
          p.clearRect(0,0,c.width,c.height)
          p.drawImage(portrait(-1,false,character,gear),0,0)
          faces.add(hash())
        }
        if(faces.size!==5)issues.push({job,slot,portrait:true})
      }
      for(let m=0;m<4;m++){
        Object.assign(character,{skin:m,hair:m+1,style:m})
        for(const [pose,count,fps] of [['hit',8,50],['idle',16,8],['walk',16,16],['attack',16,40]]){
          const gear=kit(m,m)
          if(pose==='hit')for(const i of gear.items)i.tier=(i.slot+m)%4
          for(let f=0;f<count;f++){
            const turns=new Set(headings.map(angle=>draw(gear,angle,(f+.01)/fps,pose,m)))
            poses+=headings.length
            if(turns.size!==16||turns.has(0))issues.push({job,m,pose,f})
          }
        }
      }
    }
    return {poses,comparisons,issues:issues.slice(0,8)}
  })
  console.log(result)
  assert.deepEqual(result.issues,[])
}finally{await browser.close()}
