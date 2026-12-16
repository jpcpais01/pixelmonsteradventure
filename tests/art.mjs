import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 await page.goto(process.env.DEV_URL || 'http://localhost:3000')
 await page.locator('.choice').waitFor()
 const result=await page.evaluate(async()=>{
  const {sprite}=await import('/src/sprites.ts')
  const {attackFrame}=await import('/src/attacks.ts')
  const {Game}=await import('/src/game.ts')
  const {route}=await import('/src/navigation.ts')
  const {dist}=await import('/src/world.ts')
  const g=new Game(),failures=[],routes=[]
  for(const w of g.wild){
   const path=route(g.world,g.hero,w)
   if(!path.length||dist(path.at(-1),w)>18)routes.push([w.group,w.x,w.y,path.at(-1)])
  }
  const sheet=document.createElement('canvas')
  sheet.width=16*180;sheet.height=21*144
  const p=sheet.getContext('2d')
  const c=document.createElement('canvas')
  c.width=200;c.height=152
  const q=c.getContext('2d',{willReadFrequently:true});q.scale(2,2);q.imageSmoothingEnabled=false
  let n=0
  function check(name,row,draw,save){
   const hashes=new Map()
   for(let i=0;i<16;i++){
    q.clearRect(0,0,100,76)
    draw(i)
    const raw=new Uint32Array(q.getImageData(0,0,200,152).data.buffer)
    let hash=0
    for(const n of raw) hash=Math.imul(hash^n,16777619)>>>0
    if(!hash||hashes.has(hash)) failures.push([name,row,i,hashes.get(hash)])
    hashes.set(hash,i)
    if(save){
      p.fillStyle=(i+row)%2?'#47586a':'#3e4f61'
      p.fillRect(i*180,row*144,180,144)
      p.drawImage(c,i*180-10,row*144)
    }
    n++
   }
  }
  for(let row=0;row<13;row++){
    for(let state of ['idle','walk','attack','hit']){
      for(let f=0;f<8;f++){
        let time=f/({idle:5,walk:14,attack:20,hit:50})[state]
        check(state+f,row,i=>sprite(q,(row-1)%6,50,62,1,i*Math.PI/8,time,state,row>6),state==='idle'&&f===0)
      }
    }
  }
  for(let id=0;id<8;id++)for(let f=0;f<8;f++)for(let special of [false,true]){
    check('projectile'+f+special,13+id,i=>q.drawImage(attackFrame(id,i,f,special),14,0),special&&f===4)
  }
  return {n,failures,routes,url:sheet.toDataURL()}
 })
 if(process.env.SHEET)writeFileSync(process.env.SHEET,Buffer.from(result.url.split(',')[1],'base64'))
 console.log('Checked '+result.n+' directional frames. Duplicate or blank frames:',result.failures.length)
 console.log('Unreachable spawns:',result.routes)
 assert.equal(result.routes.length,0)
 assert.deepEqual(result.failures.slice(0,25),[])
}finally{await browser.close()}
