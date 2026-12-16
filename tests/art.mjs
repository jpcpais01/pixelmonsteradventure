import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 await page.routeWebSocket('**/*',()=>{})
 await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
 await page.goto(process.env.DEV_URL || 'http://localhost:3000')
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
  sheet.width=16*180;sheet.height=48*144
  const p=sheet.getContext('2d')
  const c=document.createElement('canvas')
  c.width=200;c.height=152
  const q=c.getContext('2d',{willReadFrequently:true});q.scale(2,2);q.imageSmoothingEnabled=false
  let n=0
  const strides=new Map()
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
    if(name.startsWith('walk')||name.startsWith('idle')){
      const key=[name.slice(0,4),row,i].join('/')
      const frames=strides.get(key)??new Set()
      if(frames.has(hash))failures.push(['repeated pose',key,name])
      frames.add(hash)
      strides.set(key,frames)
    }
    if(save){
      p.fillStyle=(i+row)%2?'#47586a':'#3e4f61'
      p.fillRect(i*180,row*144,180,144)
      p.drawImage(c,i*180-10,row*144)
    }
    n++
   }
  }
  for(let row=0;row<19;row++){
    for(let state of ['idle','walk','attack','hit']){
      const steps=state==='hit'?8:16
      const variations=state==='attack'?(row?3:4):1
      for(let move=0;move<variations;move++)for(let f=0;f<steps;f++){
        const id=(row-1)%9
        const time=state==='idle'?(f+.5)/(id===3?18:id===4?26:id===8?16:8):(f+.1)/steps*({walk:1,attack:.4,hit:.16})[state]
        check(state+f+'-'+move,row,i=>sprite(q,id,50,62,1,i*Math.PI/8,time,state,row>9,false,move),state==='idle'&&f===0)
      }
    }
  }
  for(const job of [1,2]){
    const character={job,style:job,skin:2,hair:1,name:'Lyra'}
    for(const state of ['idle','walk','attack']){
      for(let move=0;move<(state==='attack'?4:1);move++)for(let f=0;f<16;f++){
        const t=(f+.1)/16*({idle:2,walk:1,attack:.4})[state]
        check(state+f+'-'+move,'job'+job,i=>sprite(q,-1,50,62,1,i*Math.PI/8,t,state,false,false,move,character),false)
      }
    }
  }
  for(let id=0;id<11;id++)for(let f=0;f<8;f++)for(let move=0;move<(id<9?3:1);move++){
    check('projectile'+f+'-'+move,19+id+move*9+(id>=9?18:0),i=>q.drawImage(attackFrame(id,i,f,move!==0,move),14,0),f===4)
  }
  return {n,failures,routes,url:sheet.toDataURL()}
 })
 if(process.env.SHEET)writeFileSync(process.env.SHEET,Buffer.from(result.url.split(',')[1],'base64'))
 console.log('Checked '+result.n+' directional frames. Duplicate or blank frames:',result.failures.length)
 console.log('Unreachable spawns:',result.routes)
 assert.equal(result.routes.length,0)
 assert.deepEqual(result.failures.slice(0,25),[])
}finally{await browser.close()}
