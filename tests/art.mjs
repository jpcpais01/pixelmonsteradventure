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
  // Validate the full hand-drawn fallback. The GPU pass is exercised by actors.mjs.
  const {flatSprite:sprite}=await import('/src/sprites.ts')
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
  sheet.width=16*180;sheet.height=58*144
  const p=sheet.getContext('2d')
  const c=document.createElement('canvas')
  // Include all of the sprite buffer. Long trains and raised claws
  // used to fall outside the test canvas during diagonal attacks.
  const width=240,height=240
  c.width=width;c.height=height
  const q=c.getContext('2d',{willReadFrequently:true})
  q.setTransform(2,0,0,2,20,28);q.imageSmoothingEnabled=false
  const queue=new Int32Array(width*height)
  const steps=[1,-1,width,-width,width-1,width+1,1-width,-1-width]
  // Particles are separate from the creature. Every painted pixel of the
  // field animal should be joined to its body, including in the turn frames.
  function connected(pixels,start){
    if(start<0)return false
    queue[0]=start
    pixels[start]=0
    let tail=1
    for(let i=0;i<tail;i++)for(let j=0;j<8;j++){
      const index=queue[i]+steps[j]
      if(pixels[index]){
        pixels[index]=0
        queue[tail++]=index
      }
    }
    return tail
  }
  let n=0
  const strides=new Map()
  function check(name,row,draw,save){
   const hashes=new Map()
   for(let i=0;i<16;i++){
    q.clearRect(-10,-14,width/2,height/2)
    draw(i)
    const raw=new Uint32Array(q.getImageData(0,0,width,height).data.buffer)
    let hash=0,count=0,first=-1
    for(let j=0;j<raw.length;j++){
      const pixel=raw[j]
      hash=Math.imul(hash^pixel,16777619)>>>0
      if(pixel){count++;first=j}
    }
    if(row>0&&row<=22&&connected(raw,first)!==count)failures.push(['detached',name,row,i])
    if(!hash||hashes.has(hash)) failures.push([name,row,i,hashes.get(hash)])
    hashes.set(hash,i)
    if(name.startsWith('blink')&&i===4&&strides.get('idle/'+row+'/'+i)?.has(hash))
      failures.push(['missing blink',row,i])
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
      p.drawImage(c,30,28,180,144,i*180,row*144,180,144)
    }
    n++
   }
  }
  for(let row=0;row<23;row++){
    for(let state of ['idle','walk','attack','hit']){
      const steps=state==='hit'?8:state==='idle'?17:16
      const variations=state==='attack'?(row?3:4):1
      for(let move=0;move<variations;move++)for(let f=0;f<steps;f++){
        const id=(row-1)%11
        // The blink overlays pose 11. Compare it to the open-eye cycle
        // only in the forward views where the eyes are visible.
        const tick=f===11?27:f===16?11:f
        const time=state==='idle'?(tick+.5)/(id===3?18:id===4?26:id===8?16:id===10?12:8):(f+.1)/steps*({walk:1,attack:.4,hit:.16})[state]
        check((f===16?'blink':state)+f+'-'+move,row,i=>sprite(q,id,50,62,1,i*Math.PI/8,time,state,row>11,false,move),state==='idle'&&f===0)
      }
    }
  }
  for(const evolved of [false,true]){
    const row=evolved?15:4
    for(let f=0;f<32;f++)
      check('wings'+f,row,i=>sprite(q,3,50,62,1,i*Math.PI/8,f/32,'wings',evolved),false)
    check('crest',row,i=>sprite(q,3,50,62,1,i*Math.PI/8,0,'crest',evolved),false)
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
  for(let id=0;id<13;id++)for(let f=0;f<8;f++)for(let move=0;move<(id<11?3:1);move++){
    check('projectile'+f+'-'+move,23+id+move*11+(id>=11?22:0),i=>q.drawImage(attackFrame(id,i,f,move!==0,move),14,0),f===4)
  }
  return {n,failures,routes,url:sheet.toDataURL()}
 })
 if(process.env.SHEET)writeFileSync(process.env.SHEET,Buffer.from(result.url.split(',')[1],'base64'))
 console.log('Checked '+result.n+' directional frames. Frame failures:',result.failures.length)
 console.log('Unreachable spawns:',result.routes)
 if(result.failures.length)console.log(JSON.stringify(result.failures.slice(0,40)))
 assert.equal(result.routes.length,0)
 assert.deepEqual(result.failures.slice(0,25),[])
}finally{await browser.close()}
