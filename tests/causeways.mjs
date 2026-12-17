import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const blocked=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const g=new Game()
    window.g=g
    // Walk the deck and both lanes through the island landings.
    const roads=[
      [[-772,1490],[-735,1663],[-596,1801],[-468,1994],[-216,1908],[38,1940],[287,1872],[415,1933],[615,1993],[818,1920],[1050,1944],[1241,1888]],
      [[1241,1888],[1112,1658],[1247,1448]],[[610,1365],[354,1605],[287,1872]]
    ]
    const blocked=[]
    for(const road of roads)for(let i=1;i<road.length;i++){
      const [x,y]=road[i-1],[u,v]=road[i],dx=u-x,dy=v-y,len=Math.hypot(dx,dy)
      for(let lateral=-12;lateral<=12;lateral++){
        for(let d=0;d<=len;d+=.75){
          const a=x+(dx*d-dy*lateral)/len,b=y+(dy*d+dx*lateral)/len
          if(!g.world.walkable(a,b)&&!blocked.some(([j,k])=>Math.hypot(a-j,b-k)<26))blocked.push([Math.round(a),Math.round(b)])
        }
      }
    }
    return blocked
  })
  console.log({blocked})
  if(shots){
    await page.evaluate(async()=>{
      const {Renderer}=await import('/src/render.ts')
      const {UI}=await import('/src/ui.ts')
      const r=window.r=new Renderer(g),ui=window.ui=new UI(g,r)
      document.querySelector('#launch').remove()
      g.save.created=true;g.choose();g.save.time=65
      document.querySelector('#toast').className=''
      await document.fonts.ready
    })
    for(const [x,y] of [[748,1945],[321,1742],[-605,1803],[1138,1738],[-735,1587]]){
      await page.evaluate(([x,y])=>{
        Object.assign(g.hero,{x,y})
        g.resetPet()
        r.resize();r.paint(.04);ui.draw()
      },[x,y])
      await page.screenshot({path:shots+'/bridge'+x+'.png'})
    }
  }
  assert.deepEqual(blocked,[])
}finally{await browser.close()}
