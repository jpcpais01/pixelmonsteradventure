import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const rows=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {starGate}=await import('/src/town.ts')
    const {makeMon,species}=await import('/src/combat.ts')
    const {random}=await import('/src/pixels.ts')
    const {guardian}=await import('/src/trials.ts')
    const g=new Game(),rows=[]
    Object.assign(g.hero,{x:starGate.x,y:starGate.y})
    function measure(id,n,level,trials,starter=-1){
      let wins=0,seconds=0
      for(let j=0;j<trials;j++){
        Math.random=random(1273+j*239)
        const lead=starter>=0?starter:j%3
        const ids=[lead,3,5,4,0,1,2].filter((v,i,a)=>v!==id&&a.indexOf(v)===i).slice(0,n)
        Object.assign(g.save,{party:ids.map(i=>makeMon(i,level)),support:ids.slice(1),xp:n===5?3000:n===4?1150:Math.max(0,level-1)*100})
        g.save.adventure.seen|=1<<id
        g.pane='starGate'
        g.startTrial('bond',id)
        if(!g.fight)throw Error('Missing trial')
        for(let i=0;i<60*90&&g.fight&&!g.fight.result;i++){
          g.update(1/60);seconds++
        }
        if(!g.fight.result)throw Error('Unresolved '+id)
        wins+=Number(g.fight.result==='win')
        g.finish(g.fight.result)
      }
      rows.push({id,species:species[id].name,starter,n,level,rate:wins/trials,time:+(seconds/60/trials).toFixed(1)})
    }
    for(let i=0;i<3;i++)measure(3,1,1,24,i)
    for(let id=0;id<species.length;id++){
      const {size,floor}=guardian(id,1,1)
      measure(id,size,floor,12)
      measure(id,size,floor+4,9)
    }
    measure(16,5,18,9)
    return rows
  })
  console.table(rows)
  assert.ok(rows.every(row=>row.time>0&&row.time<90))
  assert.ok(rows.slice(0,3).every(row=>row.rate>=.25))
  const recommended=rows.slice(3,-1).filter((_,i)=>i%2===0)
  const trained=rows.slice(3,-1).filter((_,i)=>i%2===1)
  assert.ok(recommended.every(row=>row.rate>0))
  assert.ok(trained.every(row=>row.rate>=.5))
  assert.ok(recommended.reduce((sum,row)=>sum+row.rate,0)<trained.reduce((sum,row)=>sum+row.rate,0))
}finally{await browser.close()}
