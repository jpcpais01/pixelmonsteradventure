import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1250,height:740}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('Error:'))console.log(m.text().slice(0,600))})
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {storefronts}=await import('/src/town.ts')
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    g.save.created=true;g.choose();g.save.wins=1
    window.town={g,r,ui,storefronts}
    document.querySelector('#toast').className=''
    await document.fonts.ready
  })
  const shot=async name=>{
    if(shots)await page.screenshot({path:shots+'/'+name+'.png'})
  }
  const report=await page.evaluate(async()=>{
    const {g,r}=town
    const {ashPacks,ashLoot,heat}=await import('/src/volcanic.ts')
    const {route,clearTrail}=await import('/src/navigation.ts')
    const {dist}=await import('/src/world.ts')
    const {makeMon}=await import('/src/combat.ts')
    g.save.party=[11,12,13,14,15].map(i=>makeMon(i,5))
    const blocked=[]
    const trees=g.world.props.filter(a=>['tree','cherry'].includes(a.kind)&&a.y>1112&&heat(a.x,a.y)>.28)
    if(trees.length)throw Error('Tree inside the volcanic area')
    for(const [x,y] of [...ashPacks.map(a=>a.slice(1,3)),...ashLoot]){
      const target={x,y}
      if(!g.world.walkable(x,y)||dist(route(g.world,g.hero,target,clearTrail).at(-1)??g.hero,target)>5)blocked.push(target)
    }
    for(let i=0;i<600;i++)g.update(1/60)
    if(g.wild.some(w=>![w.angle,w.distance,w.x,w.y].every(Number.isFinite)))throw Error('Broken roaming motion')
    const ids=g.wild.filter(w=>w.y>=1220).map(w=>w.mon.id)
    return {blocked,species:[...new Set(ids)],count:ids.length,gl:r.scene?.gl.getError()}
  })
  console.log(report)
  for(const [x,y,time] of [[-1100,1684,0],[476,1946,319],[1267,1851,18],[450,1515,52],[-835,1212,18]]){
    const sample=await page.evaluate(([x,y,time])=>{
      const {g,r,ui}=town
      Object.assign(g.hero,{x,y})
      g.resetPet()
      g.save.time=time
      r.resize();r.paint(.04);ui.draw()
      return [g.areaName,g.world.walkable(x,y),r.scene?.gl.getError()]
    },[x,y,time])
    console.log(x,y,sample)
    assert.equal(sample[1],true)
    assert.equal(sample[2],0)
    await shot('South'+x)
  }
  await page.evaluate(()=>town.g.paneTo('map'))
  await page.waitForTimeout(300)
  await shot('Atlas')
  assert.deepEqual(errors,[])
  assert.equal(report.gl,0)
  assert.deepEqual(report.blocked,[])
  assert.deepEqual(report.species.sort(),[11,12,13,14,15,16,17])
}finally{await browser.close()}
